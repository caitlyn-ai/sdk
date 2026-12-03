package auth_test

import (
	"net/url"
	"regexp"
	"strings"
	"testing"
	"testing/synctest"
)

// ---------------------------------------------------------------- auth status lists every profile

// Two profiles signed in to the same workspace, as on a review: auth status with no --profile shows both, the one in
// use first and marked, each with the scopes its own sign-in was granted.
func TestStatusListsEveryProfile(t *testing.T) {
	h := newHarness(t)
	h.fake.with(func(f *fakeOAuth) { f.grantAsked = true })
	h.login()
	h.login("--profile", "review", "--read-only")

	all := statusList(t, h.mustRun("", "auth", "status", "-o", "json"))
	if len(all) != 2 {
		t.Fatalf("status lists %d profiles, want 2:\n%v", len(all), all)
	}
	if all[0]["profile"] != "default" || all[0]["active"] != true || all[0]["signedIn"] != true {
		t.Errorf("the profile in use isn't first: %v", all[0])
	}
	if all[1]["profile"] != "review" || all[1]["active"] != false || all[1]["signedIn"] != true || all[1]["workspace"] != ws {
		t.Errorf("the other profile: %v", all[1])
	}
	if got := scopesOf(all[0]); got != "api:admin" {
		t.Errorf("default's granted scopes %q, want api:admin", got)
	}
	if got := scopesOf(all[1]); got != "api:read" {
		t.Errorf("review's granted scopes %q, want api:read", got)
	}
	if all[1]["name"] != "Aroha Ngata" {
		t.Errorf("review's name %v, want the one GetCaller gave at sign-in", all[1]["name"])
	}
	if _, ok := all[1]["agent"]; ok {
		t.Error("an agent's view is given for a profile not in use")
	}

	h.tty = true
	r := h.mustRun("", "auth", "status")
	r.out = plain(r.out)
	for _, want := range []string{"(profile default, in use)", "(profile review)", "Granted        api:admin", "Granted        api:read", "Commands use profile default."} {
		if !strings.Contains(r.out, want) {
			t.Errorf("status lacks %q:\n%s", want, r.out)
		}
	}
	if strings.Index(r.out, "(profile default, in use)") > strings.Index(r.out, "(profile review)") {
		t.Errorf("the profile in use isn't first:\n%s", r.out)
	}

	// --profile names one: that one alone, still an array
	h.tty = false
	one := statusList(t, h.mustRun("", "auth", "status", "-o", "json", "--profile", "review"))
	if len(one) != 1 || one[0]["profile"] != "review" || one[0]["active"] != true || scopesOf(one[0]) != "api:read" {
		t.Errorf("auth status --profile review: %v", one)
	}
}

var ansi = regexp.MustCompile("\x1b\\[[0-9;]*m")

// plain is terminal output without its colours.
func plain(s string) string { return ansi.ReplaceAllString(s, "") }

func scopesOf(m map[string]any) string {
	c, _ := m["credential"].(map[string]any)
	l, _ := c["scopes"].([]any)
	var s []string
	for _, v := range l {
		s = append(s, v.(string))
	}
	return strings.Join(s, " ")
}

// Listing profiles reads their stored sign-ins only: a profile not in use is never refreshed, so its refresh token
// isn't rotated by someone looking.
func TestStatusDoesNotRefreshOtherProfiles(t *testing.T) {
	h := newHarness(t)
	h.fake.with(func(f *fakeOAuth) { f.expiresIn = 30 })
	h.login("--profile", "review")
	h.login()
	before := stored(t, personKey("review")).RefreshToken
	h.mustRun("", "auth", "status", "-o", "json")
	if after := stored(t, personKey("review")).RefreshToken; after != before {
		t.Error("auth status refreshed a profile that isn't in use")
	}
}

// The exit status is the profile in use's: signed out of it, status still shows the profile that is signed in, and
// exits 4.
func TestStatusExitFollowsTheProfileInUse(t *testing.T) {
	h := newHarness(t)
	h.login()
	h.login("--profile", "review")
	h.mustRun("", "auth", "logout")
	h.tty = true
	r := h.run("", "auth", "status")
	if r.code != 4 {
		t.Errorf("exit %d, want 4 (the profile in use isn't signed in)", r.code)
	}
	r.out = plain(r.out)
	for _, want := range []string{"(profile default, in use)", "Not signed in  caitlyn auth login --workspace " + ws, "(profile review)", "Granted        api:admin"} {
		if !strings.Contains(r.out, want) {
			t.Errorf("status lacks %q:\n%s", want, r.out)
		}
	}
}

// ---------------------------------------------------------------- auth logout and the other profiles

// The reviewer's case: signed in under default and review, logout --profile review again says there was nothing to
// remove, and now names the profile that is still signed in, so status showing it doesn't look like a failed logout.
func TestLogoutNothingToRemoveNamesTheOthers(t *testing.T) {
	h := newHarness(t)
	h.login()
	h.login("--profile", "review")
	h.mustRun("", "auth", "logout", "--profile", "review")
	r := h.mustRun("", "auth", "logout", "--profile", "review")
	for _, want := range []string{"there was nothing to remove", "Profile default is still signed in to " + ws, "--profile default", "--all"} {
		if !strings.Contains(r.errOut, want) {
			t.Errorf("logout lacks %q:\n%s", want, r.errOut)
		}
	}
}

func TestLogoutAll(t *testing.T) {
	h := newHarness(t)
	h.login()
	h.login("--profile", "review")
	rts := []string{stored(t, personKey("default")).RefreshToken, stored(t, personKey("review")).RefreshToken}
	if r := h.run("", "auth", "logout", "--all", "--profile", "review"); r.code != 2 {
		t.Errorf("--all with --profile: exit %d, want 2", r.code)
	}
	r := h.mustRun("", "auth", "logout", "--all")
	for _, p := range []string{"default", "review"} {
		if stored(t, personKey(p)) != nil {
			t.Errorf("profile %s is still signed in", p)
		}
		if !strings.Contains(r.errOut, "Signed out of "+ws+" (profile "+p+")") {
			t.Errorf("no line for %s:\n%s", p, r.errOut)
		}
	}
	h.fake.with(func(f *fakeOAuth) {
		if strings.Join(f.revoked, " ") != strings.Join(rts, " ") {
			t.Errorf("revoked %v, want %v", f.revoked, rts)
		}
	})
	if r := h.mustRun("", "auth", "logout", "--all"); !strings.Contains(r.errOut, "No profile is signed in") {
		t.Errorf("a second --all: %s", r.errOut)
	}
}

// At a terminal with more than one profile signed in, logout asks which; the answers pick profiles, or all of them.
func TestLogoutAsksWhichProfiles(t *testing.T) {
	for _, c := range []struct {
		name, answer string
		gone, kept   []string
	}{
		{"one of them", "2\n", []string{"review"}, []string{"default"}},
		{"all of them", "3\n", []string{"default", "review"}, nil},
		{"none", "\n", nil, []string{"default", "review"}},
	} {
		t.Run(c.name, func(t *testing.T) {
			h := newHarness(t)
			h.login()
			h.login("--profile", "review")
			h.tty = true
			r := h.mustRun(c.answer, "auth", "logout")
			if !strings.Contains(r.errOut, "Which profiles do you want to sign out of?") || !strings.Contains(r.errOut, "All of them") {
				t.Errorf("no question:\n%s", r.errOut)
			}
			for _, p := range c.gone {
				if stored(t, personKey(p)) != nil {
					t.Errorf("profile %s is still signed in", p)
				}
			}
			for _, p := range c.kept {
				if stored(t, personKey(p)) == nil {
					t.Errorf("profile %s was signed out", p)
				}
			}
		})
	}
}

// Nobody is asked away from a terminal, with -o json, with --yes, or with one profile signed in: logout signs out of
// the profile in use, as it always has.
func TestLogoutDoesNotAsk(t *testing.T) {
	for _, c := range []struct {
		name  string
		tty   bool
		args  []string
		extra bool
	}{
		{"not a terminal", false, nil, true},
		{"-o json", true, []string{"-o", "json"}, true},
		{"--yes", true, []string{"--yes"}, true},
		{"--no-input", true, []string{"--no-input"}, true},
		{"one profile", true, nil, false},
	} {
		t.Run(c.name, func(t *testing.T) {
			h := newHarness(t)
			h.login()
			if c.extra {
				h.login("--profile", "review")
			}
			h.tty = c.tty
			r := h.mustRun("", append([]string{"auth", "logout"}, c.args...)...)
			if strings.Contains(r.errOut, "Which profiles") {
				t.Errorf("asked:\n%s", r.errOut)
			}
			if stored(t, personKey("default")) != nil {
				t.Error("the profile in use is still signed in")
			}
			if c.extra && stored(t, personKey("review")) == nil {
				t.Error("the other profile was signed out")
			}
		})
	}
}

// ---------------------------------------------------------------- the scopes a sign-in was granted

// Browser sign-in asks for the scopes, and keeps the scope the token response grants, which consent can make
// different from what was asked: status shows the grant, never the request.
func TestBrowserLoginKeepsTheGrantedScope(t *testing.T) {
	h := newHarness(t)
	h.fake.with(func(f *fakeOAuth) { f.granted = "agents:read api:read" })
	h.login("--scopes", "api:admin")
	var q url.Values
	h.fake.with(func(f *fakeOAuth) { q = f.authorizeQ[0] })
	if q.Get("scope") != "api:admin" {
		t.Errorf("the authorisation request asked for %q, want api:admin", q.Get("scope"))
	}
	if e := stored(t, personKey("default")); e.Scope != "agents:read api:read" {
		t.Errorf("stored scope %q, want the granted agents:read api:read", e.Scope)
	}
	if got := scopesOf(statusJSON(t, h.mustRun("", "auth", "status", "-o", "json"))); got != "agents:read api:read" {
		t.Errorf("status shows %q, want the granted scopes", got)
	}
}

// A token response with no scope (a workspace from before the app returned it) keeps what was asked for.
func TestBrowserLoginWithoutScopeKeepsTheRequest(t *testing.T) {
	h := newHarness(t)
	h.fake.with(func(f *fakeOAuth) { f.omitScope = true })
	h.login("--read-only")
	if e := stored(t, personKey("default")); e.Scope != "api:read" {
		t.Errorf("stored scope %q, want the requested api:read", e.Scope)
	}
}

// Device sign-in sends the scopes on the device authorisation request, and keeps the grant.
func TestDeviceLoginSendsAndKeepsScopes(t *testing.T) {
	h := newHarness(t)
	h.memory = true
	h.fake.with(func(f *fakeOAuth) { f.deviceScript, f.grantAsked = []string{"ok"}, true })
	synctest.Test(t, func(t *testing.T) {
		h.mustRun("", "auth", "login", "--workspace", ws, "--device", "--read-only")
	})
	h.fake.with(func(f *fakeOAuth) {
		if s := f.deviceStarts[0].Get("scope"); s != "api:read" {
			t.Errorf("device authorisation asked for %q, want api:read", s)
		}
	})
	if e := stored(t, personKey("default")); e == nil || e.Scope != "api:read" {
		t.Errorf("stored %+v, want scope api:read", e)
	}
}

// Signing a profile in again with --scopes replaces an earlier --read-only, and --read-only an earlier --scopes.
func TestLoginReplacesTheProfilesEarlierScopeChoice(t *testing.T) {
	h := newHarness(t)
	h.login("--read-only")
	if !strings.Contains(h.configFile(), "read_only = true") {
		t.Fatalf("config:\n%s", h.configFile())
	}
	h.login("--scopes", "api:admin")
	if cfg := h.configFile(); strings.Contains(cfg, "read_only") || !strings.Contains(cfg, `scopes = ["api:admin"]`) {
		t.Errorf("--scopes left the earlier --read-only:\n%s", cfg)
	}
	h.login("--read-only")
	if cfg := h.configFile(); strings.Contains(cfg, "scopes =") {
		t.Errorf("--read-only left the earlier --scopes:\n%s", cfg)
	}
}

// ---------------------------------------------------------------- staff sign-in

func TestStaffSignInBrowser(t *testing.T) {
	h := newHarness(t)
	h.login()
	h.env = []string{"CAITLYN_STAFF_SIGN_IN=1"}
	h.login("--profile", "staff")
	h.mu.Lock()
	plain, staff := h.opened[0], h.opened[1]
	h.mu.Unlock()
	if strings.Contains(plain, "staff") {
		t.Errorf("staff sign-in without CAITLYN_STAFF_SIGN_IN: %s", plain)
	}
	u, _ := url.Parse(staff)
	if !strings.HasSuffix(u.RawQuery, "&staff") || u.Query().Get("client_id") != "caitlyn-cli" {
		t.Errorf("the authorisation URL doesn't end with &staff: %s", staff)
	}
}

func TestStaffSignInDevice(t *testing.T) {
	h := newHarness(t)
	h.memory = true
	h.env = []string{"CAITLYN_STAFF_SIGN_IN=true"}
	h.fake.with(func(f *fakeOAuth) { f.deviceScript = []string{"ok"} })
	var r result
	synctest.Test(t, func(t *testing.T) {
		r = h.mustRun("", "auth", "login", "--workspace", ws, "--device")
	})
	if !strings.Contains(r.errOut, "https://"+ws+"/device?staff") {
		t.Errorf("the device page isn't the staff one:\n%s", r.errOut)
	}
}

// The setting is hidden: no help mentions it.
func TestStaffSignInIsHidden(t *testing.T) {
	h := newHarness(t)
	for _, args := range [][]string{{"auth", "login", "--help"}, {"auth", "--help"}, {"config", "list"}} {
		r := h.run("", args...)
		if strings.Contains(strings.ToLower(r.out+r.errOut), "staff") {
			t.Errorf("caitlyn %s mentions staff sign-in:\n%s", strings.Join(args, " "), r.out)
		}
	}
}
