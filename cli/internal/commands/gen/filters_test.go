package gen

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"reflect"
	"sort"
	"strings"
	"testing"
	"time"

	"github.com/caitlyn-ai/sdk/cli/internal/cmdutil"
	"github.com/caitlyn-ai/sdk/cli/internal/invoke"
	"github.com/caitlyn-ai/sdk/cli/internal/iostreams"
	"github.com/caitlyn-ai/sdk/cli/internal/spec"
	"github.com/caitlyn-ai/sdk/go/core"
)

const widgetRulesPath = "/v3/things/T7/filter-rules"

// widgetsManifest is an inline model of its own: SearchWidgets, under a thing, with a body (so it takes --from-file), two
// fixed filters and, when custom is set, custom filters on its widgets' metadata (PROTOCOL.md 18), whose rules
// GetThingFilterRules reads.
func widgetsManifest(custom bool) *spec.Manifest {
	str := func() *spec.Type { return &spec.Type{Type: "string"} }
	label := &spec.Member{Name: "thingId", Location: "label", Wire: "thingId", Required: true, Type: str()}
	list := &spec.Operation{Name: "SearchWidgets", Title: "Search widgets", Method: http.MethodPost, URI: "/v3/things/{thingId}/widgets/search",
		Readonly: true, RetrySafe: true, Stability: "ga",
		Input: []*spec.Member{label,
			{Name: "text", Location: "body", Wire: "text", Documentation: "What to look for.", Type: str()},
			{Name: "tags", Location: "body", Wire: "tags", Documentation: "Tags to boost.", Type: &spec.Type{Type: "map", Value: str()}},
			{Name: "status", Location: "query", Wire: "filter[status][eq]", Type: &spec.Type{Type: "string", Values: json.RawMessage(`["ready","failed"]`)}},
			{Name: "kind", Location: "query", Wire: "filter[kind][startsWith]", Type: str()}},
		Filterable: &spec.Filterable{Fields: map[string][]string{"status": {"eq"}, "kind": {"startsWith"}}}}
	rules := &spec.Operation{Name: "GetThingFilterRules", Title: "Get a thing's filter rules", Method: http.MethodGet,
		URI: "/v3/things/{thingId}/filter-rules", Readonly: true, RetrySafe: true, Stability: "ga", Input: []*spec.Member{label}}
	if custom {
		list.Filterable.Custom = &spec.CustomFilterable{Path: "metadata", Member: "filters", Rules: "GetThingFilterRules",
			RulesPath: "/v3/things/{thingId}/filter-rules", RulesLabels: []string{"thingId"}}
		list.Input = append(list.Input, &spec.Member{Name: "filters", Location: "queryParams", Wire: "filter",
			Documentation: "Custom filters.", Type: &spec.Type{Type: "map", Value: str()}})
	}
	thing := []*spec.Identifier{{Identifier: "thingId", Members: []string{"thingId"}}}
	return &spec.Manifest{
		Operations: map[string]*spec.Operation{"SearchWidgets": list, "GetThingFilterRules": rules},
		Commands: []*spec.Command{
			{Path: []string{"things", "widgets", "search"}, Operation: "SearchWidgets", Identifiers: thing},
			{Path: []string{"things", "filter-rules"}, Operation: "GetThingFilterRules", Args: thing},
		},
	}
}

// widgetsCommand is `things widgets search` from widgetsManifest, with a factory whose standard input is in.
func widgetsCommand(t *testing.T, custom bool, in io.Reader) (*Command, *cmdutil.Factory, *spec.Manifest) {
	t.Helper()
	m := widgetsManifest(custom)
	o, err := spec.LoadOverlay()
	if err != nil {
		t.Fatal(err)
	}
	streams, _, _ := iostreams.Test("")
	if in != nil {
		streams.In = in
	}
	f := &cmdutil.Factory{IO: streams, Globals: &cmdutil.Globals{}, Home: t.TempDir(), WorkDir: t.TempDir()}
	return newCommand(f, m, o, m.Commands[0]), f, m
}

func parse(t *testing.T, c *Command, args ...string) {
	t.Helper()
	if err := c.Cobra.ParseFlags(args); err != nil {
		t.Fatal(err)
	}
}

// --filter takes a fixed filter as before, and a field under the custom path as a custom filter, in the order given.
func TestFilterSendsCustomFilters(t *testing.T) {
	c, f, _ := widgetsCommand(t, true, nil)
	parse(t, c, "--thing", "T7", "--filter", "metadata.colour[eq]=red", "--filter", "status[eq]=failed",
		"--filter", "metadata.sinceVersion[lte]=5.120")
	r := c.NewRun(f, c.Cobra, nil)
	if err := r.input(); err != nil {
		t.Fatal(err)
	}
	if r.In.Values["status"] != "failed" {
		t.Errorf("the fixed filter: %v", r.In.Values["status"])
	}
	want := []core.FilterClause{{Field: "metadata.colour", Operator: "eq", Value: "red"}, {Field: "metadata.sinceVersion", Operator: "lte", Value: "5.120"}}
	if got := r.In.Values["filters"]; !reflect.DeepEqual(got, want) {
		t.Errorf("custom filters %v, want %v", got, want)
	}
	req, err := invoke.Build(c.Op, r.In)
	if err != nil {
		t.Fatal(err)
	}
	if req.FilterRulesPath != widgetRulesPath || req.FilterRulesOperation != "GetThingFilterRules" {
		t.Errorf("rules read %q %q", req.FilterRulesPath, req.FilterRulesOperation)
	}
	if q := req.EncodeQuery(); q != "filter%5Bstatus%5D%5Beq%5D=failed&filter%5Bmetadata.colour%5D%5Beq%5D=red&filter%5Bmetadata.sinceVersion%5D%5Blte%5D=5.120" {
		t.Errorf("query %s", q)
	}
}

// The server refuses a custom filter given twice, so --filter does too, before sending. A fixed filter given twice is
// still the last one: only one is ever sent.
func TestFilterACustomFilterGivenTwiceIsAUsageError(t *testing.T) {
	c, f, _ := widgetsCommand(t, true, nil)
	parse(t, c, "--thing", "T7", "--filter", "metadata.colour[eq]=red", "--filter", "metadata.colour=blue")
	err := c.NewRun(f, c.Cobra, nil).input()
	if err == nil || !strings.Contains(err.Error(), "metadata.colour[eq] is already given") {
		t.Fatalf("got %v", err)
	}
	c, f, _ = widgetsCommand(t, true, nil)
	parse(t, c, "--thing", "T7", "--filter", "metadata.colour[eq]=red", "--filter", "metadata.colour[ne]=blue",
		"--filter", "status[eq]=ready", "--filter", "status[eq]=failed")
	r := c.NewRun(f, c.Cobra, nil)
	if err := r.input(); err != nil {
		t.Fatalf("another operator on the same field: %v", err)
	}
	if r.In.Values["status"] != "failed" {
		t.Errorf("the fixed filter: %v", r.In.Values["status"])
	}
}

// Custom filters in --from-file, by their query names or by field then operator, are sent; --filter adds to them.
// Anything else is a usage error naming --filter, never dropped.
func TestFilterCustomFiltersFromAFile(t *testing.T) {
	write := func(t *testing.T, body string) string {
		p := filepath.Join(t.TempDir(), "in.yaml")
		if err := os.WriteFile(p, []byte(body), 0o600); err != nil {
			t.Fatal(err)
		}
		return p
	}
	for name, body := range map[string]string{
		"query names":             "filters:\n  \"filter[metadata.colour][eq]\": red\n  \"filter[metadata.size][gt]\": 3\n",
		"field, then operator":    "filters:\n  metadata.colour:\n    eq: red\n  metadata.size:\n    gt: 3\n",
		"from stdin, query names": "-",
	} {
		t.Run(name, func(t *testing.T) {
			var stdin io.Reader
			p := "-"
			if body == "-" {
				stdin = strings.NewReader(`{"filters":{"filter[metadata.colour][eq]":"red","filter[metadata.size][gt]":3}}`)
			} else {
				p = write(t, body)
			}
			c, f, _ := widgetsCommand(t, true, stdin)
			parse(t, c, "--thing", "T7", "--from-file", p)
			r := c.NewRun(f, c.Cobra, nil)
			if err := r.input(); err != nil {
				t.Fatal(err)
			}
			req, err := invoke.Build(c.Op, r.In)
			if err != nil {
				t.Fatal(err)
			}
			if q := req.EncodeQuery(); q != "filter%5Bmetadata.colour%5D%5Beq%5D=red&filter%5Bmetadata.size%5D%5Bgt%5D=3" {
				t.Errorf("query %s", q)
			}
			if req.FilterRulesPath != widgetRulesPath {
				t.Errorf("rules read %q", req.FilterRulesPath)
			}
		})
	}

	c, f, _ := widgetsCommand(t, true, nil)
	parse(t, c, "--thing", "T7", "--from-file", write(t, "filters:\n  \"filter[metadata.colour][eq]\": red\n"), "--filter", "metadata.colour[ne]=blue",
		"--filter", "metadata.size[gt]=3")
	r := c.NewRun(f, c.Cobra, nil)
	if err := r.input(); err != nil {
		t.Fatal(err)
	}
	want := []core.FilterClause{{Field: "metadata.colour", Operator: "eq", Value: "red"}, {Field: "metadata.colour", Operator: "ne", Value: "blue"},
		{Field: "metadata.size", Operator: "gt", Value: "3"}}
	if got := r.In.Values["filters"]; !reflect.DeepEqual(got, want) {
		t.Errorf("--filter after the file: %v, want %v", got, want)
	}

	for name, body := range map[string]string{
		"not a map":             "filters: [red]\n",
		"not a query name":      "filters:\n  \"filter[metadata.colour]\": red\n",
		"a fixed field":         "filters:\n  \"filter[status][eq]\": ready\n",
		"a field without a map": "filters:\n  metadata.colour: red\n",
		"a map as a value":      "filters:\n  \"filter[metadata.colour][eq]\":\n    a: 1\n",
		"a list of maps":        "filters:\n  metadata.colour:\n    in:\n      - a: 1\n",
		"a map under an operator, the field whole": "filters:\n  metadata.colour:\n    eq:\n      a: 1\n",
		"a map under an operator, the field split": "filters:\n  metadata:\n    colour:\n      gt:\n        a: 1\n",
	} {
		t.Run("refused: "+name, func(t *testing.T) {
			c, f, _ := widgetsCommand(t, true, nil)
			parse(t, c, "--thing", "T7", "--from-file", write(t, body))
			err := c.NewRun(f, c.Cobra, nil).input()
			var ce *cmdutil.Error
			if !asError(err, &ce) || !strings.Contains(err.Error(), "--filter metadata.<key>[eq]=<value>") {
				t.Errorf("got %v, want a usage error pointing to --filter", err)
			}
		})
	}
}

// The same field and operator given twice in a file is refused, as a repeated --filter is: only one would be sent.
func TestFilterACustomFilterGivenTwiceInAFileIsAUsageError(t *testing.T) {
	p := filepath.Join(t.TempDir(), "in.yaml")
	body := "filters:\n  \"filter[metadata.colour][eq]\": red\n  metadata.colour:\n    eq: blue\n"
	if err := os.WriteFile(p, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
	c, f, _ := widgetsCommand(t, true, nil)
	parse(t, c, "--thing", "T7", "--from-file", p)
	err := c.NewRun(f, c.Cobra, nil).input()
	if err == nil || !strings.Contains(err.Error(), "metadata.colour[eq] is already given") {
		t.Fatalf("got %v", err)
	}
}

// The same custom field and operator given twice is a usage error wherever the two are given: the file, --set (in
// either form, or as JSON) and --filter, across them or within one. Only one would be sent, and the server refuses a
// repeat.
func TestFilterACustomFilterRepeatedAnywhereIsAUsageError(t *testing.T) {
	file := func(t *testing.T) string {
		p := filepath.Join(t.TempDir(), "in.yaml")
		if err := os.WriteFile(p, []byte("filters:\n  metadata.colour:\n    eq: red\n"), 0o600); err != nil {
			t.Fatal(err)
		}
		return p
	}
	for name, args := range map[string]func(t *testing.T) []string{
		"the file, then --set": func(t *testing.T) []string {
			return []string{"--from-file", file(t), "--set", "filters.metadata.colour.eq=blue"}
		},
		"the file, then --set as JSON": func(t *testing.T) []string {
			return []string{"--from-file", file(t), "--set", `filters=json:{"filter[metadata.colour][eq]":"blue"}`}
		},
		"the file, then --filter": func(t *testing.T) []string {
			return []string{"--from-file", file(t), "--filter", "metadata.colour[eq]=blue"}
		},
		"--set twice, one form": func(t *testing.T) []string {
			return []string{"--set", "filters.metadata.colour.eq=red", "--set", "filters.metadata.colour.eq=blue"}
		},
		"--set twice, both forms": func(t *testing.T) []string {
			return []string{"--set", "filters.metadata.colour.eq=red", "--set", "filters.metadata.colour[eq]=blue"}
		},
		"--set, then --filter": func(t *testing.T) []string {
			return []string{"--set", "filters.metadata.colour[eq]=red", "--filter", "metadata.colour=blue"}
		},
		"--set, one list index twice": func(t *testing.T) []string {
			return []string{"--set", "filters.metadata.colour.in[0]=red", "--set", "filters.metadata.colour[in][0]=blue"}
		},
		"--set, a map as JSON, then a path to the same filter": func(t *testing.T) []string {
			return []string{"--set", `filters.metadata=json:{"colour":{"eq":"red"}}`, "--set", "filters.metadata.colour.eq=blue"}
		},
		"--set, a path, then a map as JSON holding the same filter": func(t *testing.T) []string {
			return []string{"--set", "filters.metadata.colour[eq]=blue", "--set", `filters.metadata.colour=json:{"eq":"red"}`}
		},
		"--set, a list by index, then the whole list": func(t *testing.T) []string {
			return []string{"--set", "filters.metadata.colour.in[0]=red", "--set", `filters.metadata.colour.in=json:["blue"]`}
		},
	} {
		t.Run(name, func(t *testing.T) {
			c, f, _ := widgetsCommand(t, true, nil)
			parse(t, c, append([]string{"--thing", "T7"}, args(t)...)...)
			err := c.NewRun(f, c.Cobra, nil).input()
			var ce *cmdutil.Error
			want := "metadata.colour[eq] is already given"
			if strings.Contains(name, "list") {
				want = "metadata.colour[in]"
			}
			if !asError(err, &ce) || !strings.Contains(err.Error(), want) || !strings.Contains(err.Error(), "is already given") {
				t.Fatalf("got %v, want a usage error for the repeat", err)
			}
		})
	}
	// A map given as JSON and a path into what it wrote, in either order: the message names the filter and the flag
	// that set it first.
	for name, c := range map[string]struct {
		sets []string
		want string
	}{
		"JSON, then an index into its list": {
			[]string{`filters.metadata.colour=json:{"in":["a"]}`, "filters.metadata.colour.in[1]=b"},
			`--set "filters.metadata.colour.in[1]=b": metadata.colour[in][1] is already given (--set "filters.metadata.colour=json:{\"in\":[\"a\"]}")`,
		},
		"an index, then JSON writing its list": {
			[]string{"filters.metadata.colour.in[0]=b", `filters.metadata.colour=json:{"in":["a"]}`},
			`--set "filters.metadata.colour=json:{\"in\":[\"a\"]}": metadata.colour[in] is already given (--set "filters.metadata.colour.in[0]=b")`,
		},
	} {
		t.Run(name, func(t *testing.T) {
			cmd, f, _ := widgetsCommand(t, true, nil)
			parse(t, cmd, "--thing", "T7", "--set", c.sets[0], "--set", c.sets[1])
			err := cmd.NewRun(f, cmd.Cobra, nil).input()
			var ce *cmdutil.Error
			if !asError(err, &ce) || !strings.Contains(err.Error(), c.want) {
				t.Fatalf("got %v, want %s", err, c.want)
			}
		})
	}

	// Different operators on one field, from different places, are all sent, in order.
	c, f, _ := widgetsCommand(t, true, nil)
	parse(t, c, "--thing", "T7", "--from-file", file(t), "--set", "filters.metadata.colour.ne=blue", "--filter", "metadata.colour[startsWith]=r")
	r := c.NewRun(f, c.Cobra, nil)
	if err := r.input(); err != nil {
		t.Fatal(err)
	}
	want := []core.FilterClause{{Field: "metadata.colour", Operator: "eq", Value: "red"}, {Field: "metadata.colour", Operator: "ne", Value: "blue"},
		{Field: "metadata.colour", Operator: "startsWith", Value: "r"}}
	if got := r.In.Values["filters"]; !reflect.DeepEqual(got, want) {
		t.Errorf("%v, want %v", got, want)
	}
}

// --set builds a custom filter's list by index across several flags, and that list joins the file's filters and
// --filter's, in that order.
func TestFilterSetBuildsAListByIndex(t *testing.T) {
	p := filepath.Join(t.TempDir(), "in.yaml")
	if err := os.WriteFile(p, []byte("filters:\n  metadata.colour:\n    eq: red\n"), 0o600); err != nil {
		t.Fatal(err)
	}
	c, f, _ := widgetsCommand(t, true, nil)
	parse(t, c, "--thing", "T7", "--from-file", p, "--set", "filters.metadata.colour.in[0]=blue", "--set", "filters.metadata.colour[in][1]=green",
		"--set", "filters.metadata.size.gt=3", "--filter", "metadata.colour[ne]=grey")
	r := c.NewRun(f, c.Cobra, nil)
	if err := r.input(); err != nil {
		t.Fatal(err)
	}
	want := []core.FilterClause{{Field: "metadata.colour", Operator: "eq", Value: "red"}, {Field: "metadata.colour", Operator: "in", Value: []any{"blue", "green"}},
		{Field: "metadata.size", Operator: "gt", Value: "3"}, {Field: "metadata.colour", Operator: "ne", Value: "grey"}}
	if got := r.In.Values["filters"]; !reflect.DeepEqual(got, want) {
		t.Errorf("%#v, want %#v", got, want)
	}
	req, err := invoke.Build(c.Op, r.In)
	if err != nil {
		t.Fatal(err)
	}
	if q := req.EncodeQuery(); !strings.Contains(q, "filter%5Bmetadata.colour%5D%5Bin%5D=blue%2Cgreen") {
		t.Errorf("query %s", q)
	}

	// A map given as JSON at a field prefix, and a path to a different filter under it, in either order.
	for name, sets := range map[string][]string{
		"JSON, then a path": {`filters.metadata=json:{"colour":{"eq":"red"}}`, "filters.metadata.size.gt=3"},
		"a path, then JSON": {"filters.metadata.size.gt=3", `filters.metadata=json:{"colour":{"eq":"red"}}`},
	} {
		t.Run(name, func(t *testing.T) {
			c, f, _ := widgetsCommand(t, true, nil)
			parse(t, c, "--thing", "T7", "--set", sets[0], "--set", sets[1])
			r := c.NewRun(f, c.Cobra, nil)
			if err := r.input(); err != nil {
				t.Fatal(err)
			}
			got, _ := r.In.Values["filters"].([]core.FilterClause)
			byKey := map[string]any{}
			for _, cl := range got {
				byKey[cl.Field+"["+cl.Operator+"]"] = cl.Value
			}
			if want := map[string]any{"metadata.colour[eq]": "red", "metadata.size[gt]": "3"}; !reflect.DeepEqual(byKey, want) {
				t.Errorf("%v, want %v", got, want)
			}
		})
	}
}

// --dry-run refuses a custom filter whose value can't be sent, as a real call does, rather than print a URL without it.
func TestFilterDryRunRefusesAValueThatCannotBeSent(t *testing.T) {
	m := widgetsManifest(true)
	_, f, _ := widgetsCommand(t, true, nil)
	in := invoke.NewInput()
	in.Set("thingId", "T7")
	in.Set("filters", []core.FilterClause{{Field: "metadata.colour", Operator: "eq", Value: "red"}, {Field: "metadata.size", Operator: "eq", Value: map[string]any{"a": 1}}})
	err := DryRun(f, m.Op("SearchWidgets"), in)
	var ae *core.APIError
	if !errors.As(err, &ae) || ae.Code != "INVALID_FILTER_VALUE" || len(ae.Errors) != 1 || ae.Errors[0].Parameter != "filter[metadata.size][eq]" {
		t.Fatalf("got %v, want the value refused", err)
	}

	// Through the command's own input: --set's JSON keeps 1e999 a number, one too large for a float64 (a json.Number
	// that can't be read), so it is refused rather than left out of the URL.
	dryRun := func(t *testing.T, args ...string) (string, error) {
		c, f, _ := widgetsCommand(t, true, nil)
		f.Globals.DryRun = "true"
		parse(t, c, append([]string{"--thing", "T7"}, args...)...)
		r := c.NewRun(f, c.Cobra, nil)
		if err := r.input(); err != nil {
			t.Fatal(err)
		}
		err := DryRun(f, c.Op, r.In)
		return f.IO.Out.(*bytes.Buffer).String(), err
	}
	_, err = dryRun(t, "--set", `filters=json:{"metadata.size":{"gt":1e999}}`)
	if !errors.As(err, &ae) || ae.Code != "INVALID_FILTER_VALUE" || len(ae.Errors) != 1 || ae.Errors[0].Parameter != "filter[metadata.size][gt]" {
		t.Fatalf("from --set: got %v, want 1e999 refused", err)
	}
	// A file is read as YAML (JSON included), which doesn't read 1e999 as a number because it overflows: it is text,
	// sent as written for the server to decide.
	p := filepath.Join(t.TempDir(), "in.json")
	if err := os.WriteFile(p, []byte(`{"filters":{"metadata.size":{"gt":1e999}}}`), 0o600); err != nil {
		t.Fatal(err)
	}
	out, err := dryRun(t, "--from-file", p)
	if err != nil || !strings.Contains(out, "filter%5Bmetadata.size%5D%5Bgt%5D=1e999") {
		t.Fatalf("from a file: %v %q", err, out)
	}
}

// The usage errors say what was wrong: a map, or a list holding one, where a value goes, in either form; and a
// filter[…][…] key in a --set path, which splits at the field's dots, points to --set as JSON.
func TestFilterCustomFilterUsageErrorsNameTheProblem(t *testing.T) {
	for name, c := range map[string]struct {
		args []string
		want string
	}{
		"a map, query name":      {[]string{"--set", `filters=json:{"filter[metadata.colour][eq]":{"a":1}}`}, "metadata.colour[eq]'s value is a map;"},
		"a map, field whole":     {[]string{"--set", `filters=json:{"metadata.colour":{"eq":{"a":1}}}`}, "metadata.colour[eq]'s value is a map;"},
		"a map, field split":     {[]string{"--set", `filters.metadata.colour.eq=json:{"a":1}`}, "metadata.colour[eq]'s value is a map;"},
		"a list holding a map":   {[]string{"--set", `filters=json:{"metadata.colour":{"in":["red",{"a":1}]}}`}, "metadata.colour[in]'s value is a list holding a map;"},
		"a filter key in a path": {[]string{"--set", "filters.filter[metadata.colour][eq]=red"}, `set it with --set 'filters=json:{"filter[metadata.<key>][eq]": <value>}'`},
	} {
		t.Run(name, func(t *testing.T) {
			cmd, f, _ := widgetsCommand(t, true, nil)
			parse(t, cmd, append([]string{"--thing", "T7"}, c.args...)...)
			err := cmd.NewRun(f, cmd.Cobra, nil).input()
			var ce *cmdutil.Error
			if !asError(err, &ce) || !strings.Contains(err.Error(), c.want) {
				t.Errorf("got %v, want a usage error holding %q", err, c.want)
			}
		})
	}
	// A key under a custom field that is no operator still names more of the field.
	cmd, f, _ := widgetsCommand(t, true, nil)
	parse(t, cmd, "--thing", "T7", "--set", `filters=json:{"metadata.colour":{"shade":{"eq":"dark"}}}`)
	r := cmd.NewRun(f, cmd.Cobra, nil)
	if err := r.input(); err != nil {
		t.Fatal(err)
	}
	want := []core.FilterClause{{Field: "metadata.colour.shade", Operator: "eq", Value: "dark"}}
	if got := r.In.Values["filters"]; !reflect.DeepEqual(got, want) {
		t.Errorf("%v, want %v", got, want)
	}
}

// --set reaches the custom filters too: by field and operator split at the dots, in brackets, or as JSON.
func TestFilterCustomFiltersFromSet(t *testing.T) {
	for _, set := range []string{"filters.metadata.colour.eq=red", "filters.metadata.colour[eq]=red", `filters=json:{"filter[metadata.colour][eq]":"red"}`} {
		t.Run(set, func(t *testing.T) {
			c, f, _ := widgetsCommand(t, true, nil)
			parse(t, c, "--thing", "T7", "--set", set)
			r := c.NewRun(f, c.Cobra, nil)
			if err := r.input(); err != nil {
				t.Fatal(err)
			}
			want := []core.FilterClause{{Field: "metadata.colour", Operator: "eq", Value: "red"}}
			if got := r.In.Values["filters"]; !reflect.DeepEqual(got, want) {
				t.Errorf("%v, want %v", got, want)
			}
		})
	}
}

func asError(err error, target **cmdutil.Error) bool {
	e, ok := err.(*cmdutil.Error)
	if ok {
		*target = e
	}
	return ok
}

// invoke refuses custom filters it can't send rather than dropping them.
func TestFilterInvokeRefusesCustomFiltersThatAreNotClauses(t *testing.T) {
	m := widgetsManifest(true)
	in := invoke.NewInput()
	in.Set("thingId", "T7")
	in.Set("filters", map[string]any{"filter[metadata.colour][eq]": "red"})
	if _, err := invoke.Build(m.Op("SearchWidgets"), in); err == nil {
		t.Error("a map of custom filters was sent without them")
	}
}

// --generate-input leaves out the custom filters: they come from the server's rules, and --filter's help names them.
func TestFilterSkeletonLeavesOutCustomFilters(t *testing.T) {
	m := widgetsManifest(true)
	var b bytes.Buffer
	if err := Skeleton(&b, m, m.Op("SearchWidgets"), invoke.NewInput()); err != nil {
		t.Fatal(err)
	}
	if strings.Contains(b.String(), "filters") || strings.Contains(b.String(), "Custom filters") {
		t.Errorf("the skeleton has the custom filters:\n%s", b.String())
	}
	if !strings.Contains(b.String(), "filter[status][eq]") {
		t.Errorf("the skeleton lost a fixed filter:\n%s", b.String())
	}
}

// Without custom filters a field the operation doesn't list is refused before sending, as before.
func TestFilterRefusesAnUnlistedField(t *testing.T) {
	for _, custom := range []bool{false, true} {
		c, f, _ := widgetsCommand(t, custom, nil)
		parse(t, c, "--thing", "T7", "--filter", "other.colour[eq]=red")
		if err := c.NewRun(f, c.Cobra, nil).input(); err == nil {
			t.Errorf("custom %v: other.colour was accepted", custom)
		}
	}
}

func TestSplitFilterKey(t *testing.T) {
	for key, want := range map[string][2]string{"metadata.a[eq]": {"metadata.a", "eq"}, "a[startsWith]": {"a", "startsWith"}} {
		if f, o, ok := splitFilterKey(key); !ok || f != want[0] || o != want[1] {
			t.Errorf("%q: %q %q %v", key, f, o, ok)
		}
	}
	for _, key := range []string{"a", "[eq]", "a[]", "a[eq", "a[e]q]", "a[b][eq]"} {
		if _, _, ok := splitFilterKey(key); ok {
			t.Errorf("%q was split", key)
		}
	}
}

// --filter is registered for custom filters even when an operation has no fixed ones, and its help names the command
// that lists the rules, in sentences that each end once.
func TestFilterFlagForCustomFiltersAlone(t *testing.T) {
	c, _, m := widgetsCommand(t, true, nil)
	if c.Cobra.Flags().Lookup("filter") == nil {
		t.Fatal("no --filter")
	}
	fl := *c.Op.Filterable
	fl.Fields = nil
	if !fl.HasFilters() {
		t.Error("custom filters alone take --filter")
	}
	if got, want := filterUsage(m, &fl, nil), "Filter on the server: field[op]=value, repeatable. Custom filters: metadata.<key>[op]=value, "+
		"checked against the filter rules `caitlyn things filter-rules` lists"; got != want {
		t.Errorf("custom alone:\n%s\nwant\n%s", got, want)
	}
	if got, want := filterUsage(m, c.Op.Filterable, []string{"kind[startsWith]=", "status[eq]="}), "Filter on the server: field[op]=value, repeatable. "+
		"Fields: kind[startsWith]=, status[eq]=. Custom filters: metadata.<key>[op]=value, checked against the filter rules `caitlyn things filter-rules` lists"; got != want {
		t.Errorf("both:\n%s\nwant\n%s", got, want)
	}
	if got, want := filterUsage(m, &spec.Filterable{Fields: fl.Fields}, []string{"status[eq]="}), "Filter on the server: field[op]=value, repeatable. Fields: status[eq]="; got != want {
		t.Errorf("fixed alone: %s", got)
	}
}

const completionRulesBody = `{"fields":[{"key":"status","custom":false,"operators":[{"operator":"eq","allowedValues":["ready","failed"],"exact":true}]},` +
	`{"key":"metadata.colour","custom":true,"operators":[{"operator":"eq","allowedValues":["red","blue","sky blue"]},{"operator":"exists"}]}]}`

func complete(c *Command, toComplete string) []string {
	got, _ := c.filterCompletions(c.Cobra, nil, toComplete)
	sort.Strings(got)
	return got
}

// Completion offers the manifest's fixed filters for an operation without custom ones. With custom ones it reads the
// rules; when they can't be read (here: no workspace), it offers the rules it last read for the same path, and with
// none, the manifest's fixed filters.
func TestFilterCompletion(t *testing.T) {
	fixed := []string{"kind[startsWith]=", "status[eq]="}
	c, _, _ := widgetsCommand(t, false, nil)
	if got := complete(c, ""); !reflect.DeepEqual(got, fixed) {
		t.Errorf("fixed filters: %q", got)
	}

	c, f, _ := widgetsCommand(t, true, nil)
	parse(t, c, "--thing", "T7")
	if got := complete(c, ""); !reflect.DeepEqual(got, fixed) {
		t.Errorf("nothing cached: the fixed filters, got %q", got)
	}
	// Without rules, a fixed filter's values come from the manifest's enum; a custom filter has none.
	if got, want := complete(c, "status[eq]="), []string{"status[eq]=failed", "status[eq]=ready"}; !reflect.DeepEqual(got, want) {
		t.Errorf("nothing cached: a fixed filter's values %q, want %q", got, want)
	}
	if got := complete(c, "metadata.colour[eq]="); len(got) != 0 {
		t.Errorf("nothing cached: a custom filter's values %q", got)
	}
	writeCachedRules(t, f, completionRulesBody)
	if got, want := complete(c, ""), []string{"metadata.colour[eq]=", "metadata.colour[exists]=", "status[eq]="}; !reflect.DeepEqual(got, want) {
		t.Errorf("cached rules: %q, want %q", got, want)
	}
	// A value with a space comes back as it is: the completion script escapes it for the shell.
	if got, want := complete(c, "metadata.colour[eq]="), []string{"metadata.colour[eq]=blue", "metadata.colour[eq]=red", "metadata.colour[eq]=sky blue"}; !reflect.DeepEqual(got, want) {
		t.Errorf("values: %q, want %q", got, want)
	}
	if got := complete(c, "metadata.nope[eq]="); len(got) != 0 {
		t.Errorf("an unknown field's values: %q", got)
	}
}

// A completed value comes back unchanged, whatever it holds: cobra's completion scripts escape each candidate for the
// shell, so a value quoted here would reach the command with literal quotes.
func TestFilterCompletionValuesAreNotQuoted(t *testing.T) {
	for _, v := range []string{"R&D", "O'Brien", "sky blue", "a;b", "$HOME", "red", ""} {
		if got := completionValue(v); got != v {
			t.Errorf("%q: %q, want it unchanged", v, got)
		}
	}
}

func writeCachedRules(t *testing.T, f *cmdutil.Factory, body string) string {
	t.Helper()
	cfg, err := f.Config()
	if err != nil {
		t.Fatal(err)
	}
	cache := filterRulesCachePath(cfg.Dir(), cfg.Profile(), widgetRulesPath)
	if body == "" {
		return cache
	}
	if err := os.MkdirAll(filepath.Dir(cache), 0o700); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(cache, []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
	return cache
}

type tokenAuth struct{}

func (tokenAuth) Auth(context.Context, *cmdutil.Factory, cmdutil.AuthRequest) (core.Auth, *cmdutil.AuthInfo, error) {
	return core.Token("cait-pat-test"), &cmdutil.AuthInfo{Mode: "token"}, nil
}

// widgetsAgainst is widgetsCommand signed in to a test server, which answers the rules read with rules.
func widgetsAgainst(t *testing.T, stdin io.Reader, rules http.HandlerFunc) (*Command, *cmdutil.Factory) {
	t.Helper()
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == widgetRulesPath {
			rules(w, r)
			return
		}
		http.NotFound(w, r)
	}))
	t.Cleanup(srv.Close)
	c, f, _ := widgetsCommand(t, true, stdin)
	f.IO.Environ = []string{"CAITLYN_WORKSPACE=acme.caitlyn.ai", "CAITLYN_ENDPOINT=" + srv.URL}
	f.Auth = tokenAuth{}
	return c, f
}

// Completion reads the rules from the server within FilterRulesTimeout: a 200 is offered and kept for next time; a
// server that is too slow, or a 404, falls back to the rules kept last time.
func TestFilterCompletionReadsTheServer(t *testing.T) {
	old := FilterRulesTimeout
	FilterRulesTimeout = 200 * time.Millisecond
	t.Cleanup(func() { FilterRulesTimeout = old })
	cached := `{"fields":[{"key":"metadata.cached","custom":true,"operators":[{"operator":"eq"}]}]}`

	t.Run("200", func(t *testing.T) {
		c, f := widgetsAgainst(t, nil, func(w http.ResponseWriter, _ *http.Request) {
			w.Header().Set("Content-Type", "application/json")
			_, _ = io.WriteString(w, completionRulesBody)
		})
		parse(t, c, "--thing", "T7")
		cache := writeCachedRules(t, f, "")
		if got, want := complete(c, ""), []string{"metadata.colour[eq]=", "metadata.colour[exists]=", "status[eq]="}; !reflect.DeepEqual(got, want) {
			t.Errorf("from the server: %q, want %q", got, want)
		}
		if b, err := os.ReadFile(cache); err != nil || string(b) != completionRulesBody {
			t.Errorf("the rules were not kept: %q %v", b, err)
		}
	})

	t.Run("slow", func(t *testing.T) {
		release := make(chan struct{})
		t.Cleanup(func() { close(release) })
		c, f := widgetsAgainst(t, nil, func(w http.ResponseWriter, r *http.Request) {
			select {
			case <-release:
			case <-r.Context().Done():
			}
		})
		parse(t, c, "--thing", "T7")
		writeCachedRules(t, f, cached)
		// The server holds the read until the test ends: completion returns only by giving up at FilterRulesTimeout.
		if got, want := complete(c, ""), []string{"metadata.cached[eq]="}; !reflect.DeepEqual(got, want) {
			t.Errorf("a slow server: %q, want the kept rules %q", got, want)
		}
	})

	t.Run("404", func(t *testing.T) {
		c, f := widgetsAgainst(t, nil, func(w http.ResponseWriter, r *http.Request) { http.NotFound(w, r) })
		parse(t, c, "--thing", "T7")
		writeCachedRules(t, f, cached)
		if got, want := complete(c, ""), []string{"metadata.cached[eq]="}; !reflect.DeepEqual(got, want) {
			t.Errorf("a 404: %q, want the kept rules %q", got, want)
		}
	})
}

// Completion builds its input from the identifiers alone: --from-file - doesn't make it wait for standard input, which
// here is never written to, so a read would hang the test.
func TestFilterCompletionDoesNotReadStdin(t *testing.T) {
	stdin, w := io.Pipe() // never written to: a read blocks
	t.Cleanup(func() { _ = w.Close() })
	c, _ := widgetsAgainst(t, stdin, func(w http.ResponseWriter, _ *http.Request) {
		w.Header().Set("Content-Type", "application/json")
		_, _ = io.WriteString(w, completionRulesBody)
	})
	parse(t, c, "--thing", "T7", "--from-file", "-")
	if got, want := complete(c, "metadata.colour[eq]="), []string{"metadata.colour[eq]=blue", "metadata.colour[eq]=red", "metadata.colour[eq]=sky blue"}; !reflect.DeepEqual(got, want) {
		t.Errorf("%q, want %q", got, want)
	}
}

// An example gives its custom filters as the wire does; the command line it shows, and the CLI conformance cases
// run, gives each as --filter <field>[<operator>]=<value>, in the order of their keys.
func TestExampleFiltersAreFilterFlags(t *testing.T) {
	args, ok := exampleFilters(json.RawMessage(`{"filter[metadata.sinceVersion][lte]":"5.120","filter[metadata.pageType][eq]":"guide","filter[metadata.pageType][in]":"guide,tutorial"}`))
	want := []string{"--filter", "metadata.pageType[eq]=guide", "--filter", "metadata.pageType[in]=guide,tutorial", "--filter", "metadata.sinceVersion[lte]=5.120"}
	if !ok || !reflect.DeepEqual(args, want) {
		t.Fatalf("got %q, %v; want %q", args, ok, want)
	}
	for _, raw := range []string{`{"pageType":"guide"}`, `{"filter[metadata.pageType]":"guide"}`, `{"filter[metadata.pageType][]":"guide"}`, `{"filter[metadata.pageType][eq]":3}`, `{"filter[a[b]][eq]":"x"}`} {
		if args, ok := exampleFilters(json.RawMessage(raw)); ok {
			t.Errorf("%s: got %q, want the example refused", raw, args)
		}
	}
}
