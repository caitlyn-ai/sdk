package conformance

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"reflect"
	"slices"
	"strings"
	"testing"
	"unicode"

	"github.com/caitlyn-ai/sdk/go"
)

// An example's call, found in the scope tree (conformance/cases/scope-tree.json) as every generator places the
// operations (PROTOCOL.md 10), and made through the generated client by reflection, as the Python harness does. So a
// new operation in the model is called the moment it is generated, with no entry here: model:main's suites pass for a
// model that only adds operations. The spelling follows the Go generator (codegen/go GoScopes and Names):
//
//   - a collection is a field of its parent (c.KnowledgeBases), and its scope a method on that parent named in the
//     singular, taking the collection's identifiers (c.KnowledgeBase(id), c.Core.Operation(kb, op));
//   - a named scope is a method with no arguments (agent.Draft(), agent.Live());
//   - a namespace and a singleton scope are fields (kb.Ingestion, kb.Access);
//   - a method is its name exported, and a list's one page is <Name>Page;
//   - a method takes the context, its leading identifiers as strings, its input (when it has one) and call options.

// scopeNode is a node of the scope tree.
type scopeNode struct {
	Kind        string                `json:"kind"`
	Name        string                `json:"name"`
	Singular    string                `json:"singular"`
	Alias       string                `json:"alias"`
	Identifiers []scopeIdentifier     `json:"identifiers"`
	Methods     []scopeMethod         `json:"methods"`
	Children    map[string]*scopeNode `json:"children"`
	Scope       *scopeNode            `json:"scope"`
}

type scopeIdentifier struct {
	Name  string `json:"name"`
	Fixed string `json:"fixed"`
}

type scopeMethod struct {
	Name      string   `json:"name"`
	Operation string   `json:"operation"`
	Estimate  string   `json:"estimate"`
	Leading   []string `json:"leading"`
	Fills     []struct {
		Member     string `json:"member"`
		Identifier string `json:"identifier"`
	} `json:"fills"`
}

// scopePlace is where an operation is called: the nodes from the client down to its method.
type scopePlace struct {
	chain  []*scopeNode
	method scopeMethod
	// estimate: the place is the method's estimate (Estimate<Name>), not the method itself
	estimate bool
}

// scopePlaces maps each operation to its places in the scope tree, a method's estimate included.
func scopePlaces(t *testing.T) map[string][]scopePlace {
	t.Helper()
	b, err := os.ReadFile(filepath.Join(root, "conformance", "cases", "scope-tree.json"))
	if err != nil {
		t.Fatal(err)
	}
	var tree scopeNode
	if err := json.Unmarshal(b, &tree); err != nil {
		t.Fatal(err)
	}
	out := map[string][]scopePlace{}
	var walk func(n *scopeNode, chain []*scopeNode)
	walk = func(n *scopeNode, chain []*scopeNode) {
		here := append(append([]*scopeNode{}, chain...), n)
		for _, m := range n.Methods {
			out[m.Operation] = append(out[m.Operation], scopePlace{here, m, false})
			if m.Estimate != "" {
				out[m.Estimate] = append(out[m.Estimate], scopePlace{here, m, true})
			}
		}
		// In the tree's own order of names, so the same example always finds the same place
		names := make([]string, 0, len(n.Children))
		for name := range n.Children {
			names = append(names, name)
		}
		slices.Sort(names)
		for _, name := range names {
			walk(n.Children[name], here)
		}
		if n.Scope != nil {
			walk(n.Scope, here)
		}
	}
	walk(&tree, nil)
	return out
}

// identifierValue is the value an example gives an identifier: through the member the method fills from it.
func identifierValue(members map[string]json.RawMessage, m scopeMethod, identifier string) string {
	name := identifier
	for _, f := range m.Fills {
		if f.Identifier == identifier {
			if _, ok := members[f.Member]; ok {
				name = f.Member
			}
		}
	}
	var s string
	json.Unmarshal(members[name], &s)
	if s == "" {
		return "x"
	}
	return s
}

// fixedFits: a named scope (agent.Draft()) fits an example only when the example names the same version.
func fixedFits(p scopePlace, members map[string]json.RawMessage) bool {
	for _, n := range p.chain {
		for _, i := range n.Identifiers {
			if i.Fixed == "" {
				continue
			}
			member := i.Name
			for _, f := range p.method.Fills {
				if f.Identifier == i.Name {
					member = f.Member
				}
			}
			if raw, ok := members[member]; ok {
				var s string
				json.Unmarshal(raw, &s)
				if s != i.Fixed {
					return false
				}
			}
		}
	}
	return true
}

// goExported spells a name as the Go generator exports it (Names.exported): words, each capitalised, with Go's
// initialisms.
func goExported(name string) string {
	initialisms := map[string]string{
		"id": "ID", "ids": "IDs", "url": "URL", "uri": "URI", "api": "API", "http": "HTTP", "https": "HTTPS",
		"json": "JSON", "sha256": "SHA256", "etag": "ETag", "uuid": "UUID", "sse": "SSE", "ip": "IP", "html": "HTML",
		"sql": "SQL", "ttl": "TTL", "oauth": "OAuth", "kms": "KMS",
	}
	var out strings.Builder
	for _, w := range goWords(name) {
		if i, ok := initialisms[w]; ok {
			out.WriteString(i)
		} else {
			out.WriteString(strings.ToUpper(w[:1]) + w[1:])
		}
	}
	return out.String()
}

// goWords splits camelCase, PascalCase and separated names into lower-case words, as Names.words does.
func goWords(name string) []string {
	var out []string
	var cur []rune
	flush := func() {
		if len(cur) > 0 {
			out = append(out, string(cur))
			cur = nil
		}
	}
	r := []rune(name)
	for i, ch := range r {
		if strings.ContainsRune("_-. /", ch) {
			flush()
			continue
		}
		if unicode.IsUpper(ch) && len(cur) > 0 {
			prevLower := unicode.IsLower(r[i-1]) || unicode.IsDigit(r[i-1])
			nextLower := i+1 < len(r) && unicode.IsLower(r[i+1])
			if prevLower || (unicode.IsUpper(r[i-1]) && nextLower) {
				flush()
			}
		}
		cur = append(cur, unicode.ToLower(ch))
	}
	flush()
	return out
}

// viaScopeTree calls an example's operation through the generated client, at the place in the scope tree that fits
// the example best (the one whose method fills the most of the example's members).
func viaScopeTree(t *testing.T, places map[string][]scopePlace, c *caitlyn.Client, op string, raw json.RawMessage) (any, error) {
	t.Helper()
	var members map[string]json.RawMessage
	if err := json.Unmarshal(raw, &members); err != nil {
		t.Fatal(err)
	}
	var best *scopePlace
	bestFilled := -1
	for i, p := range places[op] {
		if !fixedFits(p, members) {
			continue
		}
		// A place whose scope needs an identifier the example does not give is not where the example calls it (a
		// knowledge base's access, not a folder's), as the TypeScript harness decides
		missing := false
		for _, f := range p.method.Fills {
			if _, ok := members[f.Member]; !ok && !p.estimate {
				missing = true
			}
		}
		if missing {
			continue
		}
		filled := map[string]bool{}
		for _, f := range p.method.Fills {
			if _, ok := members[f.Member]; ok {
				filled[f.Member] = true
			}
		}
		if len(filled) > bestFilled {
			best, bestFilled = &places[op][i], len(filled)
		}
	}
	if best == nil {
		t.Fatalf("%s: no place in the scope tree fits the example", op)
	}
	ids := func(n *scopeNode) []reflect.Value {
		var out []reflect.Value
		for _, i := range n.Identifiers {
			out = append(out, reflect.ValueOf(identifierValue(members, best.method, i.Name)))
		}
		return out
	}
	at := reflect.ValueOf(c)
	where := "caitlyn"
	get := func(name string, args []reflect.Value, method bool) {
		t.Helper()
		if method {
			fn := at.MethodByName(name)
			if !fn.IsValid() {
				t.Fatalf("%s: %s has no method %s (%s)", op, where, name, at.Type())
			}
			at = fn.Call(args)[0]
		} else {
			f := reflect.Indirect(at).FieldByName(name)
			if !f.IsValid() {
				t.Fatalf("%s: %s has no field %s (%s)", op, where, name, at.Type())
			}
			at = f
		}
		where += "." + name
	}
	chain := best.chain
	for i := 1; i < len(chain); i++ {
		parent, n := chain[i-1], chain[i]
		switch {
		case n.Kind == "collection" && i+1 < len(chain) && n.Scope == chain[i+1]:
			// The collection's scope: a method on this parent, in the singular, taking the collection's identifiers
			get(goExported(n.Singular), ids(n), true)
			i++
		case n.Kind == "scope" && parent.Scope == n:
			t.Fatalf("%s: %s reached a collection's scope without its collection", op, where)
		case n.Alias != "":
			get(goExported(n.Alias), nil, true)
		default:
			get(goExported(n.Name), nil, false)
		}
	}
	name := goExported(best.method.Name)
	var fn reflect.Value
	if best.estimate {
		name = "Estimate" + name
	} else {
		fn = at.MethodByName(name + "Page")
	}
	if !fn.IsValid() {
		fn = at.MethodByName(name)
	}
	if !fn.IsValid() {
		t.Fatalf("%s: %s has no method %s (%s)", op, where, name, at.Type())
	}
	typ := fn.Type()
	args := []reflect.Value{reflect.ValueOf(context.Background())}
	for _, l := range best.method.Leading {
		args = append(args, reflect.ValueOf(identifierValue(members, best.method, l)))
	}
	var opts []caitlyn.CallOption
	if k := len(args); k < typ.NumIn()-1 && typ.In(k).Kind() == reflect.Pointer && typ.In(k).Elem().Kind() == reflect.Struct {
		// The input: a pointer to the operation's Input type
		in, o := fillValue(t, raw, typ.In(k).Elem())
		args, opts = append(args, in), o
	} else {
		_, opts = fill[struct{}](t, raw)
	}
	if !typ.IsVariadic() || typ.In(typ.NumIn()-1) != reflect.TypeOf([]caitlyn.CallOption{}) || len(args) != typ.NumIn()-1 {
		t.Fatalf("%s: %s.%s is %s, not a call the scope tree describes: give it an entry in exampleOverrides", op, where, fn.Type(), typ)
	}
	for _, o := range opts {
		args = append(args, reflect.ValueOf(o))
	}
	outs := fn.Call(args)
	if err, _ := outs[1].Interface().(error); err != nil {
		return nil, err
	}
	out := outs[0]
	// A watch's stream: the example checks the request, which the mock has seen once its response arrived (drain)
	if closeFn := out.MethodByName("Close"); closeFn.IsValid() && out.MethodByName("Events").IsValid() {
		closeFn.Call(nil)
		return nil, nil
	}
	return response(out.Interface()), nil
}

// exampleCall is how TestExamples and if-match.optional-set call an operation: its hand-written entry when it has one,
// else through the scope tree.
func exampleCall(places map[string][]scopePlace, op string) func(t *testing.T, c *caitlyn.Client, in json.RawMessage) (any, error) {
	if call, ok := exampleOverrides[op]; ok {
		return call
	}
	return func(t *testing.T, c *caitlyn.Client, in json.RawMessage) (any, error) {
		return viaScopeTree(t, places, c, op, in)
	}
}

// TestExampleOverrides holds the hand-written calls to the operations the scope tree cannot describe, so every other
// operation's examples go through viaScopeTree, the path a new operation takes. Calling one of these through the
// scope tree fails; an entry for any other operation would hide a gap in the walk that a new operation would meet.
func TestExampleOverrides(t *testing.T) {
	want := []string{"CreateDocument", "CreateDocumentVersion", "EstimateDocumentVersion", "EstimateIngestion", "SendMessage", "WatchKnowledgeBase"}
	got := make([]string, 0, len(exampleOverrides))
	for op := range exampleOverrides {
		got = append(got, op)
	}
	slices.Sort(got)
	if !slices.Equal(got, want) {
		t.Fatalf("exampleOverrides has %v, want %v: call an operation through the scope tree (viaScopeTree) unless its call takes a file, a message or a per-thing watch", got, want)
	}
}
