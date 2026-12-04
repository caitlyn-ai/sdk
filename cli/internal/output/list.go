package output

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"strings"
	"syscall"

	"github.com/caitlyn-ai/sdk/cli/internal/cmdutil"
	"github.com/caitlyn-ai/sdk/cli/internal/ui"
)

// Page is one page of a list, as the server sent it.
type Page struct {
	Raw   []byte
	Items []json.RawMessage
	Next  string
}

// Fetch reads the page after cursor ("" for the first). size is the most items to ask for, or 0 for the request's own
// page size (--limit, or the server's default).
type Fetch func(ctx context.Context, cursor string, size int) (*Page, error)

// ListOptions are the list flags (4.3).
type ListOptions struct {
	All      bool
	MaxItems int
	Cursor   string
	// PageSize is the page size the request asks for: --limit, or the operation's default; 0 when unknown. With it,
	// --no-pager asks for no more than --max-items leaves, so its --cursor hint starts after the last item printed.
	PageSize int
	// Shape is the items' shape, for table columns.
	Shape string
	// Noun is what the items are, for the footer and empty state ("documents").
	Noun string
	// Empty is the command that adds one, for the empty state.
	Empty string
}

// PagerHooks let the pager package take over stdout while a list is printed to a terminal (14.2). Start returns
// false when no pager is used; the list then prints its first page and offers more (MorePrompt).
var PagerHooks struct {
	Start      func(f *cmdutil.Factory) bool
	Stop       func(f *cmdutil.Factory)
	MorePrompt func(f *cmdutil.Factory, shown int) (more, all bool)
}

// SafetyCap is the most items a pager-driven list fetches without --all (14.2).
const SafetyCap = 10000

// List prints a list (4.3 and 14.2): the CLI fetches pages only as fast as someone reads them.
//
//   - JSON (piped, or asked for): the first page as the server sent it, {items, nextCursor}; with --all, every page as
//     one {"items": [...]} document, or as JSON Lines one item per line when the format is jsonl;
//   - a terminal with a pager: every page, fetched as the pager reads;
//   - a terminal with --no-pager: one page (--limit, or the server's default), or up to --max-items across pages, with
//     no question; when there are more, a line says so, with the --all and --cursor hint;
//   - a terminal without a pager otherwise: the first page, then "more".
//
// On a terminal every page is drawn at the first page's column widths, so the columns line up all the way down.
func (p *Printer) List(ctx context.Context, fetch Fetch, o ListOptions) error {
	if p.Format == JSONL || (p.Format == JSON && o.All) || (p.Filtered() && o.All) {
		return p.listStream(ctx, fetch, o)
	}
	if p.Format == JSON || p.Format == YAML || p.Filtered() {
		page, err := fetch(ctx, o.Cursor, 0)
		if err != nil {
			return err
		}
		if o.MaxItems > 0 && len(page.Items) > o.MaxItems {
			b, _ := json.Marshal(map[string]any{"items": page.Items[:o.MaxItems]})
			return p.Raw(b, "")
		}
		return p.Raw(page.Raw, "")
	}
	return p.listTable(ctx, fetch, o)
}

func (p *Printer) listStream(ctx context.Context, fetch Fetch, o ListOptions) error {
	var all []json.RawMessage
	cursor, n := o.Cursor, 0
	for {
		page, err := fetch(ctx, cursor, 0)
		if err != nil {
			return err
		}
		for _, it := range page.Items {
			if o.MaxItems > 0 && n >= o.MaxItems {
				break
			}
			n++
			if p.Format == JSONL {
				if err := p.Raw(it, o.Shape); err != nil {
					return err
				}
			} else {
				all = append(all, it)
			}
		}
		if page.Next == "" || (o.MaxItems > 0 && n >= o.MaxItems) || (!o.All && p.Format == JSONL) {
			if !o.All && page.Next != "" && p.Format == JSONL {
				fmt.Fprintf(p.F.IO.ErrOut, "More: --all, or --cursor %s\n", page.Next)
			}
			break
		}
		cursor = page.Next
	}
	if p.Format == JSONL {
		return nil
	}
	if all == nil {
		all = []json.RawMessage{}
	}
	b, err := json.Marshal(map[string]any{"items": all})
	if err != nil {
		return err
	}
	return p.Raw(b, "")
}

func (p *Printer) listTable(ctx context.Context, fetch Fetch, o ListOptions) error {
	tty := p.F.IO.IsStdoutTTY()
	paged := tty && PagerHooks.Start != nil && PagerHooks.Start(p.F)
	if paged {
		defer PagerHooks.Stop(p.F)
	}
	// --no-pager on a terminal never waits for input: it prints one page, or up to --max-items across pages, and stops
	noPager := tty && !paged && !o.All && p.F.Globals != nil && p.F.Globals.NoPager
	cursor, shown := o.Cursor, 0
	var cols []string
	var widths []int // the first page's column widths on a terminal: later pages keep them
	first := true
	for {
		size := 0
		if noPager && o.MaxItems > 0 && o.PageSize > 0 && o.MaxItems-shown < o.PageSize {
			size = o.MaxItems - shown // the last page ends at the last item printed, so the cursor misses none
		}
		page, err := fetch(ctx, cursor, size)
		if err != nil {
			return err
		}
		items := page.Items
		if o.MaxItems > 0 && shown+len(items) > o.MaxItems {
			items = items[:o.MaxItems-shown]
		}
		if first && len(items) == 0 {
			p.empty(o)
			return nil
		}
		if first {
			cols = p.Columns(o.Shape, items)
		}
		var buf strings.Builder
		rows := p.Rows(cols, items)
		switch {
		case first:
			widths = p.U.Table(&buf, tty, Headers(cols), rows, "")
		case tty:
			p.U.TableRows(&buf, widths, rows)
		default:
			p.U.Table(&buf, tty, Headers(cols), rows, "") // tab-separated, no header
		}
		if _, err := io.WriteString(p.out(), buf.String()); err != nil {
			if paged && isClosedPipe(err) {
				return nil // the person quit the pager: stop fetching, exit 0
			}
			return err
		}
		shown += len(items)
		first = false
		if noPager {
			if page.Next == "" {
				p.footer(shown, o, "")
				return nil
			}
			if o.MaxItems == 0 || shown >= o.MaxItems {
				p.firstOf(shown, o, page.Next)
				return nil
			}
			cursor = page.Next
			continue
		}
		done := page.Next == "" || (o.MaxItems > 0 && shown >= o.MaxItems)
		if done {
			p.footer(shown, o, "")
			return nil
		}
		switch {
		case o.All:
		case paged:
			if shown >= SafetyCap {
				p.footer(shown, o, page.Next)
				return nil
			}
		case tty && PagerHooks.MorePrompt != nil && p.F.Interactive() && !p.F.Agent.On && !p.F.CI.In():
			more, all := PagerHooks.MorePrompt(p.F, shown)
			if !more {
				p.footer(shown, o, page.Next)
				return nil
			}
			if all {
				o.All = true
			}
		default:
			p.footer(shown, o, page.Next)
			return nil
		}
		cursor = page.Next
	}
}

func isClosedPipe(err error) bool {
	return errors.Is(err, syscall.EPIPE) || errors.Is(err, io.ErrClosedPipe) || strings.Contains(err.Error(), "broken pipe")
}

func (p *Printer) footer(shown int, o ListOptions, next string) {
	if !p.F.IO.IsStdoutTTY() {
		if next != "" {
			fmt.Fprintf(p.F.IO.ErrOut, "More: --all, or --cursor %s\n", next)
		}
		return
	}
	line := fmt.Sprintf("%d %s", shown, nounFor(shown, o))
	fmt.Fprintln(p.out())
	fmt.Fprintln(p.out(), p.U.S(ui.Muted, line))
	if next != "" {
		fmt.Fprintln(p.F.IO.ErrOut, p.U.E(ui.Muted, "More: --all, or --cursor "+next))
	}
}

// firstOf ends a --no-pager list that stopped with more to come: one line, the count and how to get the rest.
func (p *Printer) firstOf(shown int, o ListOptions, next string) {
	first := fmt.Sprintf("The first %d %s", shown, nounFor(shown, o))
	if shown == 1 {
		first = "The first " + nounFor(shown, o)
	}
	fmt.Fprintln(p.out())
	fmt.Fprintln(p.out(), p.U.S(ui.Muted, first+". More: --all, or --cursor "+next))
}

// nounFor is what the items are, singular for one ("1 document").
func nounFor(n int, o ListOptions) string {
	noun := o.Noun
	if noun == "" {
		noun = "items"
	}
	if n == 1 {
		if strings.HasSuffix(noun, "ies") {
			noun = strings.TrimSuffix(noun, "ies") + "y"
		} else {
			noun = strings.TrimSuffix(noun, "s")
		}
	}
	return noun
}

func (p *Printer) empty(o ListOptions) {
	noun := o.Noun
	if noun == "" {
		noun = "items"
	}
	fmt.Fprintf(p.F.IO.ErrOut, "No %s yet.\n", noun)
	if o.Empty != "" {
		p.U.Nextf("Add one: %s", o.Empty)
	}
}
