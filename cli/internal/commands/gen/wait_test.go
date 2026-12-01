package gen

import (
	"testing"

	"github.com/caitlyn-ai/sdk/cli/internal/spec"
)

// A create's --wait follows what it made: the id in the 202's body, or failing that its Location.
func TestCreatedID(t *testing.T) {
	cases := []struct {
		body     map[string]any
		location string
		want     string
	}{
		{map[string]any{"id": "KB4T7YQ2WL"}, "/api/v3/knowledge-bases/KBOTHER", "KB4T7YQ2WL"},
		{map[string]any{}, "/api/v3/knowledge-bases/KB4T7YQ2WL", "KB4T7YQ2WL"},
		{nil, "https://your-company.caitlyn.ai/api/v3/knowledge-bases/KB4T7YQ2WL/", "KB4T7YQ2WL"},
		{map[string]any{"name": "Handbook"}, "", ""},
	}
	for _, c := range cases {
		if got := createdID(c.body, c.location); got != c.want {
			t.Errorf("createdID(%v, %q) = %q, want %q", c.body, c.location, got, c.want)
		}
	}
}

// Every wait the commands offer (a `wait` command, --wait after a long-running call, --wait after a change to a thing
// that has a watch) is one the CLI can follow: a watch the model adds a wait for must be wired into waitFor, or
// `caitlyn <noun> wait` says it isn't supported (as `unattended-runs wait` once did).
func TestEveryWaitIsWaitable(t *testing.T) {
	m, err := spec.Load()
	if err != nil {
		t.Fatal(err)
	}
	for _, c := range m.Commands {
		for kind, lr := range map[string]*spec.LongRunning{"waits": c.Waits, "longRunning": c.LongRunning, "scopeWatch": c.ScopeWatch} {
			if lr != nil && !Waitable(lr) {
				t.Errorf("caitlyn %s: its %s %s (filter %q) has no wait in waitFor", c.Name(), kind, lr.Watch, lr.Filter)
			}
		}
	}
}
