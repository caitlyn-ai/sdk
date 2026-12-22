package spec

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
)

// scopeFamilies are the families of the scopes the model's permission catalogue grants, which scripts/generate.sh
// writes to testdata/ for these tests alone: the CLI itself never reads the catalogue.
func scopeFamilies(t *testing.T) []string {
	t.Helper()
	data, err := os.ReadFile("testdata/scope-families.json")
	if err != nil {
		t.Fatal(err)
	}
	var families []string
	if err := json.Unmarshal(data, &families); err != nil {
		t.Fatal(err)
	}
	if len(families) == 0 {
		t.Fatal("testdata/scope-families.json has no scope families: run make generate")
	}
	return families
}

// TestOverlayEntriesAreRightOrStale fails the build when naming.yaml has an entry that is wrong whatever the model
// (an impact class that isn't one), and reports every entry that names a command noun, identifier, shape, member,
// operation, error code or scope family the manifest doesn't have (11.2): a failure only under
// `scripts/test-cli.sh --stale` (spec.ReportStale).
func TestOverlayEntriesAreRightOrStale(t *testing.T) {
	m, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	o, err := LoadOverlay()
	if err != nil {
		t.Fatal(err)
	}
	if problems := o.Check(m, scopeFamilies(t)); len(problems) > 0 {
		t.Fatalf("naming.yaml:\n  %s", strings.Join(problems, "\n  "))
	}
	for _, p := range o.Stale(m, scopeFamilies(t)) {
		ReportStale(t, "%s", p)
	}
}

func TestOverlayCheckCatchesStaleNames(t *testing.T) {
	m, _ := Load()
	o, err := ParseOverlay([]byte("aliases: {widgets: [w]}\nidentifiers: {widgetId: {flag: widget}}\ncolumns: {Agent: [nope]}\nnext: {NO_SUCH_CODE: []}\nimpact: {NoSuchOp: write, GetAgent: sideways}\nscopes: {widgets: \"widgets: none\"}\nconfirm: {NoSuchOp: agentId, DeleteAgent: widgetId}\n"))
	if err != nil {
		t.Fatal(err)
	}
	// Names the model doesn't have are stale, not problems: a model can gain or lose them without failing the build
	stale := o.Stale(m, scopeFamilies(t))
	if len(stale) != 8 {
		t.Fatalf("want 8 stale entries, got %v", stale)
	}
	if !strings.Contains(strings.Join(stale, "\n"), `scopes: "widgets" is not a scope family`) {
		t.Fatalf("the scope family the model doesn't grant isn't among them: %v", stale)
	}
	// An impact class that isn't one is wrong whatever the model
	if got := o.Check(m, scopeFamilies(t)); len(got) != 1 || !strings.Contains(got[0], `"sideways"`) {
		t.Fatalf("want the one unknown impact class, got %v", got)
	}
}

// fakeT records what ReportStale does with a stale entry.
type fakeT struct{ logs, errors int }

func (f *fakeT) Helper()               {}
func (f *fakeT) Logf(string, ...any)   { f.logs++ }
func (f *fakeT) Errorf(string, ...any) { f.errors++ }

func TestStaleEntriesFailOnlyWhenAskedTo(t *testing.T) {
	t.Setenv(StaleEntriesEnv, "")
	quiet := &fakeT{}
	ReportStale(quiet, "groups: %q names no group", "widgets")
	t.Setenv(StaleEntriesEnv, "fail")
	strict := &fakeT{}
	ReportStale(strict, "groups: %q names no group", "widgets")
	if quiet.logs != 1 || quiet.errors != 0 || strict.errors != 1 {
		t.Fatalf("reported %+v by default and %+v under %s=fail", quiet, strict, StaleEntriesEnv)
	}
}

func TestManifestShape(t *testing.T) {
	m, err := Load()
	if err != nil {
		t.Fatal(err)
	}
	if m.Version == "" || m.ModelVersion == "" || len(m.Commands) == 0 {
		t.Fatalf("manifest: version %q model %q, %d commands", m.Version, m.ModelVersion, len(m.Commands))
	}
	seen := map[string]bool{}
	for _, c := range m.Commands {
		if seen[c.Name()] {
			t.Errorf("two commands at %s", c.Name())
		}
		seen[c.Name()] = true
		if c.Operation != "" && m.Op(c.Operation) == nil {
			t.Errorf("%s calls %s, which isn't in the manifest", c.Name(), c.Operation)
		}
	}
	// the compact form: an agent and its version are one value
	for _, name := range []string{"agents versions get", "agents versions publish"} {
		var c *Command
		for _, x := range m.Commands {
			if x.Name() == name {
				c = x
			}
		}
		if c == nil || len(c.Args) != 1 || c.Args[0].Compact == nil {
			t.Errorf("%s should take AGENT@version", name)
		}
	}
}

func TestKebab(t *testing.T) {
	for in, want := range map[string]string{"knowledgeBases": "knowledge-bases", "deleteMany": "delete-many", "get": "get"} {
		if got := Kebab(in); got != want {
			t.Errorf("Kebab(%s) = %s", in, got)
		}
	}
}

// @filterable is read as {fields, custom}, and as the old map of fixed filters (PROTOCOL.md 18).
func TestFilterableReadsBothForms(t *testing.T) {
	var old, fixed, custom, alone Filterable
	for b, f := range map[string]*Filterable{
		`{"status":["eq"],"custom":["eq"]}`: &old,
		`{"fields":{"status":["eq"]}}`:      &fixed,
		`{"fields":{"status":["eq"]},"custom":{"path":"metadata","member":"filters","rules":"GetRules","rulesPath":"/v3/x/{id}/filter-rules","rulesLabels":["id"]}}`: &custom,
		`{"custom":{"path":"metadata","member":"filters","rules":"GetRules","rulesPath":"/r"}}`:                                                                      &alone,
	} {
		if err := json.Unmarshal([]byte(b), f); err != nil {
			t.Fatalf("%s: %v", b, err)
		}
	}
	if len(old.Fields) != 2 || old.Custom != nil || old.Fields["custom"][0] != "eq" {
		t.Errorf("the old map: %+v", old)
	}
	if len(fixed.Fields) != 1 || fixed.Custom != nil {
		t.Errorf("fields alone: %+v", fixed)
	}
	if custom.Custom == nil || custom.Custom.RulesPath != "/v3/x/{id}/filter-rules" || custom.Custom.RulesLabels[0] != "id" {
		t.Errorf("custom: %+v", custom.Custom)
	}
	if !alone.HasFilters() || len(alone.Fields) != 0 {
		t.Errorf("custom filters alone take --filter: %+v", alone)
	}
	if !custom.IsCustom("metadata.colour") || custom.IsCustom("metadata") || custom.IsCustom("metadata.") || custom.IsCustom("status") || old.IsCustom("metadata.x") {
		t.Error("IsCustom")
	}
	var none *Filterable
	if none.HasFilters() || none.IsCustom("metadata.x") {
		t.Error("no @filterable has filters")
	}
}
