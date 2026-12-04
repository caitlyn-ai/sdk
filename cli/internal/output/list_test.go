package output_test

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"testing"

	"github.com/charmbracelet/x/ansi"

	"github.com/caitlyn-ai/sdk/cli/internal/cmdutil"
	"github.com/caitlyn-ai/sdk/cli/internal/iostreams"
	"github.com/caitlyn-ai/sdk/cli/internal/output"
	"github.com/caitlyn-ai/sdk/cli/internal/ui"
)

// Three server pages whose names differ in length: the first page's are short, the second's longer than its column
// (one in a wide script), the third's shorter still.
var listPages = [][]string{
	{"HR assistant", "Pay helper"},
	{"Supplier contract reviewer", "給与と休暇の質問に答えるアシスタント"},
	{"IT", "Leave"},
}

func listFetch(pages [][]string) output.Fetch {
	return func(_ context.Context, cursor string, _ int) (*output.Page, error) {
		n := 0
		if cursor != "" {
			_, _ = fmt.Sscan(cursor, &n)
		}
		var items []json.RawMessage
		for i, name := range pages[n] {
			b, _ := json.Marshal(map[string]string{"name": name, "id": fmt.Sprintf("AGENT%02d%02d", n, i), "status": "ready"})
			items = append(items, b)
		}
		next := ""
		if n+1 < len(pages) {
			next = fmt.Sprint(n + 1)
		}
		return &output.Page{Items: items, Next: next}, nil
	}
}

func newListPrinter(t *testing.T, tty bool) (*output.Printer, *bytes.Buffer) {
	t.Helper()
	p, out, _ := newListPrinterErr(t, tty)
	return p, out
}

func newListPrinterErr(t *testing.T, tty bool) (*output.Printer, *bytes.Buffer, *bytes.Buffer) {
	t.Helper()
	io, out, errOut := iostreams.Test("")
	io.SetTTY(tty, tty, tty)
	f := &cmdutil.Factory{IO: io, Globals: &cmdutil.Globals{Output: "table"}, Home: t.TempDir(), WorkDir: t.TempDir()}
	p, err := output.New(f, ui.Setup(io, ui.Settings{Theme: "dark"}))
	if err != nil {
		t.Fatal(err)
	}
	return p, out, errOut
}

// plain is a terminal's output without its colours.
func plain(b *bytes.Buffer) string { return ansi.Strip(b.String()) }

// The data rows of a list on a terminal: after the header and its rule, before the blank line and the count.
func dataRows(t *testing.T, out string) []string {
	t.Helper()
	lines := strings.Split(strings.TrimRight(out, "\n"), "\n")
	if len(lines) < 4 {
		t.Fatalf("too few lines:\n%s", out)
	}
	return lines[2 : len(lines)-2]
}

// Every page of a list on a terminal is drawn at the first page's column widths, so the columns line up all the way
// down; a cell too wide for its column on a later page is truncated with an ellipsis, measured in display cells.
func TestListLaterPagesKeepFirstPageWidths(t *testing.T) {
	p, out := newListPrinter(t, true)
	if err := p.List(context.Background(), listFetch(listPages), output.ListOptions{All: true, Noun: "agents"}); err != nil {
		t.Fatal(err)
	}
	ell := p.U.G.Ellipsis
	text := plain(out)
	rows := dataRows(t, text)
	if len(rows) != 6 {
		t.Fatalf("want 6 rows, got %d:\n%s", len(rows), text)
	}
	header := strings.Split(text, "\n")[0]
	idAt := ui.DisplayWidth(header[:strings.Index(header, "ID")])
	statusAt := ui.DisplayWidth(rows[0][:strings.Index(rows[0], "ready")])
	for i, row := range rows {
		id := strings.Index(row, "AGENT")
		status := strings.Index(row, "ready")
		if id < 0 || status < 0 {
			t.Fatalf("row %d lost a column: %q", i, row)
		}
		if got := ui.DisplayWidth(row[:id]); got != idAt {
			t.Errorf("row %d: ID starts at column %d, the header's at %d:\n%s", i, got, idAt, text)
		}
		if got := ui.DisplayWidth(row[:status]); got != statusAt {
			t.Errorf("row %d: the status starts at column %d, the first row's at %d:\n%s", i, got, statusAt, text)
		}
	}
	nameWidth := ui.DisplayWidth("HR assistant")
	for _, row := range rows[2:4] {
		name := strings.TrimRight(row[:strings.Index(row, "AGENT")], " ")
		if !strings.HasSuffix(name, ell) || ui.DisplayWidth(name) > nameWidth {
			t.Errorf("a later page's long name is truncated to %d cells with %q: %q", nameWidth, ell, name)
		}
	}
	if !strings.HasPrefix(rows[2], "Supplier ") {
		t.Errorf("truncation keeps the start of the name: %q", rows[2])
	}
	if !strings.HasPrefix(rows[4], "IT  ") || !strings.HasPrefix(rows[5], "Leave         ") {
		t.Errorf("a short name on a later page is padded, not truncated: %q %q", rows[4], rows[5])
	}
	if strings.Count(text, "NAME") != 1 {
		t.Errorf("the header is drawn once:\n%s", text)
	}
}

// The first page is drawn as a table of its own rows would be: later pages don't change it.
func TestListFirstPageUnchanged(t *testing.T) {
	alone, aloneOut := newListPrinter(t, true)
	if err := alone.List(context.Background(), listFetch(listPages[:1]), output.ListOptions{All: true, Noun: "agents"}); err != nil {
		t.Fatal(err)
	}
	p, out := newListPrinter(t, true)
	if err := p.List(context.Background(), listFetch(listPages), output.ListOptions{All: true, Noun: "agents"}); err != nil {
		t.Fatal(err)
	}
	first := strings.SplitAfterN(aloneOut.String(), "\n", 5)
	want := strings.Join(first[:4], "") // header, rule and the first page's two rows
	if !strings.HasPrefix(out.String(), want) {
		t.Errorf("the first page changed:\nalone:\n%s\nwith later pages:\n%s", aloneOut.String(), out.String())
	}
}

// Off a terminal, every row is tab-separated and nothing is truncated, as before.
func TestListNotATerminalUnchanged(t *testing.T) {
	p, out := newListPrinter(t, false)
	if err := p.List(context.Background(), listFetch(listPages), output.ListOptions{All: true}); err != nil {
		t.Fatal(err)
	}
	lines := strings.Split(strings.TrimRight(out.String(), "\n"), "\n")
	i := 0
	for n, page := range listPages {
		for j, name := range page {
			if i >= len(lines) {
				t.Fatalf("too few lines:\n%s", out.String())
			}
			f := strings.Split(lines[i], "\t")
			if len(f) != 3 || f[0] != name || f[1] != fmt.Sprintf("AGENT%02d%02d", n, j) || !strings.HasSuffix(f[2], "ready") {
				t.Errorf("line %d: %q", i, lines[i])
			}
			i++
		}
	}
	if i != len(lines) {
		t.Errorf("%d lines, want %d:\n%s", len(lines), i, out.String())
	}
}

// noRead fails the test if anything reads stdin.
type noRead struct{ t *testing.T }

func (r noRead) Read([]byte) (int, error) {
	r.t.Error("--no-pager read stdin")
	return 0, errors.New("no input")
}

// promptFails stands in for the "more" question, which --no-pager must never ask.
func promptFails(t *testing.T) {
	t.Helper()
	old := output.PagerHooks
	output.PagerHooks.Start = func(*cmdutil.Factory) bool { return false }
	output.PagerHooks.Stop = func(*cmdutil.Factory) {}
	output.PagerHooks.MorePrompt = func(*cmdutil.Factory, int) (bool, bool) {
		t.Error("--no-pager asked for more")
		return false, false
	}
	t.Cleanup(func() { output.PagerHooks = old })
}

// noPagerPrinter is a terminal list printer with --no-pager, whose prompt and stdin fail the test if used.
func noPagerPrinter(t *testing.T) (*output.Printer, *bytes.Buffer, *bytes.Buffer) {
	t.Helper()
	promptFails(t)
	p, out, errOut := newListPrinterErr(t, true)
	p.F.Globals.NoPager = true
	p.F.IO.In = noRead{t}
	return p, out, errOut
}

// offsetFetch serves n agents in pages of per, or of the size asked for, with the offset as the cursor; it records
// each request's size.
func offsetFetch(n, per int, sizes *[]int) output.Fetch {
	return func(_ context.Context, cursor string, size int) (*output.Page, error) {
		*sizes = append(*sizes, size)
		start := 0
		if cursor != "" {
			_, _ = fmt.Sscan(cursor, &start)
		}
		end := start + per
		if size > 0 {
			end = start + size
		}
		end = min(end, n)
		var items []json.RawMessage
		for i := start; i < end; i++ {
			items = append(items, json.RawMessage(fmt.Sprintf(`{"name":"agent %d","id":"AGENT%04d","status":"ready"}`, i, i)))
		}
		next := ""
		if end < n {
			next = fmt.Sprint(end)
		}
		return &output.Page{Items: items, Next: next}, nil
	}
}

// --no-pager without --max-items prints one page (its size is --limit, or the server's default) and stops, with one
// line saying these are the first and how to get the rest; it never asks and never reads stdin.
func TestListNoPagerPrintsOnePage(t *testing.T) {
	p, out, errOut := noPagerPrinter(t)
	var sizes []int
	if err := p.List(context.Background(), offsetFetch(10, 3, &sizes), output.ListOptions{Noun: "agents", PageSize: 3}); err != nil {
		t.Fatal(err)
	}
	text := plain(out)
	if rows := dataRows(t, text); len(rows) != 3 || !strings.HasPrefix(rows[2], "agent 2 ") {
		t.Fatalf("want the first page's 3 rows:\n%s", text)
	}
	if !strings.HasSuffix(text, "\nThe first 3 agents. More: --all, or --cursor 3\n") {
		t.Errorf("the first-of line with the hint: %q", text)
	}
	if len(sizes) != 1 || sizes[0] != 0 {
		t.Errorf("one request at the request's own page size, got sizes %v", sizes)
	}
	if errOut.Len() != 0 {
		t.Errorf("nothing on stderr: %q", errOut.String())
	}
}

// --no-pager with --max-items fetches pages until it has that many, the last asking only for what's left, so the
// cursor it names starts after the last item printed; the rows keep the first page's columns.
func TestListNoPagerMaxItemsAcrossPages(t *testing.T) {
	p, out, _ := noPagerPrinter(t)
	var sizes []int
	if err := p.List(context.Background(), offsetFetch(20, 4, &sizes), output.ListOptions{Noun: "agents", MaxItems: 10, PageSize: 4}); err != nil {
		t.Fatal(err)
	}
	text := plain(out)
	rows := dataRows(t, text)
	if len(rows) != 10 || !strings.HasPrefix(rows[9], "agent 9 ") {
		t.Fatalf("want agents 0 to 9:\n%s", text)
	}
	if fmt.Sprint(sizes) != "[0 0 2]" {
		t.Errorf("pages of 4, 4, then the 2 left; got sizes %v", sizes)
	}
	if !strings.HasSuffix(text, "\nThe first 10 agents. More: --all, or --cursor 10\n") {
		t.Errorf("the first-of line names the cursor after agent 9: %q", text)
	}
	idAt := strings.Index(strings.Split(text, "\n")[0], "ID")
	for _, row := range rows {
		if ui.DisplayWidth(row[:strings.Index(row, "AGENT")]) != idAt {
			t.Errorf("columns shift:\n%s", text)
			break
		}
	}
}

// A list that ends before --max-items prints all of it, then the count, with no hint.
func TestListNoPagerShorterThanMaxItems(t *testing.T) {
	p, out, errOut := noPagerPrinter(t)
	if err := p.List(context.Background(), listFetch(listPages), output.ListOptions{Noun: "agents", MaxItems: 50, PageSize: 2}); err != nil {
		t.Fatal(err)
	}
	text := plain(out)
	if rows := dataRows(t, text); len(rows) != 6 {
		t.Fatalf("want every page's 6 rows:\n%s", text)
	}
	if !strings.HasSuffix(text, "\n6 agents\n") || strings.Contains(text+errOut.String(), "--cursor") || strings.Contains(text, "The first") {
		t.Errorf("the count, and no hint:\n%s\n%s", text, errOut.String())
	}
}

// A one-page list with nothing more prints the count, as it always has.
func TestListNoPagerWholeListInOnePage(t *testing.T) {
	p, out, errOut := noPagerPrinter(t)
	if err := p.List(context.Background(), listFetch(listPages[:1]), output.ListOptions{Noun: "agents"}); err != nil {
		t.Fatal(err)
	}
	if text := plain(out); !strings.HasSuffix(text, "\n2 agents\n") || strings.Contains(text+errOut.String(), "--cursor") {
		t.Errorf("the count, and no hint:\n%s\n%s", text, errOut.String())
	}
}

// --all with --no-pager still prints every page.
func TestListNoPagerAll(t *testing.T) {
	p, out, errOut := noPagerPrinter(t)
	if err := p.List(context.Background(), listFetch(listPages), output.ListOptions{Noun: "agents", All: true}); err != nil {
		t.Fatal(err)
	}
	text := plain(out)
	if rows := dataRows(t, text); len(rows) != 6 || !strings.HasSuffix(text, "\n6 agents\n") || strings.Contains(errOut.String(), "--cursor") {
		t.Errorf("every page, then the count:\n%s\n%s", text, errOut.String())
	}
}
