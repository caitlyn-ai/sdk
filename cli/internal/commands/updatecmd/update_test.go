package updatecmd_test

import (
	"archive/tar"
	"bytes"
	"compress/gzip"
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"testing/synctest"
	"time"

	"aead.dev/minisign"

	"github.com/caitlyn-ai/sdk/cli/internal/cmdutil"
	"github.com/caitlyn-ai/sdk/cli/internal/commands"
	"github.com/caitlyn-ai/sdk/cli/internal/commands/root"
	"github.com/caitlyn-ai/sdk/cli/internal/commands/updatecmd"
	"github.com/caitlyn-ai/sdk/cli/internal/exitcode"
	"github.com/caitlyn-ai/sdk/cli/internal/iostreams"
	"github.com/caitlyn-ai/sdk/cli/internal/update"
)

var registerOnce sync.Once

// server publishes releases signed with a key made for the test.
type server struct {
	srv *httptest.Server
	// handler is srv's: the updater reaches it through an in-memory transport, so the notice tests run inside a
	// synctest bubble. While hold is set, the channel pointer isn't answered until hold is closed or the request's
	// context ends.
	handler  http.Handler
	hold     atomic.Pointer[chan struct{}]
	pub      string
	priv     minisign.PrivateKey
	files    map[string][]byte
	pointers atomic.Int32
}

func newServer(t *testing.T) *server {
	pub, priv, _ := minisign.GenerateKey(rand.Reader)
	pk, _ := pub.MarshalText()
	s := &server{pub: string(pk), priv: priv, files: map[string][]byte{}}
	s.handler = http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if strings.Contains(r.URL.Path, "/channels/") {
			s.pointers.Add(1)
			if hold := s.hold.Load(); hold != nil {
				select {
				case <-*hold:
				case <-r.Context().Done():
				}
				return
			}
		}
		b, ok := s.files[strings.TrimPrefix(r.URL.Path, "/cli/")]
		if !ok {
			http.NotFound(w, r)
			return
		}
		_, _ = w.Write(b)
	})
	s.srv = httptest.NewServer(s.handler)
	t.Cleanup(s.srv.Close)
	return s
}

func (s *server) publish(version, channel string) {
	body := []byte("#!caitlyn " + version + "\n")
	var b bytes.Buffer
	gz := gzip.NewWriter(&b)
	tw := tar.NewWriter(gz)
	_ = tw.WriteHeader(&tar.Header{Name: "caitlyn", Mode: 0o755, Size: int64(len(body)), Typeflag: tar.TypeReg})
	_, _ = tw.Write(body)
	tw.Close()
	gz.Close()
	h := sha256.Sum256(b.Bytes())
	dir := version + "/"
	m := update.Manifest{Version: version, Channel: channel, Platforms: []update.Platform{{OS: "linux", Arch: "amd64", URL: "caitlyn.tar.gz", Size: int64(b.Len()), SHA256: hex.EncodeToString(h[:])}}}
	mb, _ := json.Marshal(m)
	s.files[dir+"manifest.json"] = mb
	s.files[dir+"manifest.json.minisig"] = minisign.Sign(s.priv, mb)
	s.files[dir+"caitlyn.tar.gz"] = b.Bytes()
	if channel != "" {
		p, _ := json.Marshal(update.ChannelPointer{Version: version})
		s.files["channels/"+channel+".json"] = p
	}
}

type env struct {
	t   *testing.T
	s   *server
	exe string
}

func setup(t *testing.T) *env {
	registerOnce.Do(commands.Register)
	s := newServer(t)
	e := &env{t: t, s: s, exe: filepath.Join(t.TempDir(), "caitlyn")}
	_ = os.WriteFile(e.exe, []byte("#!caitlyn 0.12.0\n"), 0o755)
	prev := updatecmd.NewUpdater
	t.Cleanup(func() { updatecmd.NewUpdater = prev })
	updatecmd.NewUpdater = func(f *cmdutil.Factory) (*update.Updater, error) {
		return &update.Updater{BaseURL: s.srv.URL + "/cli/", PublicKey: s.pub, Exe: e.exe, GOOS: "linux", GOARCH: "amd64",
			Client: &http.Client{Transport: handlerTransport{s.handler}},
			StartCheck: func(_ context.Context, p string) (string, error) {
				b, err := os.ReadFile(p)
				return strings.TrimPrefix(strings.TrimSpace(string(b)), "#!caitlyn "), err
			}}, nil
	}
	return e
}

type result struct {
	code           int
	stdout, stderr string
}

func (e *env) run(home string, vars map[string]string, tty bool, args ...string) result {
	return e.runAs("0.12.0", home, vars, tty, args...)
}

// runAs runs the CLI as the given version.
func (e *env) runAs(version, home string, vars map[string]string, tty bool, args ...string) result {
	io, out, errOut := iostreams.Test("")
	if tty {
		io.SetTTY(true, true, true)
	}
	io.Environ = []string{"CAITLYN_CONFIG_DIR=" + filepath.Join(home, ".caitlyn"), "CAITLYN_TELEMETRY=0"}
	for k, v := range vars {
		io.Setenv(k, v)
	}
	code := root.Run(context.Background(), io, args, func(f *cmdutil.Factory) {
		f.Home, f.WorkDir, f.Version = home, home, version
	})
	return result{code, out.String(), errOut.String()}
}

// handlerTransport serves each request with h, in the calling goroutine and with no socket.
type handlerTransport struct{ h http.Handler }

func (t handlerTransport) RoundTrip(r *http.Request) (*http.Response, error) {
	rec := httptest.NewRecorder()
	t.h.ServeHTTP(rec, r.Clone(r.Context()))
	if err := r.Context().Err(); err != nil {
		return nil, err
	}
	res := rec.Result()
	res.Request = r
	return res, nil
}

func (e *env) binary() string {
	b, _ := os.ReadFile(e.exe)
	return strings.TrimPrefix(strings.TrimSpace(string(b)), "#!caitlyn ")
}

func TestUpdateCheckAndApply(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0", "stable")
	home := t.TempDir()
	r := e.run(home, nil, false, "update", "--check", "-o", "json")
	var v map[string]any
	if err := json.Unmarshal([]byte(r.stdout), &v); err != nil || v["available"] != true || v["latest"] != "0.13.0" || v["current"] != "0.12.0" {
		t.Fatalf("--check: %v %q %q", err, r.stdout, r.stderr)
	}
	if e.binary() != "0.12.0" {
		t.Fatal("--check changes nothing")
	}
	r = e.run(home, nil, false, "update")
	if r.code != 3 || !strings.Contains(r.stderr, "--yes") || e.binary() != "0.12.0" {
		t.Fatalf("without a terminal, it needs --yes: %d %s", r.code, r.stderr)
	}
	r = e.run(home, nil, false, "update", "--yes")
	if r.code != 0 || e.binary() != "0.13.0" {
		t.Fatalf("update --yes: %d %s", r.code, r.stderr)
	}
	r = e.run(home, nil, false, "update", "--rollback", "--yes")
	if r.code != 0 || e.binary() != "0.12.0" {
		t.Fatalf("--rollback: %d %s", r.code, r.stderr)
	}
}

func TestNeverDowngradesUnlessAsked(t *testing.T) {
	e := setup(t)
	e.s.publish("0.11.0", "stable")
	home := t.TempDir()
	r := e.run(home, nil, false, "update", "--yes")
	if r.code != 0 || e.binary() != "0.12.0" || !strings.Contains(r.stderr, "up to date") {
		t.Fatalf("an older channel release is never installed: %d %s", r.code, r.stderr)
	}
	r = e.run(home, nil, false, "update", "--version", "0.11.0", "--yes")
	if r.code != 0 || e.binary() != "0.11.0" {
		t.Fatalf("--version may downgrade: %d %s", r.code, r.stderr)
	}
}

func TestBetaChannelIsRemembered(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0-beta.2", "beta")
	home := t.TempDir()
	if r := e.run(home, nil, false, "update", "--channel", "beta", "--yes"); r.code != 0 || e.binary() != "0.13.0-beta.2" {
		t.Fatalf("%d %s", r.code, r.stderr)
	}
	cfg, _ := os.ReadFile(filepath.Join(home, ".caitlyn", "config"))
	if !strings.Contains(string(cfg), `update_channel = "beta"`) && !strings.Contains(string(cfg), "update_channel = 'beta'") {
		t.Fatalf("the channel is saved: %q", cfg)
	}
	if r := e.run(home, nil, false, "update", "--channel", "nightly"); r.code != 2 {
		t.Fatalf("an unknown channel is a usage error: %d", r.code)
	}
}

func TestPackageManagedDefers(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0", "stable")
	for method, want := range map[string]string{"homebrew": "brew upgrade caitlyn", "scoop": "scoop update caitlyn", "deb": "apt-get install --only-upgrade caitlyn", "rpm": "dnf upgrade caitlyn", "go": "go install github.com/caitlyn-ai/sdk/cli/cmd/caitlyn@latest", "container": "docker pull ghcr.io/caitlyn-ai/caitlyn:0.13.0"} {
		r := e.run(t.TempDir(), map[string]string{update.MethodEnv: method}, false, "update", "--yes")
		if r.code != 3 || !strings.Contains(r.stderr, want) || !strings.Contains(r.stderr, "UPDATE_BY_PACKAGE_MANAGER") {
			t.Errorf("%s: %d %s", method, r.code, r.stderr)
		}
		if e.binary() != "0.12.0" {
			t.Fatalf("%s: the binary was replaced", method)
		}
	}
	// --check says what to run
	r := e.run(t.TempDir(), map[string]string{update.MethodEnv: "homebrew"}, false, "update", "--check", "-o", "text")
	if !strings.Contains(r.stdout, "Run brew upgrade caitlyn") {
		t.Fatalf("%q", r.stdout)
	}
}

func TestBadSignatureRefusedThroughTheCommand(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0", "stable")
	e.s.files["0.13.0/manifest.json.minisig"] = []byte("untrusted comment: nope\nRWQ=\n")
	r := e.run(t.TempDir(), nil, false, "update", "--yes")
	if r.code == 0 || !strings.Contains(r.stderr, update.CodeSignature) || e.binary() != "0.12.0" {
		t.Fatalf("%d %s", r.code, r.stderr)
	}
}

// The notice tests run on synctest's clock: the end of a run waits at most noticeWait for the day's check, and here
// that wait, and the check, are on the bubble's clock rather than the machine's.
func TestNotice(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0", "stable")
	cases := []struct {
		name   string
		vars   map[string]string
		tty    bool
		args   []string
		notice bool
	}{
		{"on a terminal", nil, true, []string{"telemetry", "status"}, true},
		{"no terminal", nil, false, []string{"telemetry", "status"}, false},
		{"CI", map[string]string{"GITLAB_CI": "true"}, true, []string{"telemetry", "status"}, false},
		{"agent mode", map[string]string{"CAITLYN_AGENT": "1"}, true, []string{"telemetry", "status"}, false},
		{"--no-input", nil, true, []string{"telemetry", "status", "--no-input"}, false},
		{"CAITLYN_NO_UPDATE_NOTIFIER", map[string]string{"CAITLYN_NO_UPDATE_NOTIFIER": "1"}, true, []string{"telemetry", "status"}, false},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				before := e.s.pointers.Load()
				r := e.run(t.TempDir(), c.vars, c.tty, c.args...)
				got := strings.Contains(r.stderr, "caitlyn 0.13.0 is available (you have 0.12.0). Run ")
				if got != c.notice {
					t.Fatalf("notice %v, want %v: %q", got, c.notice, r.stderr)
				}
				if !c.notice && e.s.pointers.Load() != before {
					t.Fatal("where there's no notice, the channel isn't even read")
				}
				if strings.Contains(r.stdout, "is available") {
					t.Fatal("the notice goes on stderr")
				}
			})
		})
	}
	synctest.Test(t, func(t *testing.T) { noticeOnceAndWait(t, e) })
}

func noticeOnceAndWait(t *testing.T, e *env) {
	// At most once a day
	home := t.TempDir()
	r := e.run(home, nil, true, "telemetry", "status")
	if !strings.Contains(r.stderr, "is available") {
		t.Fatal("first run today")
	}
	before := e.s.pointers.Load()
	r = e.run(home, nil, true, "telemetry", "status")
	if strings.Contains(r.stderr, "is available") || e.s.pointers.Load() != before {
		t.Fatal("once a day: no second read and no second notice")
	}
	// update_notice = false
	home = t.TempDir()
	_ = os.MkdirAll(filepath.Join(home, ".caitlyn"), 0o700)
	_ = os.WriteFile(filepath.Join(home, ".caitlyn", "config"), []byte("update_notice = false\n"), 0o600)
	if r := e.run(home, nil, true, "telemetry", "status"); strings.Contains(r.stderr, "is available") {
		t.Fatal("update_notice = false")
	}
	// A check slower than noticeWait doesn't delay the command: the run ends at exactly noticeWait, with no notice
	hold := make(chan struct{})
	e.s.hold.Store(&hold)
	defer e.s.hold.Store(nil)
	start := time.Now() // timers: virtual (synctest)
	r = e.run(t.TempDir(), nil, true, "telemetry", "status")
	if took := time.Since(start); took != updatecmd.NoticeWait || strings.Contains(r.stderr, "is available") { // timers: virtual (synctest)
		t.Fatalf("with a check that never answers, the run took %s (want %s) and printed %q", took, updatecmd.NoticeWait, r.stderr)
	}
	close(hold) // the check left running ends before the bubble does
	synctest.Wait()
}

func TestNoticePromptMode(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0", "stable")
	synctest.Test(t, func(t *testing.T) { noticePrompt(t, e) })
}

func noticePrompt(t *testing.T, e *env) {
	home := t.TempDir()
	_ = os.MkdirAll(filepath.Join(home, ".caitlyn"), 0o700)
	_ = os.WriteFile(filepath.Join(home, ".caitlyn", "config"), []byte("update_notice = \"prompt\"\n"), 0o600)
	io, _, errOut := iostreams.Test("y\n")
	io.SetTTY(true, true, true)
	io.Environ = []string{"CAITLYN_CONFIG_DIR=" + filepath.Join(home, ".caitlyn"), "CAITLYN_TELEMETRY=0"}
	code := root.Run(context.Background(), io, []string{"telemetry", "status"}, func(f *cmdutil.Factory) {
		f.Home, f.WorkDir, f.Version = home, home, "0.12.0"
	})
	if code != 0 || !strings.Contains(errOut.String(), "Update to 0.13.0 now?") {
		t.Fatalf("update_notice = prompt asks at the end: %d %q", code, errOut.String())
	}
	if e.binary() != "0.13.0" || !strings.Contains(errOut.String(), "Updated caitlyn 0.12.0 to 0.13.0") {
		t.Fatalf("yes updates: %q", errOut.String())
	}
}

func TestVersionJSON(t *testing.T) {
	e := setup(t)
	r := e.run(t.TempDir(), map[string]string{"GITHUB_ACTIONS": "true", "GITHUB_EVENT_NAME": "pull_request"}, false, "version", "--json")
	var v struct {
		Version, SDKVersion, ModelVersion, Go, OS, Arch string
		CI                                              struct {
			Detected    bool
			Provider    string
			PullRequest bool
		}
		Agent struct{ Detected bool }
	}
	if err := json.Unmarshal([]byte(r.stdout), &v); err != nil {
		t.Fatalf("%v %q", err, r.stdout)
	}
	if v.Version != "0.12.0" || v.SDKVersion == "" || v.ModelVersion == "" || !strings.HasPrefix(v.Go, "go") || v.OS == "" || !v.CI.Detected || v.CI.Provider != "github" || !v.CI.PullRequest || v.Agent.Detected {
		t.Fatalf("%+v", v)
	}
	r = e.run(t.TempDir(), nil, true, "version")
	if !strings.HasPrefix(r.stdout, "caitlyn 0.12.0 (Go SDK ") {
		t.Fatalf("%q", r.stdout)
	}
}

// receipt writes the install script's receipt for the test's binary, naming a channel.
func (e *env) receipt(home, channel string) {
	e.t.Helper()
	dir := filepath.Join(home, ".caitlyn")
	_ = os.MkdirAll(dir, 0o700)
	b, _ := json.Marshal(update.Receipt{Method: update.MethodScript, Path: e.exe, Channel: channel})
	if err := os.WriteFile(filepath.Join(dir, "install.json"), b, 0o600); err != nil {
		e.t.Fatal(err)
	}
}

func userConfig(t *testing.T, home, body string) {
	t.Helper()
	_ = os.MkdirAll(filepath.Join(home, ".caitlyn"), 0o700)
	if err := os.WriteFile(filepath.Join(home, ".caitlyn", "config"), []byte(body), 0o600); err != nil {
		t.Fatal(err)
	}
}

// TestChannelOrder: --channel; then update_channel when set (the file, CAITLYN_UPDATE_CHANNEL or CAITLYN_CHANNEL); then
// the install receipt's channel; then beta on a beta build; else stable.
func TestChannelOrder(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0", "stable")
	e.s.publish("0.14.0-beta.1", "beta")
	cases := []struct {
		name    string
		version string
		config  string
		receipt string
		vars    map[string]string
		args    []string
		want    string
	}{
		{name: "--channel over update_channel", config: `update_channel = "stable"`, receipt: "stable", args: []string{"--channel", "beta"}, want: "beta"},
		{name: "--channel stable over a beta build's receipt", version: "0.13.0-beta.2", config: `update_channel = "beta"`, receipt: "beta", args: []string{"--channel", "stable"}, want: "stable"},
		{name: "update_channel over the receipt", config: `update_channel = "beta"`, receipt: "stable", want: "beta"},
		{name: "update_channel = stable over the receipt and a beta build", version: "0.13.0-beta.2", config: `update_channel = "stable"`, receipt: "beta", want: "stable"},
		{name: "CAITLYN_UPDATE_CHANNEL over the receipt", receipt: "stable", vars: map[string]string{"CAITLYN_UPDATE_CHANNEL": "beta"}, want: "beta"},
		{name: "CAITLYN_CHANNEL over the receipt", receipt: "stable", vars: map[string]string{"CAITLYN_CHANNEL": "beta"}, want: "beta"},
		{name: "CAITLYN_CHANNEL over the file", config: `update_channel = "stable"`, vars: map[string]string{"CAITLYN_CHANNEL": "beta"}, want: "beta"},
		{name: "the receipt", receipt: "beta", want: "beta"},
		{name: "the receipt over a beta build", version: "0.13.0-beta.2", receipt: "stable", want: "stable"},
		{name: "a beta build", version: "0.13.0-beta.2", want: "beta"},
		{name: "a beta build with a receipt naming no channel", version: "0.13.0-beta.2", receipt: "", want: "beta"},
		{name: "stable", want: "stable"},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			home := t.TempDir()
			if c.config != "" {
				userConfig(t, home, c.config+"\n")
			}
			if c.receipt != "" || strings.Contains(c.name, "receipt naming no channel") {
				e.receipt(home, c.receipt)
			}
			version := c.version
			if version == "" {
				version = "0.12.0"
			}
			r := e.runAs(version, home, c.vars, false, append([]string{"update", "--check", "-o", "json"}, c.args...)...)
			var v map[string]any
			if err := json.Unmarshal([]byte(r.stdout), &v); err != nil || v["channel"] != c.want {
				t.Fatalf("channel %v, want %s: %v %q %q", v["channel"], c.want, err, r.stdout, r.stderr)
			}
		})
	}
	// A receipt for another binary says nothing about this one
	home := t.TempDir()
	dir := filepath.Join(home, ".caitlyn")
	_ = os.MkdirAll(dir, 0o700)
	b, _ := json.Marshal(update.Receipt{Method: update.MethodScript, Path: filepath.Join(t.TempDir(), "caitlyn"), Channel: "beta"})
	_ = os.WriteFile(filepath.Join(dir, "install.json"), b, 0o600)
	r := e.run(home, nil, false, "update", "--check", "-o", "json")
	if !strings.Contains(r.stdout, `"channel": "stable"`) && !strings.Contains(r.stdout, `"channel":"stable"`) {
		t.Fatalf("another binary's receipt: %q %q", r.stdout, r.stderr)
	}
	// An unknown channel from the environment is a usage error, as from the flag
	if r := e.run(t.TempDir(), map[string]string{"CAITLYN_CHANNEL": "nightly"}, false, "update", "--check"); r.code != 2 {
		t.Fatalf("CAITLYN_CHANNEL=nightly: %d %s", r.code, r.stderr)
	}
}

// The reported case: installed by the script on the beta channel, before any stable release, caitlyn update updates
// from beta, and leaves update_channel as it was.
func TestBetaInstallUpdatesBeforeAnyStableRelease(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0-beta.5", "beta")
	_ = os.WriteFile(e.exe, []byte("#!caitlyn 0.13.0-beta.2\n"), 0o755)
	home := t.TempDir()
	e.receipt(home, "beta")
	r := e.runAs("0.13.0-beta.2", home, nil, false, "update", "--yes")
	if r.code != 0 || e.binary() != "0.13.0-beta.5" {
		t.Fatalf("%d %s", r.code, r.stderr)
	}
	if cfg, _ := os.ReadFile(filepath.Join(home, ".caitlyn", "config")); strings.Contains(string(cfg), "update_channel") {
		t.Fatalf("only --channel is saved: %q", cfg)
	}
}

// Before the first stable release, the stable channel's pointer is missing: say so, and point to beta.
func TestNoStableReleaseYet(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0-beta.5", "beta")
	for _, args := range [][]string{{"update", "--yes"}, {"update", "--check"}, {"update", "--channel", "stable", "--yes"}} {
		r := e.run(t.TempDir(), nil, false, args...)
		if r.code != exitcode.NotFound || !strings.Contains(r.stderr, "There is no stable release of the CLI yet.") ||
			!strings.Contains(r.stderr, "caitlyn update --channel beta") || !strings.Contains(r.stderr, update.CodeFetch) {
			t.Fatalf("%v: %d %s", args, r.code, r.stderr)
		}
		if e.binary() != "0.12.0" {
			t.Fatalf("%v: the binary was replaced", args)
		}
	}
	// Any other failure to read the channel is not reported as a missing release
	e.s.files["channels/stable.json"] = []byte("not json")
	r := e.run(t.TempDir(), nil, false, "update", "--yes")
	if r.code == 0 || strings.Contains(r.stderr, "no stable release") {
		t.Fatalf("a bad pointer: %d %s", r.code, r.stderr)
	}
}

// The day's check in the background reads the same channel caitlyn update would.
func TestNoticeFollowsTheChannelOrder(t *testing.T) {
	e := setup(t)
	e.s.publish("0.13.0-beta.5", "beta")
	cases := []struct {
		name, version, receipt string
		vars                   map[string]string
	}{
		{name: "the receipt", version: "0.12.0", receipt: "beta"},
		{name: "a beta build", version: "0.13.0-beta.2"},
		{name: "CAITLYN_CHANNEL", version: "0.12.0", vars: map[string]string{"CAITLYN_CHANNEL": "beta"}},
	}
	for _, c := range cases {
		t.Run(c.name, func(t *testing.T) {
			synctest.Test(t, func(t *testing.T) {
				home := t.TempDir()
				if c.receipt != "" {
					e.receipt(home, c.receipt)
				}
				r := e.runAs(c.version, home, c.vars, true, "telemetry", "status")
				if !strings.Contains(r.stderr, "caitlyn 0.13.0-beta.5 is available (you have "+c.version+")") {
					t.Fatalf("%q", r.stderr)
				}
				if st := update.LoadNotice(filepath.Join(home, ".caitlyn")); st.Channel != "beta" {
					t.Fatalf("checked %q", st.Channel)
				}
			})
		})
	}
}
