package root

import (
	"testing"

	"github.com/caitlyn-ai/sdk/cli/internal/spec"
	"github.com/spf13/cobra"
)

// Help for a group the model doesn't have (yet, or any more) lands nowhere: not on the group above it, which cobra's
// Find returns for a path it can't match.
func TestGroupHelpForNoGroupLandsNowhere(t *testing.T) {
	root := &cobra.Command{Use: "caitlyn"}
	org := &cobra.Command{Use: "organisation", Short: "The organisation your workspace belongs to"}
	org.AddCommand(&cobra.Command{Use: "get", Short: "Get the organisation", Run: func(*cobra.Command, []string) {}})
	root.AddCommand(org)
	o, err := spec.ParseOverlay([]byte("groups:\n  organisation spending-limits:\n    short: What the organisation may spend\n"))
	if err != nil {
		t.Fatal(err)
	}
	applyGroupHelp(root, o)
	if org.Short != "The organisation your workspace belongs to" {
		t.Fatalf("organisation's line became %q", org.Short)
	}
	// and an entry that names a group still lands on it
	o, err = spec.ParseOverlay([]byte("groups:\n  organisation:\n    short: Your organisation\n"))
	if err != nil {
		t.Fatal(err)
	}
	applyGroupHelp(root, o)
	if org.Short != "Your organisation" {
		t.Fatalf("organisation's line is %q, not the overlay's", org.Short)
	}
}
