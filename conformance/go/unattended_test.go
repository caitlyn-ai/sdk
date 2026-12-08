package conformance

// The unattended-run protocol cases (PROTOCOL.md 16): a run's wait() returns the run for every final status and
// raises none of them, its watch resumes with Last-Event-ID, and its create is idempotent.

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/url"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/caitlyn-ai/sdk/go"
)

const (
	runAgent  = "GHT7YRWXPL"
	runAnswer = "Staff receive 20 days of annual leave."
)

// startRun starts a run of the agent's draft, as an integrator would.
func startRun(t *testing.T, c *caitlyn.Client, opts ...caitlyn.CallOption) *caitlyn.CreatedUnattendedRun {
	t.Helper()
	run, err := c.Agent(runAgent).Draft().UnattendedRuns.Create(context.Background(),
		&caitlyn.CreateUnattendedRunInput{Message: "Review the attached contract.", Title: caitlyn.Ptr("Contract review")}, opts...)
	if err != nil {
		t.Fatal(err)
	}
	return run
}

// runWatches is the requests that opened a run's watch, in order.
func runWatches(t *testing.T, m mock, id string) []logged {
	return m.matching(t, func(r logged) bool { return r.Method == "GET" && r.Path == "/v3/unattended-runs/"+id+"/stream" })
}

func waitRun(t *testing.T, run *caitlyn.UnattendedRunScope) *caitlyn.UnattendedRun {
	t.Helper()
	done, err := run.Wait(within(t), caitlyn.WithTimeout(10*time.Second))
	if err != nil {
		t.Fatalf("wait raised %v", err)
	}
	return done
}

var unattendedCases = map[string]func(t *testing.T, m mock){
	"unattended.wait-succeeded": func(t *testing.T, m mock) {
		run := startRun(t, client(t, m))
		if run.Created.Status != caitlyn.UnattendedRunStatusPending {
			t.Fatalf("created %s", run.Created.Status)
		}
		done := waitRun(t, run.UnattendedRunScope)
		if done.Status != caitlyn.UnattendedRunStatusSucceeded || done.ID != run.Created.ID || done.Result == nil || done.Result.Text != runAnswer {
			t.Fatalf("got %+v", done)
		}
		if n := len(runWatches(t, m, run.Created.ID)); n != 1 {
			t.Fatalf("%d watches", n)
		}
	},

	"unattended.wait-ended-before-watch": func(t *testing.T, m mock) {
		m.faults(t, map[string]any{"unattendedRun": map[string]any{"status": "succeeded", "endedAtCreate": true}})
		c := client(t, m)
		id := startRun(t, c).Created.ID
		before := len(m.api(t))
		done := waitRun(t, c.UnattendedRun(id))
		if done.Status != caitlyn.UnattendedRunStatusSucceeded || done.Result == nil || done.Result.Text != runAnswer {
			t.Fatalf("got %+v", done)
		}
		// Without waiting: one watch and no reconnect; besides it, only reads of the run itself
		watches := 0
		for _, r := range m.api(t)[before:] {
			switch {
			case r.Method == "GET" && r.Path == "/v3/unattended-runs/"+id+"/stream":
				watches++
			case r.Method == "GET" && r.Path == "/v3/unattended-runs/"+id:
			default:
				t.Fatalf("after the create: %s %s", r.Method, r.Path)
			}
		}
		if watches != 1 {
			t.Fatalf("%d watches", watches)
		}
	},

	"unattended.wait-reconnect": func(t *testing.T, m mock) {
		m.faults(t, map[string]any{"dropAfterEvents": 6})
		run := startRun(t, client(t, m))
		stream, err := run.Watch(context.Background(), nil)
		if err != nil {
			t.Fatal(err)
		}
		defer stream.Close()
		var text strings.Builder
		for d, err := range caitlyn.Text(stream) {
			if err != nil {
				t.Fatal(err)
			}
			text.WriteString(d)
		}
		if text.String() != runAnswer {
			t.Fatalf("text %q", text.String())
		}
		watches := runWatches(t, m, run.Created.ID)
		if len(watches) != 2 || watches[0].Headers["last-event-id"] != "" || watches[1].Headers["last-event-id"] != run.Created.ID+":6" {
			t.Fatalf("watches %+v", watches)
		}
		if waitRun(t, run.UnattendedRunScope).Status != caitlyn.UnattendedRunStatusSucceeded {
			t.Fatal("not succeeded")
		}
	},

	"unattended.create-idempotent": func(t *testing.T, m mock) {
		m.faults(t, map[string]any{"status": map[string]any{"CreateUnattendedRun": []any{map[string]any{"status": 503, "retryAfter": 0}}}})
		c := client(t, m)
		startRun(t, c)
		posts := m.matching(t, func(r logged) bool { return r.Method == "POST" && strings.HasSuffix(r.Path, "/unattended-runs") })
		if len(posts) != 2 || posts[0].Headers["idempotency-key"] == "" || posts[1].Headers["idempotency-key"] != posts[0].Headers["idempotency-key"] {
			t.Fatalf("posts %+v", posts)
		}
		first := startRun(t, c, caitlyn.WithIdempotencyKey("contract-42"))
		again := startRun(t, c, caitlyn.WithIdempotencyKey("contract-42"))
		if again.Created.ID != first.Created.ID {
			t.Fatalf("two runs: %s, %s", first.Created.ID, again.Created.ID)
		}
	},

	"unattended.create-reused-key": func(t *testing.T, m mock) {
		c := client(t, m)
		startRun(t, c, caitlyn.WithIdempotencyKey("contract-43"))
		_, err := c.Agent(runAgent).Draft().UnattendedRuns.Create(context.Background(), &caitlyn.CreateUnattendedRunInput{Message: "Another message."},
			caitlyn.WithIdempotencyKey("contract-43"))
		var e *caitlyn.UnprocessableContentError
		if !errors.As(err, &e) || e.Status != 422 || e.Code != "IDEMPOTENCY_KEY_REUSED" {
			t.Fatalf("got %T %v", err, err)
		}
	},

	"unattended.start-errors": func(t *testing.T, m mock) {
		m.faults(t, map[string]any{"unattendedStartErrors": []any{
			map[string]any{"status": 403, "code": "RUN_AS_REQUIRED"},
			map[string]any{"status": 422, "code": "NO_UNATTENDED_PHASE"},
		}})
		c := client(t, m)
		create := func() error {
			_, err := c.Agent(runAgent).Draft().UnattendedRuns.Create(context.Background(), &caitlyn.CreateUnattendedRunInput{Message: "Review it."})
			return err
		}
		var denied *caitlyn.PermissionDeniedError
		if err := create(); !errors.As(err, &denied) || denied.Code != "RUN_AS_REQUIRED" {
			t.Fatalf("got %T %v", err, err)
		}
		var unprocessable *caitlyn.UnprocessableContentError
		if err := create(); !errors.As(err, &unprocessable) || unprocessable.Code != "NO_UNATTENDED_PHASE" {
			t.Fatalf("got %T %v", err, err)
		}
	},

	"unattended.cancel": func(t *testing.T, m mock) {
		m.faults(t, map[string]any{"holdAfterEvents": 2})
		run := startRun(t, client(t, m))
		waiting := make(chan *caitlyn.UnattendedRun, 1)
		go func() {
			done, _ := run.Wait(context.Background(), caitlyn.WithTimeout(20*time.Second))
			waiting <- done
		}()
		m.awaitLogged(t, "server-holding-stream") // the run has started, and its watch is open
		started, err := run.Cancel(context.Background())
		if err != nil {
			t.Fatal(err)
		}
		if started.Result.ID != run.Created.ID {
			t.Fatalf("cancelled %s", started.Result.ID)
		}
		out, err := started.Wait(within(t), caitlyn.WithTimeout(10*time.Second))
		if err != nil || out.Status != caitlyn.UnattendedRunStatusCancelled {
			t.Fatalf("got %+v, %v", out, err)
		}
		if done := <-waiting; done == nil || done.Status != caitlyn.UnattendedRunStatusCancelled {
			t.Fatalf("the open wait got %+v", done)
		}
	},

	"unattended.replay-default-version": func(t *testing.T, m mock) {
		run := startRun(t, client(t, m))
		waitRun(t, run.UnattendedRunScope)
		again, err := run.Replay(context.Background(), nil)
		if err != nil {
			t.Fatal(err)
		}
		if again.Created.ID == run.Created.ID || again.Created.ReplayedFrom == nil || *again.Created.ReplayedFrom != run.Created.ID || again.Created.Agent.Version != "draft" {
			t.Fatalf("replayed %+v", again.Created)
		}
		if waitRun(t, again.UnattendedRunScope).Status != caitlyn.UnattendedRunStatusSucceeded {
			t.Fatal("the new run's scope")
		}
		named, err := run.Replay(context.Background(), &caitlyn.ReplayUnattendedRunInput{Version: caitlyn.Ptr("v12")})
		if err != nil {
			t.Fatal(err)
		}
		var bodies []string
		for _, r := range m.matching(t, func(r logged) bool {
			return r.Method == "POST" && r.Path == "/v3/unattended-runs/"+run.Created.ID+"/replay"
		}) {
			var b map[string]any
			json.Unmarshal([]byte(r.Body), &b)
			bodies = append(bodies, fmt.Sprint(b))
		}
		if fmt.Sprint(bodies) != "[map[] map[version:v12]]" || named.Created.Agent.Version != "v12" {
			t.Fatalf("bodies %v, version %s", bodies, named.Created.Agent.Version)
		}
	},

	"unattended.watch-reset": func(t *testing.T, m mock) {
		m.faults(t, map[string]any{"dropAfterEvents": 6, "resetOnResume": true})
		c := client(t, m)
		run := startRun(t, c)
		stream, err := run.Watch(context.Background(), nil)
		if err != nil {
			t.Fatal(err)
		}
		var types []string
		for ev, err := range stream.Events() {
			if err != nil {
				t.Fatal(err)
			}
			types = append(types, ev.EventType())
		}
		stream.Close()
		if !slices.Contains(types, "stream.reset") || types[len(types)-1] != "unattended_run.ended" {
			t.Fatalf("events %v", types)
		}
		m.faults(t, map[string]any{"dropAfterEvents": 3, "resetOnResume": true})
		other := startRun(t, c)
		if waitRun(t, other.UnattendedRunScope).Status != caitlyn.UnattendedRunStatusSucceeded {
			t.Fatal("not succeeded")
		}
		if n := len(m.matching(t, func(r logged) bool { return r.Event == "server-reset-stream" })); n != 2 {
			t.Fatalf("%d resets", n)
		}
	},

	"unattended.watch-text": func(t *testing.T, m mock) {
		run := startRun(t, client(t, m))
		stream, err := run.Watch(context.Background(), nil)
		if err != nil {
			t.Fatal(err)
		}
		var text strings.Builder
		for d, err := range caitlyn.Text(stream) {
			if err != nil {
				t.Fatal(err)
			}
			text.WriteString(d)
		}
		stream.Close()
		if text.String() != runAnswer {
			t.Fatalf("text %q", text.String())
		}
		again, err := run.Watch(context.Background(), nil)
		if err != nil {
			t.Fatal(err)
		}
		ended, err := again.FinalMessage()
		if err != nil || ended.Status != caitlyn.UnattendedRunStatusSucceeded || ended.Result == nil || ended.Result.Text != runAnswer {
			t.Fatalf("got %+v, %v", ended, err)
		}
	},

	"unattended.list-filters": func(t *testing.T, m mock) {
		c := client(t, m)
		for range 3 {
			startRun(t, c)
		}
		since := time.Date(2026, 1, 1, 0, 0, 0, 0, time.UTC)
		until := time.Date(2099, 1, 1, 0, 0, 0, 0, time.UTC)
		status := caitlyn.UnattendedRunStatusPending
		var none []caitlyn.UnattendedRun
		for r, err := range c.UnattendedRuns.List(context.Background(), &caitlyn.ListUnattendedRunsInput{AgentID: caitlyn.Ptr(runAgent), Status: &status,
			TriggerID: caitlyn.Ptr("trigger-1"), EarliestStartedAt: &since, LatestStartedAt: &until, Limit: caitlyn.Ptr[int32](1)}) {
			if err != nil {
				t.Fatal(err)
			}
			none = append(none, r)
		}
		if len(none) != 0 {
			t.Fatalf("%d runs from a trigger", len(none))
		}
		lists := m.matching(t, func(r logged) bool { return r.Method == "GET" && r.Path == "/v3/unattended-runs" })
		q, _ := url.ParseQuery(strings.TrimPrefix(lists[0].Query, "?"))
		if q.Get("agentId") != runAgent || q.Get("status") != "pending" || q.Get("triggerId") != "trigger-1" || q.Get("limit") != "1" {
			t.Fatalf("query %v", q)
		}
		for name, want := range map[string]time.Time{"earliestStartedAt": since, "latestStartedAt": until} {
			if got, err := time.Parse(time.RFC3339Nano, q.Get(name)); err != nil || !got.Equal(want) {
				t.Fatalf("%s %q", name, q.Get(name))
			}
		}
		n := 0
		for r, err := range c.UnattendedRuns.List(context.Background(), &caitlyn.ListUnattendedRunsInput{AgentID: caitlyn.Ptr(runAgent), Limit: caitlyn.Ptr[int32](1)}) {
			if err != nil {
				t.Fatal(err)
			}
			if r.Agent.ID != runAgent || r.Status != caitlyn.UnattendedRunStatusPending {
				t.Fatalf("run %+v", r)
			}
			n++
		}
		if n != 3 {
			t.Fatalf("%d runs, want 3", n)
		}
	},
}

func init() {
	// A run's wait() returns the run for each final status, and raises none of them.
	for status, failure := range map[string]map[string]any{
		"failed":      {"code": "needs_person", "detail": "The workflow reached the phase sign_off, which needs a person.", "phase": "sign_off"},
		"cancelled":   nil,
		"interrupted": nil,
		"untracked":   nil,
	} {
		unattendedCases["unattended.wait-"+status] = func(t *testing.T, m mock) {
			outcome := map[string]any{"status": status}
			if failure != nil {
				outcome["failure"] = failure
			}
			m.faults(t, map[string]any{"unattendedRun": outcome})
			run := startRun(t, client(t, m))
			done := waitRun(t, run.UnattendedRunScope)
			if string(done.Status) != status || done.Result != nil {
				t.Fatalf("got %+v", done)
			}
			if failure != nil && (done.Failure == nil || done.Failure.Code != "needs_person" || done.Failure.Phase == nil || *done.Failure.Phase != "sign_off") {
				t.Fatalf("failure %+v", done.Failure)
			}
		}
	}
	for id, run := range unattendedCases {
		protocol[id] = run
	}
}
