package gen

import (
	"encoding/json"
	"fmt"
	"io"
	"os"
	"sort"
	"strconv"
	"strings"

	"github.com/spf13/pflag"

	"github.com/caitlyn-ai/sdk/cli/internal/cmdutil"
	"github.com/caitlyn-ai/sdk/cli/internal/config"
	"github.com/caitlyn-ai/sdk/cli/internal/exitcode"
	"github.com/caitlyn-ai/sdk/cli/internal/invoke"
	"github.com/caitlyn-ai/sdk/cli/internal/output"
	"github.com/caitlyn-ai/sdk/cli/internal/spec"
	"github.com/caitlyn-ai/sdk/go/core"
)

type pflagFlag = pflag.Flag

// SplitCompact splits AGENT@version on its last @ (2.2). A bare AGENT has no version: the caller decides (live).
func SplitCompact(v string) (id, version string) {
	if i := strings.LastIndexByte(v, '@'); i > 0 {
		return v[:i], v[i+1:]
	}
	return v, ""
}

// input assembles the operation's input, in increasing priority: --from-file, then --set, then flags and
// identifiers. Scope identifiers come from the positional argument, the flags, or the configuration's defaults.
func (r *Run) input() error {
	c, f, cmd := r.C, r.F, r.Cobra
	// --generate-input prints a skeleton: what's given fills it, and what's required but missing is what it's for
	skeleton, _ := cmd.Flags().GetBool("generate-input")
	in := invoke.NewInput()
	r.In = in
	cfg, err := f.Config()
	if err != nil {
		return err
	}
	argc := len(c.Args)
	extra := r.Args
	if len(extra) > argc {
		extra = r.Args[argc:]
	} else {
		extra = nil
	}
	missing := []string{}
	// The command defaults (agent, knowledge_base, version) fill identifiers, but a destructive or user-facing command
	// never takes its target from the project file: a cloned repository mustn't choose what you delete or publish
	fromConfig := func(key string) string {
		v := cfg.Get(key)
		if v.Origin == config.FromProject && (c.Impact == "destructive" || c.Impact == "user-facing") {
			return ""
		}
		return v.Value
	}
	setID := func(id *spec.Identifier, v string) {
		if id.Compact != nil {
			agentID, version := SplitCompact(v)
			if version == "" {
				version = fromConfig("version")
			}
			if version == "" {
				version = "live"
			}
			r.IDs[id.Identifier] = agentID
			r.IDs[id.Compact.Identifier] = version
			for _, m := range id.Members {
				in.Set(m, agentID)
			}
			for _, m := range id.Compact.Members {
				in.Set(m, version)
			}
			return
		}
		if id.TrimSlashes {
			v = strings.Trim(v, "/")
		}
		r.IDs[id.Identifier] = v
		for _, m := range id.Members {
			in.Set(m, v)
		}
	}
	// --from-file first, so flags override it. Custom filters (PROTOCOL.md 18) are the exception: the file's, each
	// --set's and each --filter's are gathered in one set, and the same field and operator given twice anywhere is a
	// usage error, because the server refuses a repeat and the CLI won't send only one of the two.
	var custom *customFilterSet
	if c.Op != nil && !r.identifiersOnly {
		if path, _ := cmd.Flags().GetString("from-file"); path != "" {
			if err := r.fromFile(path); err != nil {
				return err
			}
		}
		if cu := c.Op.Filterable; cu != nil && cu.Custom != nil {
			custom = newCustomFilterSet(c.Op)
			if v, ok := in.Values[cu.Custom.Member]; ok {
				if err := custom.addValue(v, func(key string) string { return cu.Custom.Member + " " + strconv.Quote(key) }); err != nil {
					return err
				}
			}
		}
		// Custom filters set by path share one map, so a list can be built by index across --sets (in[0], then in[1]);
		// each path is checked against those set before it, so a repeat is still refused. They are added once, after.
		customSets := map[string]any{}
		var customWrites []customSetWrite
		if sets, _ := cmd.Flags().GetStringArray("set"); len(sets) > 0 {
			for _, s := range sets {
				if custom != nil {
					if top := setTop(c.Op, s); top != nil && top.Name == c.Op.Filterable.Custom.Member {
						if path, _, _ := strings.Cut(s, "="); strings.Contains(path, "filter[") {
							// A path splits at dots, and a filter[<field>][<operator>] key holds them: only JSON can set it.
							return cmdutil.Usagef("--set %q: a filter[<field>][<operator>] key can't be a --set path; set it with --set '%s=json:{\"filter[%s.<key>][eq]\": <value>}', or --set %s.%s.<key>.eq=<value>",
								s, top.Name, c.Op.Filterable.Custom.Path, top.Name, c.Op.Filterable.Custom.Path)
						}
						path, raw, _ := strings.Cut(s, "=")
						segs := splitPath(path)[1:]
						if len(segs) == 0 || jsonMap(raw) {
							// The whole member, or a map as JSON at any level (filters.metadata=json:{…}): set on its
							// own, then added, so a repeat of the file's or of another --set's is refused by field and
							// operator, and a different filter under the same field prefix is not.
							// Each filter it writes is checked against the paths set before it, and recorded for those set
							// after, so either order names the filter and the flags that set it.
							leaves := jsonLeaves(segs, jsonValue(raw))
							for _, leaf := range leaves {
								for _, w := range customWrites {
									if pathsOverlap(segPath(leaf), w.at) {
										return cmdutil.Usagef("--set %q: %s is already given (--set %q); give each custom filter once", s, filterAt(leaf), w.set)
									}
								}
							}
							scratch := map[string]any{}
							var order []string
							if err := applySet(f.Manifest(), c.Op, scratch, &order, s); err != nil {
								return err
							}
							if err := custom.addValue(scratch[top.Name], func(string) string { return "--set " + strconv.Quote(s) }); err != nil {
								return err
							}
							for _, leaf := range leaves {
								customWrites = append(customWrites, customSetWrite{at: segPath(leaf), set: s})
							}
							continue
						}
						at := segPath(segs)
						for _, w := range customWrites {
							if pathsOverlap(at, w.at) {
								return cmdutil.Usagef("--set %q: %s is already given (--set %q); give each custom filter once", s, filterAt(segs), w.set)
							}
						}
						customWrites = append(customWrites, customSetWrite{at: at, set: s})
						var order []string
						if err := applySet(f.Manifest(), c.Op, customSets, &order, s); err != nil {
							return err
						}
						continue
					}
				}
				if err := applySet(f.Manifest(), c.Op, in.Values, &in.Order, s); err != nil {
					return err
				}
			}
		}
		if custom != nil {
			member := c.Op.Filterable.Custom.Member
			if err := custom.addValue(customSets[member], func(key string) string { return "--set " + strconv.Quote(member+"."+key) }); err != nil {
				return err
			}
		}
	}
	for i, a := range c.Args {
		if i < len(r.Args) {
			setID(a.ID, r.Args[i])
			continue
		}
		name := f.Overlay().Name(a.ID.Identifier)
		if d := name.Default; d != "" && fromConfig(d) != "" {
			setID(a.ID, fromConfig(d))
			continue
		}
		missing = append(missing, "<"+a.Name+">")
	}
	for _, id := range c.Idents {
		v, _ := cmd.Flags().GetString(id.Flag)
		for _, al := range id.Aliases {
			if v == "" {
				v, _ = cmd.Flags().GetString(al)
			}
		}
		if v == "" && id.Default != "" {
			v = fromConfig(id.Default)
			if id.ID.Compact != nil && v != "" && !strings.Contains(v, "@") && fromConfig("version") != "" {
				v += "@" + fromConfig("version")
			}
		}
		if v == "" {
			missing = append(missing, "--"+id.Flag)
			continue
		}
		setID(id.ID, v)
	}
	for mem, v := range c.Spec.Fixed {
		in.Set(mem, v)
		r.IDs[mem] = v
	}
	if r.identifiersOnly {
		return nil
	}
	if c.Op == nil {
		if len(missing) > 0 {
			return r.missing(missing)
		}
		return nil
	}
	op := c.Op
	for _, mf := range c.Members {
		if mf.Secret {
			v, ok, err := readSecret(f, cmd, mf.Flag)
			if err != nil {
				return err
			}
			if ok {
				in.Set(mf.Member.Name, v)
			}
			continue
		}
		if !changed(cmd, mf.Flag) {
			continue
		}
		var raw string
		if mf.Member.Type.Type == "list" {
			vals, _ := cmd.Flags().GetStringArray(mf.Flag)
			raw = strings.Join(vals, ",")
		} else {
			raw, _ = cmd.Flags().GetString(mf.Flag)
		}
		if strings.HasPrefix(raw, "@") && mf.Member.Type.Type == "string" {
			v, _, err := readValue(raw)
			if err != nil {
				return err
			}
			in.Set(mf.Member.Name, v)
			continue
		}
		v, err := convert(mf.Member, mf.Member.Type, raw)
		if err != nil {
			return cmdutil.Usagef("%v", err)
		}
		in.Set(mf.Member.Name, v)
	}
	if clears, _ := cmd.Flags().GetStringArray("clear"); len(clears) > 0 {
		var list []any
		for _, cl := range clears {
			for _, part := range strings.Split(cl, ",") {
				part = strings.TrimSpace(part)
				if part == "" {
					continue
				}
				if setAt(in.Values, part) {
					return cmdutil.Usagef("%s is both set and cleared: pick one", part)
				}
				list = append(list, part)
			}
		}
		in.Set("clear", list)
	}
	if op.IfMatch != nil {
		if v, _ := cmd.Flags().GetString("if-match"); v != "" {
			v = invoke.IfMatchFlag(v)
			in.IfMatch = &v
		}
		if in.IfMatch == nil && op.IfMatch.Required && !skeleton {
			get := r.getCommand()
			e := &cmdutil.Error{Exit: exitcode.Usage, Code: "PRECONDITION_REQUIRED", Title: fmt.Sprintf("%s needs --if-match: the ETag of what you read.", "caitlyn "+c.Spec.Name()),
				Detail: "So a change someone else made since can't be overwritten.", Hint: &cmdutil.Hint{Missing: []string{"--if-match"}}}
			if get != "" {
				e.AddNext(get+" --query etag", "read the current ETag")
			}
			e.AddNext(r.commandLine()+" --if-match <etag>", "retry with it")
			return e
		}
	}
	if op.IdempotencyHd != "" {
		in.IdempotencyKey, _ = cmd.Flags().GetString("idempotency-key")
	}
	// Custom filters given in --from-file or --set come first; --filter adds to them. A field and operator already
	// given, there or in another --filter, is a usage error.
	if filters, _ := cmd.Flags().GetStringArray("filter"); len(filters) > 0 {
		for _, fl := range filters {
			eq := strings.Index(fl, "=")
			if eq <= 0 {
				return cmdutil.Usagef("--filter %q: write it as field[op]=value, for example status[eq]=failed", fl)
			}
			key, val := fl[:eq], fl[eq+1:]
			if !strings.Contains(key, "[") {
				key += "[eq]"
			}
			wire := "filter[" + strings.Replace(key, "[", "][", 1)
			var m *spec.Member
			for _, im := range op.Input {
				if im.Location == "query" && im.Wire == wire {
					m = im
				}
			}
			if m == nil {
				// A field under the custom part's path is a custom filter (PROTOCOL.md 18), sent as text and checked
				// against the filter rules before sending.
				field, operator, ok := splitFilterKey(key)
				if !ok {
					return cmdutil.Usagef("--filter %q: write it as field[op]=value, for example status[eq]=failed", fl)
				}
				if custom != nil && op.Filterable.IsCustom(field) {
					if err := custom.add(field, operator, "--filter "+strconv.Quote(fl), val); err != nil {
						return err
					}
					continue
				}
				return cmdutil.Usagef("--filter %q: %s can't filter on that; see --help for the fields", fl, op.Name)
			}
			v, err := convert(m, m.Type, val)
			if err != nil {
				return cmdutil.Usagef("%v", err)
			}
			in.Set(m.Name, v)
		}
	}
	if clauses := custom.clauses(); len(clauses) > 0 {
		in.Set(op.Filterable.Custom.Member, clauses)
	} else if custom != nil {
		delete(in.Values, op.Filterable.Custom.Member)
	}
	if op.Paginated != nil {
		if n, _ := cmd.Flags().GetInt("limit"); n > 0 {
			in.Set(op.Paginated.PageSize, json.Number(fmt.Sprint(n)))
		}
	}
	if op.UploadTarget != "" && len(extra) > 0 {
		in.Set("__file", extra[0])
	}
	for _, m := range op.Input {
		if m.Required && !in.Has(m.Name) && m.Location != "label" && !m.Idempotency && !(op.IfMatch != nil && m.Name == op.IfMatch.Member) {
			if op.UploadTarget != "" && strings.HasSuffix(op.UploadTarget, m.Name) && in.Has("__file") {
				continue
			}
			flag := "--" + spec.Kebab(m.Name)
			for _, mf := range c.Members {
				if mf.Member == m {
					flag = "--" + mf.Flag
				}
			}
			if !m.Type.Scalar() {
				flag = "--set " + m.Name + "=…"
			}
			if op.UploadTarget != "" && strings.HasSuffix(op.UploadTarget, m.Name) {
				flag = "<file>"
			}
			missing = append(missing, flag)
		}
	}
	if len(missing) > 0 && !skeleton {
		return r.missing(missing)
	}
	return nil
}

func (r *Run) missing(missing []string) error {
	e := cmdutil.Usagef("caitlyn %s needs %s.", r.C.Spec.Name(), strings.Join(missing, " and "))
	e.Code = "USAGE"
	e.Hint = &cmdutil.Hint{Missing: missing, Docs: DocsURL(r.C.Spec.Path)}
	if r.C.Op != nil {
		for _, ex := range r.C.Op.Examples {
			if ex.Error == nil {
				if line, ok := r.C.ExampleLine(ex); ok {
					e.AddNext(strings.ReplaceAll(line, " \\\n    ", " "), "for example ("+lowerFirst(ex.Title)+")")
					break
				}
			}
		}
	}
	return e
}

// getCommand is the command that reads this thing again: the `get` beside this command, with the same identifiers.
func (r *Run) getCommand() string {
	path := r.C.Spec.Path
	verbs := []string{"get"}
	for _, c := range r.F.Manifest().Commands {
		if len(c.Path) != len(path) || strings.Join(c.Path[:len(c.Path)-1], " ") != strings.Join(path[:len(path)-1], " ") {
			continue
		}
		for _, v := range verbs {
			if c.Verb() == v {
				return r.lineFor(c)
			}
		}
	}
	return ""
}

// listCommand is the list command beside this one, for "find a valid identifier", or the nearest one above it
// (agents draft get has none beside it; agents list is above it).
func (r *Run) listCommand() string {
	path := r.C.Spec.Path
	for depth := len(path) - 1; depth >= 1; depth-- {
		prefix := strings.Join(path[:depth], " ")
		for _, c := range r.F.Manifest().Commands {
			if len(c.Path) == depth+1 && c.Verb() == "list" && strings.Join(c.Path[:depth], " ") == prefix {
				return r.lineFor(c)
			}
		}
	}
	return ""
}

// lineFor spells another command with this run's identifier values.
func (r *Run) lineFor(sc *spec.Command) string {
	parts := append([]string{"caitlyn"}, sc.Path...)
	o := r.F.Overlay()
	val := func(id *spec.Identifier) string {
		v := r.IDs[id.Identifier]
		if id.Compact != nil {
			if ver := r.IDs[id.Compact.Identifier]; ver != "" && ver != "live" {
				v += "@" + ver
			}
		}
		return v
	}
	for _, a := range sc.Args {
		v := val(a)
		if v == "" {
			v = "<" + o.Name(a.Identifier).Arg + ">"
		}
		parts = append(parts, shellQuote(v))
	}
	for _, id := range sc.Identifiers {
		v := val(id)
		if v == "" {
			v = "<" + o.Name(id.Identifier).Arg + ">"
		}
		n := o.Name(id.Identifier)
		flag := n.Flag
		if len(n.Aliases) > 0 {
			flag = n.Aliases[0]
		}
		parts = append(parts, "--"+flag, shellQuote(v))
	}
	return strings.Join(parts, " ")
}

// fromFile reads the whole input from JSON or YAML (3.1). Keys are member names (or their wire names); a thing as
// `get` printed it may be given back: its etag becomes If-Match (3.4), and members the input doesn't have, such
// as createdAt, are ignored with a note.
func (r *Run) fromFile(path string) error {
	var b []byte
	var err error
	if path == "-" {
		b, err = io.ReadAll(r.F.IO.In)
	} else {
		b, err = os.ReadFile(path)
	}
	if err != nil {
		return cmdutil.Usagef("%s could not be read: %v", path, err)
	}
	j, err := output.YAMLToJSON(b)
	if err != nil {
		return cmdutil.Usagef("%s is not valid JSON or YAML: %v", path, err)
	}
	v, err := output.Decode(j)
	if err != nil {
		return cmdutil.Usagef("%s: %v", path, err)
	}
	obj, ok := v.(map[string]any)
	if !ok {
		return cmdutil.Usagef("%s must hold an object of members", path)
	}
	op := r.C.Op
	byWire := map[string]*spec.Member{}
	for _, m := range op.Input {
		byWire[m.Wire] = m
		byWire[m.Name] = m
	}
	keys := make([]string, 0, len(obj))
	for k := range obj {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	// keep the file's order where we can: re-read keys in document order
	if ordered := docOrder(j); len(ordered) == len(keys) {
		keys = ordered
	}
	var ignored []string
	for _, k := range keys {
		val := obj[k]
		if k == "etag" && op.IfMatch != nil {
			if s, ok := val.(string); ok && r.In.IfMatch == nil {
				r.In.IfMatch = &s
			}
			continue
		}
		m := byWire[k]
		if m == nil {
			// A thing's nested object whose members are the input's (a draft file's configuration, given back to
			// replace): its members are the input
			if inner, ok := val.(map[string]any); ok && len(inner) > 0 && allMembers(inner, byWire) {
				for ik, iv := range inner {
					r.In.Set(byWire[ik].Name, iv)
				}
				continue
			}
			ignored = append(ignored, k)
			continue
		}
		r.In.Set(m.Name, val)
	}
	if len(ignored) > 0 && !r.F.Agent.On {
		fmt.Fprintf(r.F.IO.ErrOut, "Ignored from %s (not part of %s's input): %s\n", path, op.Name, strings.Join(ignored, ", "))
	}
	return nil
}

func docOrder(j []byte) []string {
	n, err := output.JSONToYAMLNode(j)
	if err != nil || n.Kind != 4 { // yaml.MappingNode
		return nil
	}
	var out []string
	for i := 0; i+1 < len(n.Content); i += 2 {
		out = append(out, n.Content[i].Value)
	}
	return out
}

func allMembers(obj map[string]any, byWire map[string]*spec.Member) bool {
	for k := range obj {
		if m := byWire[k]; m == nil || m.Location == "label" {
			return false
		}
	}
	return true
}

// setAt reports whether the input sets the member at a dotted path, or anything inside it: clearing it as well would
// contradict the setting (3.2). Clearing guidance.identity while setting guidance.instructions is fine.
func setAt(values map[string]any, path string) bool {
	parts := strings.Split(path, ".")
	var cur any = values
	for _, p := range parts {
		m, ok := cur.(map[string]any)
		if !ok {
			return false
		}
		cur, ok = m[p]
		if !ok {
			return false
		}
	}
	return true
}

// jsonValue is a --set value given as JSON, decoded; nil when it is not JSON or can't be read.
func jsonValue(raw string) any {
	if !strings.HasPrefix(raw, "json:") {
		return nil
	}
	v, err := output.Decode([]byte(raw[5:]))
	if err != nil {
		return nil
	}
	return v
}

// jsonMap reports a --set value given as JSON that holds a map.
func jsonMap(raw string) bool {
	_, isMap := jsonValue(raw).(map[string]any)
	return isMap
}

// jsonLeaves are the places a map given as JSON at prefix writes, as --set paths: each field and operator, read as
// addValue reads them (a filter[<field>][<operator>] key at the top, otherwise field names, then an operator). A
// value that is not a map writes nothing here; addValue refuses it.
func jsonLeaves(prefix []seg, v any) [][]seg {
	m, ok := v.(map[string]any)
	if !ok {
		return nil
	}
	var out [][]seg
	for _, k := range sortedKeys(m) {
		var at []seg
		if inner, isQuery := strings.CutPrefix(k, "filter["); isQuery && len(prefix) == 0 {
			field, operator, ok := splitFilterKey(strings.Replace(inner, "][", "[", 1))
			if !ok {
				continue
			}
			at = append(splitPath(field), seg{key: operator})
		} else {
			at = append(append([]seg(nil), prefix...), splitPath(k)...)
		}
		if _, isMap := m[k].(map[string]any); isMap {
			out = append(out, jsonLeaves(at, m[k])...)
			continue
		}
		out = append(out, at)
	}
	return out
}

// customSetWrite is a custom filter's --set by path: what it wrote (segPath) and the flag as given.
type customSetWrite struct{ at, set string }

// segPath writes a --set path's segments after the member as one string, an operator in brackets and after a dot
// alike (colour[eq] and colour.eq are both colour.eq), so two spellings of one place compare equal.
func segPath(segs []seg) string {
	var b strings.Builder
	for i, sg := range segs {
		switch {
		case sg.isIdx:
			fmt.Fprintf(&b, "[%d]", sg.index)
		case i > 0:
			b.WriteString("." + sg.key)
		default:
			b.WriteString(sg.key)
		}
	}
	return b.String()
}

// pathsOverlap reports two --set paths that write the same place, or one inside the other.
func pathsOverlap(a, b string) bool {
	inside := func(x, y string) bool { return strings.HasPrefix(y, x+".") || strings.HasPrefix(y, x+"[") }
	return a == b || inside(a, b) || inside(b, a)
}

// filterAt names the custom filter a --set path writes, as field[operator] with any list index after it.
func filterAt(segs []seg) string {
	last := len(segs)
	for last > 0 && segs[last-1].isIdx {
		last--
	}
	if last < 2 {
		return segPath(segs)
	}
	keys := make([]string, 0, last-1)
	for _, sg := range segs[:last-1] {
		keys = append(keys, sg.key)
	}
	return strings.Join(keys, ".") + "[" + segs[last-1].key + "]" + segPath(segs[last:])
}

// customFilterSet gathers a call's custom filters from --from-file, --set and --filter, in that order, remembering
// where each was given so that a repeat names both.
type customFilterSet struct {
	op      *spec.Operation
	filters *core.CustomFilters
	given   map[string]string
}

func newCustomFilterSet(op *spec.Operation) *customFilterSet {
	return &customFilterSet{op: op, filters: core.NewFilters(), given: map[string]string{}}
}

// clauses are the custom filters gathered, in order; none for a nil set.
func (s *customFilterSet) clauses() []core.FilterClause {
	if s == nil {
		return nil
	}
	return s.filters.Clauses()
}

// refuse is the usage error for custom filters in a file or --set that can't be read as filters; it points to
// --filter, so no filter is dropped without a word.
func (s *customFilterSet) refuse(why string) error {
	member, path := s.op.Filterable.Custom.Member, s.op.Filterable.Custom.Path
	example := fmt.Sprintf("for example %s: {\"filter[%s.<key>][eq]\": <value>}, or --filter %s.<key>[eq]=<value>", member, path, path)
	return cmdutil.Usagef("%s: %s; give custom filters as filter[<field>][<operator>]: value, %s", member, why, example)
}

// add adds one custom filter, given as `as`. The same field and operator given before, anywhere, is refused: the
// server refuses a repeat (VALIDATION_FAILED), so the CLI says so rather than send only one of the two. So is a value
// that is a map, or a list holding one: a value is text, a number, a boolean or a list of them.
func (s *customFilterSet) add(field, operator, as string, value any) error {
	if !s.op.Filterable.IsCustom(field) {
		return s.refuse(fmt.Sprintf("%s is not a custom filter (they are under %s.)", field, s.op.Filterable.Custom.Path))
	}
	key := field + "[" + operator + "]"
	if prev, ok := s.given[key]; ok {
		return cmdutil.Usagef("%s: %s is already given (%s); give each custom filter once", as, key, prev)
	}
	if holdsMap(value) {
		kind := "a map"
		if _, isList := value.([]any); isList {
			kind = "a list holding a map"
		}
		return s.refuse(fmt.Sprintf("%s's value is %s; a value is text, a number, a boolean or a list of them", key, kind))
	}
	s.given[key] = as
	s.filters.Filter(field, operator, value)
	return nil
}

// filterOperators are the operators the SDKs name. In the field-then-operator form, one of them (or an operator of the
// operation's fixed filters) holding a map is read as that operator's value, not as more of the field's name.
var filterOperators = map[string]bool{"eq": true, "ne": true, "in": true, "lt": true, "lte": true, "gt": true, "gte": true,
	"startsWith": true, "exists": true}

func (s *customFilterSet) isOperator(k string) bool {
	if filterOperators[k] {
		return true
	}
	for _, ops := range s.op.Filterable.Fields {
		for _, o := range ops {
			if o == k {
				return true
			}
		}
	}
	return false
}

// holdsMap reports a map, or a list holding one at any depth.
func holdsMap(v any) bool {
	switch x := v.(type) {
	case map[string]any:
		return true
	case []any:
		for _, item := range x {
			if holdsMap(item) {
				return true
			}
		}
	}
	return false
}

// addValue adds the custom filters a file or a --set gives, as the query names them ({"filter[metadata.colour][eq]":
// "red"}) or by field, then operator, with the field's name whole or split at its dots ({"metadata.colour": {"eq":
// "red"}}, or {"metadata": {"colour": {"eq": "red"}}}, as --set filters.metadata.colour.eq=red gives), in sorted key
// order, not the order the file gives. label names where a key was given. Anything that isn't a custom filter is a
// usage error that points to --filter.
func (s *customFilterSet) addValue(v any, label func(key string) string) error {
	switch x := v.(type) {
	case nil:
		return nil
	case []core.FilterClause:
		for _, cl := range x {
			if err := s.add(cl.Field, cl.Operator, label(cl.Field+"["+cl.Operator+"]"), cl.Value); err != nil {
				return err
			}
		}
		return nil
	case map[string]any:
		// walk reads a map under field (empty at the top): a key holding a map names more of the field; any other value
		// is an operator's.
		var walk func(field string, m map[string]any) error
		walk = func(field string, m map[string]any) error {
			for _, k := range sortedKeys(m) {
				if field == "" {
					if inner, ok := strings.CutPrefix(k, "filter["); ok {
						f, o, ok := splitFilterKey(strings.Replace(inner, "][", "[", 1))
						if !ok || !strings.Contains(inner, "][") {
							return s.refuse(fmt.Sprintf("%q is not filter[<field>][<operator>]", k))
						}
						if err := s.add(f, o, label(k), m[k]); err != nil {
							return err
						}
						continue
					}
				}
				if _, isMap := m[k].(map[string]any); isMap && field != "" && s.op.Filterable.IsCustom(field) && s.isOperator(k) {
					// Under a custom field, an operator holding a map: the map is the operator's value, which add refuses,
					// rather than more of the field's name.
					if err := s.add(field, k, label(field+"."+k), m[k]); err != nil {
						return err
					}
					continue
				}
				if inner, ok := m[k].(map[string]any); ok {
					name := k
					if field != "" {
						name = field + "." + k
					}
					if err := walk(name, inner); err != nil {
						return err
					}
					continue
				}
				if field == "" {
					return s.refuse(fmt.Sprintf("%q is neither filter[<field>][<operator>] nor a field holding operators", k))
				}
				if err := s.add(field, k, label(field+"."+k), m[k]); err != nil {
					return err
				}
			}
			return nil
		}
		return walk("", x)
	}
	return s.refuse(fmt.Sprintf("it is a %s, not a map", jsonKind(v)))
}

func sortedKeys(m map[string]any) []string {
	keys := make([]string, 0, len(m))
	for k := range m {
		keys = append(keys, k)
	}
	sort.Strings(keys)
	return keys
}

// jsonKind names a decoded JSON value's kind for a message.
func jsonKind(v any) string {
	switch v.(type) {
	case map[string]any:
		return "map"
	case []any:
		return "list"
	case string:
		return "string"
	case bool:
		return "boolean"
	}
	return "number"
}

// splitFilterKey splits "field[op]" into its field and operator.
func splitFilterKey(key string) (field, operator string, ok bool) {
	i := strings.IndexByte(key, '[')
	if i <= 0 || !strings.HasSuffix(key, "]") || strings.ContainsAny(key[i+1:len(key)-1], "[]") || i+1 == len(key)-1 {
		return "", "", false
	}
	return key[:i], key[i+1 : len(key)-1], true
}
