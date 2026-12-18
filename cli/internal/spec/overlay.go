package spec

import (
	"fmt"
	"sort"
	"strings"
	"sync"

	"gopkg.in/yaml.v3"

	cli "github.com/caitlyn-ai/sdk/cli"
)

// Overlay is naming.yaml: the CLI's own naming choices.
type Overlay struct {
	Aliases     map[string][]string        `yaml:"aliases"`
	Identifiers map[string]*IdentifierName `yaml:"identifiers"`
	Columns     map[string][]string        `yaml:"columns"`
	Next        map[string][]NextStep      `yaml:"next"`
	Impact      map[string]string          `yaml:"impact"`
	Confirm     map[string]string          `yaml:"confirm"`
	Scopes      map[string]string          `yaml:"scopes"`
	Groups      map[string]*GroupHelp      `yaml:"groups"`
	Commands    map[string]*GroupHelp      `yaml:"commands"`
}

// GroupHelp is a command group's or a hand-written command's help: its one line, its paragraph (or a paragraph put
// before its own), and example command lines, each after an optional `# title` line.
type GroupHelp struct {
	Short    string   `yaml:"short"`
	About    string   `yaml:"about"`
	Long     string   `yaml:"long"`
	Examples []string `yaml:"examples"`
	// Recipe is the line naming the recipe that uses it: "Recipe: <url>", last in the help.
	Recipe string `yaml:"recipe"`
	// Lead replaces the first paragraph of the command's own description and keeps the rest: for a generated command
	// whose description opens with words that can't name what it works on (a wait's generic "Waits until nothing is
	// running on it", or a watch's operation that serves several commands).
	Lead string `yaml:"lead"`
}

// WithLead is text with its first paragraph (up to the first blank line) replaced by g's Lead; text itself when g has
// none.
func (g *GroupHelp) WithLead(text string) string {
	if g == nil || strings.TrimSpace(g.Lead) == "" {
		return text
	}
	lead := strings.TrimSpace(g.Lead)
	text = strings.TrimSpace(text)
	if i := strings.Index(text, "\n\n"); i >= 0 {
		return lead + text[i:]
	}
	return lead
}

// IdentifierName is how a scope identifier is spelt on the command line.
type IdentifierName struct {
	Flag    string   `yaml:"flag"`
	Aliases []string `yaml:"aliases"`
	Arg     string   `yaml:"arg"`
	Default string   `yaml:"default"`
}

// NextStep is one "try:" line for an error code.
type NextStep struct {
	Run string `yaml:"run" json:"run"`
	Why string `yaml:"why" json:"why"`
}

var (
	overlayOnce sync.Once
	overlay     *Overlay
	overlayErr  error
)

// LoadOverlay returns the embedded naming.yaml, parsed once.
func LoadOverlay() (*Overlay, error) {
	overlayOnce.Do(func() {
		overlay, overlayErr = ParseOverlay(cli.NamingOverlay)
	})
	return overlay, overlayErr
}

// MustOverlay is LoadOverlay for code that runs after the root command has loaded it.
func MustOverlay() *Overlay {
	o, err := LoadOverlay()
	if err != nil {
		panic(err)
	}
	return o
}

// ParseOverlay reads an overlay.
func ParseOverlay(b []byte) (*Overlay, error) {
	var o Overlay
	dec := yaml.NewDecoder(strings.NewReader(string(b)))
	dec.KnownFields(true)
	if err := dec.Decode(&o); err != nil {
		return nil, fmt.Errorf("naming.yaml: %w", err)
	}
	return &o, nil
}

// Name returns how an identifier is spelt: its overlay entry, or one made from its name (knowledgeBaseId gives
// knowledge-base).
func (o *Overlay) Name(identifier string) IdentifierName {
	if n, ok := o.Identifiers[identifier]; ok && n != nil {
		out := *n
		if out.Arg == "" {
			out.Arg = out.Flag
		}
		return out
	}
	base := strings.TrimSuffix(identifier, "Id")
	k := Kebab(base)
	return IdentifierName{Flag: k, Arg: k}
}

// Kebab spells a lower camel case name in kebab-case: knowledgeBases gives knowledge-bases.
func Kebab(s string) string {
	var b strings.Builder
	for i, r := range s {
		if r >= 'A' && r <= 'Z' {
			if i > 0 {
				b.WriteByte('-')
			}
			b.WriteRune(r + ('a' - 'A'))
		} else {
			b.WriteRune(r)
		}
	}
	return b.String()
}

// Check reports what is wrong with the overlay whatever the model: an impact class that isn't one. An entry that names
// something the model doesn't have is Stale's, not Check's. scopeFamilies are the families of the scopes the model's
// permission catalogue grants: testdata/scope-families.json, which scripts/generate.sh writes for the tests alone,
// since the CLI itself never reads the catalogue.
func (o *Overlay) Check(m *Manifest, scopeFamilies []string) []string {
	problems, _ := o.check(m, scopeFamilies)
	return problems
}

// Stale reports every overlay entry that names something the manifest does not have: a noun, identifier, shape,
// member, error code, operation, or a scope family not among scopeFamilies (as for Check): something the model hasn't
// got (yet, or any more). The CLI ignores such an entry, so it fails nothing: an SDK merge request can add an entry
// before model:main brings in what it names, and a model can drop what an entry names, without either blocking the
// other (CONTRIBUTING.md, "When model:main fails on the CLI's tests"). The tests report them, and fail on them only
// under `scripts/test-cli.sh --stale`, which the cli:stale-entries job runs, allowed to fail, so a stale name shows on
// every pipeline until it is taken out (the CLI design, 11.2).
func (o *Overlay) Stale(m *Manifest, scopeFamilies []string) []string {
	_, stale := o.check(m, scopeFamilies)
	return stale
}

func (o *Overlay) check(m *Manifest, scopeFamilies []string) (problems, stale []string) {
	nouns := map[string]bool{}
	identifiers := map[string]bool{}
	codes := map[string]bool{}
	for _, c := range m.Commands {
		for i := 1; i < len(c.Path); i++ {
			nouns[strings.Join(c.Path[:i], " ")] = true
		}
		for _, id := range append(append([]*Identifier{}, c.Args...), c.Identifiers...) {
			identifiers[id.Identifier] = true
			if id.Compact != nil {
				identifiers[id.Compact.Identifier] = true
			}
		}
	}
	for _, op := range m.Operations {
		for code := range op.Codes() {
			codes[code] = true
		}
	}
	for noun := range o.Aliases {
		if !nouns[noun] {
			stale = append(stale, fmt.Sprintf("aliases: %q is not a command noun", noun))
		}
	}
	for id := range o.Identifiers {
		if !identifiers[id] {
			stale = append(stale, fmt.Sprintf("identifiers: %q is not a scope identifier", id))
		}
	}
	for shape, cols := range o.Columns {
		s, ok := m.Shapes[shape]
		if !ok {
			stale = append(stale, fmt.Sprintf("columns: %q is not a shape", shape))
			continue
		}
		for _, col := range cols {
			if !m.hasPath(s, col) {
				stale = append(stale, fmt.Sprintf("columns: %s has no member %q", shape, col))
			}
		}
	}
	for code := range o.Next {
		if !codes[code] && !clientCodes[code] {
			stale = append(stale, fmt.Sprintf("next: %q is not an error code any operation returns", code))
		}
	}
	for op, class := range o.Impact {
		if m.Operations[op] == nil {
			stale = append(stale, fmt.Sprintf("impact: %q is not an operation", op))
		}
		switch class {
		case "read", "write", "user-facing", "destructive":
		default:
			problems = append(problems, fmt.Sprintf("impact: %s has the unknown class %q", op, class))
		}
	}
	for op, id := range o.Confirm {
		if m.Operations[op] == nil {
			stale = append(stale, fmt.Sprintf("confirm: %q is not an operation", op))
		} else if !identifiers[id] {
			stale = append(stale, fmt.Sprintf("confirm: %s names %q, which is not a scope identifier", op, id))
		}
	}
	families := map[string]bool{}
	for _, f := range scopeFamilies {
		families[f] = true
	}
	for f := range o.Scopes {
		if !families[f] {
			stale = append(stale, fmt.Sprintf("scopes: %q is not a scope family in the permission catalogue", f))
		}
	}
	sort.Strings(problems)
	sort.Strings(stale)
	return problems, stale
}

// clientCodes are error codes the CLI or SDK raises itself rather than the server.
var clientCodes = map[string]bool{"PRECONDITION_REQUIRED": true, "AUTH_API_SCOPE_DENIED": true, "NOT_AVAILABLE_TO_CREDENTIALS": true}

func (m *Manifest) hasPath(s *Shape, path string) bool {
	parts := strings.Split(path, ".")
	cur := s
	for i, p := range parts {
		var found *Member
		for _, mem := range cur.Members {
			if mem.Wire == p || mem.Name == p {
				found = mem
				break
			}
		}
		if found == nil {
			return false
		}
		if i == len(parts)-1 {
			return true
		}
		if found.Type.Type != "ref" {
			return false
		}
		cur = m.Shapes[found.Type.Ref]
		if cur == nil {
			return false
		}
	}
	return true
}
