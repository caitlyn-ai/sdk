package gen

import (
	"strings"
	"testing"

	"github.com/caitlyn-ai/sdk/cli/internal/agent"
	"github.com/caitlyn-ai/sdk/cli/internal/cmdutil"
	"github.com/caitlyn-ai/sdk/cli/internal/iostreams"
	"github.com/caitlyn-ai/sdk/cli/internal/spec"
)

// A confirm entry naming an identifier the command no longer has (stale) keeps the guard on: it falls back to the
// command's first positional identifier, never to nothing.
func TestConfirmIdentifierFailsClosed(t *testing.T) {
	sc := &spec.Command{
		Args:        []*spec.Identifier{{Identifier: "agentId", Compact: &spec.Compact{Identifier: "version"}}},
		Identifiers: []*spec.Identifier{{Identifier: "workspaceId"}},
	}
	for wanted, want := range map[string]string{
		"":            "",
		"agentId":     "agentId",
		"version":     "version",
		"workspaceId": "workspaceId",
		"widgetId":    "agentId",
	} {
		if got := confirmIdentifier(wanted, sc); got != want {
			t.Errorf("confirmIdentifier(%q) = %q, want %q", wanted, got, want)
		}
	}
	if got := confirmIdentifier("widgetId", &spec.Command{}); got != "widgetId" {
		t.Errorf("with no identifiers at all, want the entry's own %q, got %q", "widgetId", got)
	}
}

// Under an agent, a destructive command's --confirm must name its target: an empty --confirm names nothing, a target
// the run has no value for is refused outright rather than asking for --confirm ”, and the exact target passes.
func TestConfirmedNeedsARealTarget(t *testing.T) {
	io, _, _ := iostreams.Test("")
	f := &cmdutil.Factory{IO: io, Globals: &cmdutil.Globals{Yes: true}, Home: t.TempDir(), WorkDir: t.TempDir()}
	f.Agent = agent.Mode{On: true, Name: "test"}
	a := Action{Name: "caitlyn agents delete", Impact: "destructive", Line: "caitlyn agents delete AGENT1"}
	for _, tc := range []struct {
		name, confirm string
		targets       []string
		ok            bool
		says          string
	}{
		{"no --confirm", "", []string{"AGENT1"}, false, "--confirm AGENT1"},
		{"an empty --confirm", " , ", []string{"AGENT1"}, false, "--confirm AGENT1"},
		{"another target", "AGENT2", []string{"AGENT1"}, false, "--confirm AGENT1"},
		{"the target", "AGENT1", []string{"AGENT1"}, true, ""},
		{"no value to name", "", []string{""}, false, "no target to name"},
		{"no value, and an empty --confirm", "", []string{""}, false, "no target to name"},
	} {
		f.Globals.Confirm = tc.confirm
		a.Targets = tc.targets
		err := Confirmed(f, a)
		if (err == nil) != tc.ok {
			t.Errorf("%s: err = %v, want ok %v", tc.name, err, tc.ok)
			continue
		}
		if err != nil {
			if msg := err.Error(); !strings.Contains(msg, tc.says) || strings.Contains(msg, "--confirm ''") {
				t.Errorf("%s: %q should say %q and never ask for --confirm ''", tc.name, msg, tc.says)
			}
		}
	}
}
