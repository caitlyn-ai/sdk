package e2e

import (
	"encoding/json"
	"strings"
	"testing"
)

// startRun starts an unattended run of the seeded agent's draft and returns its id.
func startRun(t *testing.T) string {
	t.Helper()
	r := run(t, nil, "", "agents", "draft", "unattended-runs", "create", "--agent", agentID, "--message", "Summarise the leave policy.", "--query", "id")
	id := strings.TrimSpace(r.out)
	if r.code != 0 || id == "" {
		t.Fatalf("start a run: %d %s %s", r.code, r.out, r.errOut)
	}
	return id
}

// runStatus reads the status of the run a command printed as JSON.
func runStatus(t *testing.T, out string) (id, status string) {
	t.Helper()
	var run struct{ ID, Status string }
	if err := json.Unmarshal([]byte(out), &run); err != nil {
		t.Fatalf("the run as JSON: %v\n%s", err, out)
	}
	return run.ID, run.Status
}

// `caitlyn unattended-runs wait` follows the run until it ends and prints it as it ended, whatever its status: a
// run's failure is data on the run, so it exits 0, as the SDKs' wait() returns it.
func TestUnattendedRunWait(t *testing.T) {
	for _, status := range []string{"succeeded", "failed", "cancelled"} {
		t.Run(status, func(t *testing.T) {
			reset(t)
			outcome := map[string]any{"status": status}
			if status == "failed" {
				outcome["failure"] = map[string]any{"code": "MODEL_ERROR", "detail": "The model failed.", "phase": "draft"}
			}
			faults(t, map[string]any{"unattendedRun": outcome})
			id := startRun(t)
			r := run(t, nil, "", "unattended-runs", "wait", id, "--timeout", "30s", "-o", "json")
			if r.code != 0 {
				t.Fatalf("wait: exit %d\n%s\n%s", r.code, r.out, r.errOut)
			}
			if got, st := runStatus(t, r.out); got != id || st != status {
				t.Fatalf("the ended run %s, %s; got %s, %s", id, status, got, st)
			}
		})
	}
}

// A run that had already ended before the wait began is printed at once.
func TestUnattendedRunWaitAlreadyEnded(t *testing.T) {
	reset(t)
	faults(t, map[string]any{"unattendedRun": map[string]any{"status": "succeeded", "endedAtCreate": true}})
	id := startRun(t)
	r := run(t, nil, "", "unattended-runs", "wait", id, "--timeout", "30s", "-o", "json")
	if r.code != 0 {
		t.Fatalf("wait: exit %d\n%s\n%s", r.code, r.out, r.errOut)
	}
	if _, st := runStatus(t, r.out); st != "succeeded" {
		t.Fatalf("the run, succeeded: %s", r.out)
	}
}

// Negative: a run that doesn't exist is the 404 it is, exit 6, not a hang or "not supported".
func TestUnattendedRunWaitUnknownRun(t *testing.T) {
	reset(t)
	r := run(t, nil, "", "unattended-runs", "wait", "run-nope", "--timeout", "30s", "-o", "json")
	if r.code != 6 || !strings.Contains(r.errOut, "NOT_FOUND") {
		t.Fatalf("a missing run: exit 6 with NOT_FOUND; got %d\n%s", r.code, r.errOut)
	}
}

// Starting a run with --wait waits for the run it started, and prints it ended.
func TestUnattendedRunCreateWait(t *testing.T) {
	reset(t)
	r := run(t, nil, "", "agents", "draft", "unattended-runs", "create", "--agent", agentID, "--message", "Summarise the leave policy.", "--wait", "--timeout", "30s", "-o", "json")
	if r.code != 0 {
		t.Fatalf("create --wait: exit %d\n%s\n%s", r.code, r.out, r.errOut)
	}
	lines := strings.Split(strings.TrimSpace(r.out), "\n")
	if _, st := runStatus(t, lines[len(lines)-1]); st != "succeeded" {
		t.Fatalf("the run, succeeded:\n%s", r.out)
	}
}

// `caitlyn unattended-runs watch` ends at unattended_run.ended and exits 0, for a run that ends while it is watched
// and for one that had ended before the watch began (a snapshot, then unattended_run.ended at once).
func TestUnattendedRunWatchEnds(t *testing.T) {
	for _, ended := range []bool{false, true} {
		name := "live"
		if ended {
			name = "already-ended"
		}
		t.Run(name, func(t *testing.T) {
			reset(t)
			faults(t, map[string]any{"unattendedRun": map[string]any{"status": "succeeded", "endedAtCreate": ended}})
			id := startRun(t)
			// The time limit only stops a watch that doesn't end: that exits 9, and the test fails
			r := run(t, nil, "", "unattended-runs", "watch", id, "--timeout", "30s", "-o", "jsonl")
			if r.code != 0 {
				t.Fatalf("watch: exit %d\n%s\n%s", r.code, r.out, r.errOut)
			}
			lines := strings.Split(strings.TrimSpace(r.out), "\n")
			var first, last struct{ Type string }
			json.Unmarshal([]byte(lines[0]), &first)
			json.Unmarshal([]byte(lines[len(lines)-1]), &last)
			if first.Type != "snapshot" || last.Type != "unattended_run.ended" {
				t.Fatalf("a snapshot first and unattended_run.ended last:\n%s", r.out)
			}
		})
	}
}

// The ETag `--query etag` prints goes back in --if-match, quoted or not: a shell strips the quotes from a value
// pasted as --if-match "agent-1", and a bare tag can never match, so the CLI quotes it again.
func TestIfMatchRoundTrip(t *testing.T) {
	reset(t)
	etag := strings.TrimSpace(run(t, nil, "", "agents", "get", agentID, "--query", "etag").out)
	if !strings.HasPrefix(etag, `"`) || !strings.HasSuffix(etag, `"`) {
		t.Fatalf("--query etag prints the ETag verbatim, quotes and all: %q", etag)
	}
	if r := run(t, nil, "", "agents", "update", agentID, "--description", "Quoted.", "--if-match", etag, "-o", "json"); r.code != 0 {
		t.Fatalf("--if-match as printed: exit %d\n%s", r.code, r.errOut)
	}
	etag = strings.TrimSpace(run(t, nil, "", "agents", "get", agentID, "--query", "etag").out)
	if r := run(t, nil, "", "agents", "update", agentID, "--description", "Bare.", "--if-match", strings.Trim(etag, `"`), "-o", "json"); r.code != 0 {
		t.Fatalf("--if-match without its quotes: exit %d\n%s", r.code, r.errOut)
	}
	// Negative: a stale ETag, bare or quoted, is still refused
	for _, stale := range []string{strings.Trim(etag, `"`), etag} {
		r := run(t, nil, "", "agents", "update", agentID, "--description", "Stale.", "--if-match", stale, "-o", "json")
		if r.code == 0 || !strings.Contains(r.errOut, "PRECONDITION_FAILED") {
			t.Fatalf("a stale --if-match %s is 412 PRECONDITION_FAILED; got %d\n%s", stale, r.code, r.errOut)
		}
	}
	// caitlyn api takes --if-match the same way
	etag = strings.TrimSpace(run(t, nil, "", "agents", "get", agentID, "--query", "etag").out)
	if r := run(t, nil, "", "api", "UpdateAgent", "--agent", agentID, "--if-match", strings.Trim(etag, `"`), "--description", "Via api."); r.code != 0 {
		t.Fatalf("caitlyn api --if-match without its quotes: exit %d\n%s", r.code, r.errOut)
	}
}
