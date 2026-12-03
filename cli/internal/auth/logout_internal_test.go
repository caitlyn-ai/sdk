package auth

import (
	"strings"
	"testing"
)

func TestAskWhichToSignOut(t *testing.T) {
	person := logoutAsk{canPrompt: true, stdoutTTY: true, signedIn: 2}
	if !askWhichToSignOut(person) {
		t.Error("a person at a terminal with two profiles signed in isn't asked")
	}
	for name, a := range map[string]logoutAsk{
		"stdin or stderr not a terminal, CI, agent mode or --no-input": {stdoutTTY: true, signedIn: 2},
		"stdout not a terminal": {canPrompt: true, signedIn: 2},
		"--profile":             {canPrompt: true, stdoutTTY: true, profileChosen: true, signedIn: 2},
		"--yes":                 {canPrompt: true, stdoutTTY: true, yes: true, signedIn: 2},
		"-o json":               {canPrompt: true, stdoutTTY: true, machineOutput: true, signedIn: 2},
		"one profile":           {canPrompt: true, stdoutTTY: true, signedIn: 1},
		"none":                  {canPrompt: true, stdoutTTY: true},
	} {
		if askWhichToSignOut(a) {
			t.Errorf("%s: asked", name)
		}
	}
}

func TestProfilesPicked(t *testing.T) {
	in := []profileSignIn{{Profile: "default"}, {Profile: "review"}, {Profile: "staging"}}
	names := func(ps []profileSignIn) string {
		var s []string
		for _, p := range ps {
			s = append(s, p.Profile)
		}
		return strings.Join(s, ",")
	}
	for _, c := range []struct {
		picked []int
		want   string
	}{
		{nil, ""},
		{[]int{1}, "review"},
		{[]int{2, 0, 2}, "default,staging"},
		{[]int{3}, "default,review,staging"},
		{[]int{0, 3}, "default,review,staging"},
		{[]int{-1, 9}, ""},
	} {
		if got := names(profilesPicked(in, c.picked)); got != c.want {
			t.Errorf("profilesPicked(%v) = %q, want %q", c.picked, got, c.want)
		}
	}
}

func TestStillSignedIn(t *testing.T) {
	one := []profileSignIn{{Profile: "default", Workspace: "acme.caitlyn.ai"}, {Profile: "review", Workspace: "acme.caitlyn.ai"}}
	if got := stillSignedIn(one, "review"); got != "Profile default is still signed in to acme.caitlyn.ai. Sign it out with caitlyn auth logout --profile default, or every profile with --all." {
		t.Errorf("one other: %q", got)
	}
	if got := stillSignedIn(one[:1], "default"); got != "" {
		t.Errorf("none other: %q", got)
	}
	two := append(one, profileSignIn{Profile: "staging", Workspace: "acme-staging.caitlyn.ai", Name: "Aroha Ngata"})
	if got := stillSignedIn(two, "default"); !strings.Contains(got, "review (acme.caitlyn.ai), staging (acme-staging.caitlyn.ai, Aroha Ngata)") {
		t.Errorf("two others: %q", got)
	}
}

func TestWithStaff(t *testing.T) {
	for in, want := range map[string]string{
		"https://acme.caitlyn.ai/device":                      "https://acme.caitlyn.ai/device?staff",
		"https://acme.caitlyn.ai/api/oauth/authorize?a=1&b=2": "https://acme.caitlyn.ai/api/oauth/authorize?a=1&b=2&staff",
		"https://acme.caitlyn.ai/device?staff":                "https://acme.caitlyn.ai/device?staff",
	} {
		if got := withStaff(in); got != want {
			t.Errorf("withStaff(%s) = %s, want %s", in, got, want)
		}
	}
}
