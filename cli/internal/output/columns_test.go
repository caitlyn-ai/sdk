package output

import (
	"encoding/json"
	"slices"
	"testing"

	"github.com/caitlyn-ai/sdk/cli/internal/spec"
)

// The overlay's columns for a shape are used while the items have any of them; when they have none (a stale
// naming.yaml entry, for members the model no longer has) the table falls back to the default columns rather than
// show nothing but "none".
func TestOverlayColumnsFallBackWhenNoneArePresent(t *testing.T) {
	o, err := spec.ParseOverlay([]byte("columns:\n  Agent: [name, owner.email]\n  Widget: [colour, size]\n"))
	if err != nil {
		t.Fatal(err)
	}
	p := &Printer{o: o}
	items := []json.RawMessage{json.RawMessage(`{"id":"a1","name":"HR assistant","status":"live"}`)}
	if got := p.Columns("Agent", items); !slices.Equal(got, []string{"name", "owner.email"}) {
		t.Errorf("Agent: got %v, want the overlay's", got)
	}
	if got := p.Columns("Widget", items); !slices.Equal(got, []string{"name", "id", "status"}) {
		t.Errorf("Widget: got %v, want the defaults", got)
	}
	if got := p.Columns("Widget", nil); !slices.Equal(got, []string{"colour", "size"}) {
		t.Errorf("Widget with no items: got %v, want the overlay's", got)
	}
}
