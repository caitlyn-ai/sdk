package core

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"net/http"
	"net/http/httptest"
	"net/url"
	"os"
	"runtime"
	"strings"
	"sync"
	"sync/atomic"
	"testing"
	"time"
)

// The shared vectors (testdata/filter-checks.json): every SDK runs every case.
type filterVectors struct {
	Rules json.RawMessage `json:"rules"`
	// UnreadableRules are rules bodies that are not well-formed: the check is skipped and every filter sent.
	UnreadableRules []struct {
		Name    string          `json:"name"`
		Rules   json.RawMessage `json:"rules"`
		Filters [][]any         `json:"filters"`
		Sent    [][]string      `json:"sent"`
	} `json:"unreadableRules"`
	Cases []struct {
		Name    string     `json:"name"`
		Filters [][]any    `json:"filters"`
		Sent    [][]string `json:"sent"`
		Refused *struct {
			Code   string       `json:"code"`
			Detail string       `json:"detail"`
			Errors []FieldError `json:"errors"`
		} `json:"refused"`
	} `json:"cases"`
}

func loadFilterVectors(t *testing.T) filterVectors {
	t.Helper()
	b, err := os.ReadFile("../../testdata/filter-checks.json")
	if err != nil {
		t.Fatal(err)
	}
	var v filterVectors
	if err := json.Unmarshal(b, &v); err != nil {
		t.Fatal(err)
	}
	return v
}

// rulesServer serves rules at /rules (through rules(), which a test may change) and records each /search query.
type rulesServer struct {
	*httptest.Server
	mu      sync.Mutex
	rules   func(w http.ResponseWriter)
	reads   atomic.Int32
	queries []string
}

func newRulesServer(t *testing.T, rules json.RawMessage) *rulesServer {
	s := &rulesServer{}
	s.rules = func(w http.ResponseWriter) { w.Header().Set("Content-Type", "application/json"); _, _ = w.Write(rules) }
	s.Server = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/v3/things/t%201/filter-rules", "/v3/things/t 1/filter-rules":
			s.reads.Add(1)
			s.mu.Lock()
			f := s.rules
			s.mu.Unlock()
			f(w)
		default:
			s.mu.Lock()
			s.queries = append(s.queries, r.URL.RawQuery)
			s.mu.Unlock()
			w.Header().Set("Content-Type", "application/json")
			_, _ = w.Write([]byte(`{}`))
		}
	}))
	t.Cleanup(s.Close)
	return s
}

func (s *rulesServer) setRules(f func(w http.ResponseWriter)) {
	s.mu.Lock()
	s.rules = f
	s.mu.Unlock()
}

func (s *rulesServer) lastQuery() string {
	s.mu.Lock()
	defer s.mu.Unlock()
	if len(s.queries) == 0 {
		return ""
	}
	return s.queries[len(s.queries)-1]
}

func newFilterClient(t *testing.T, s *rulesServer) *Client {
	t.Helper()
	c, err := NewClient(SDKInfo{Version: "0.0.0"}, "test.caitlyn.ai", Token("t"), WithEndpoint(s.URL), WithMaxAttempts(1))
	if err != nil {
		t.Fatal(err)
	}
	return c
}

var searchOp = &Operation{Name: "SearchThings", Method: http.MethodGet, RetrySafe: true}

// search sends a search with q=x and the filters, the rules read at the thing "t 1"'s path.
func search(c *Client, filters *CustomFilters) error {
	req := NewRequest("/v3/things/" + PathLabel("t 1") + "/search")
	req.Query.Add("q", "x")
	req.Filters = filters.Clauses()
	req.FilterRulesPath = "/v3/things/" + PathLabel("t 1") + "/filter-rules"
	req.FilterRulesOperation = "GetThingFilterRules"
	resp, err := c.Do(context.Background(), searchOp, req, nil)
	if err == nil {
		resp.Body.Close()
	}
	return err
}

// sentFilters reads the filter parameters, in order, from a query.
func sentFilters(t *testing.T, query string) [][]string {
	t.Helper()
	var out [][]string
	for _, kv := range strings.Split(query, "&") {
		k, v, _ := strings.Cut(kv, "=")
		k, err1 := url.QueryUnescape(k)
		v, err2 := url.QueryUnescape(v)
		if err1 != nil || err2 != nil {
			t.Fatalf("query %q", query)
		}
		if strings.HasPrefix(k, "filter[") {
			out = append(out, []string{k, v})
		}
	}
	return out
}

func TestFilterVectors(t *testing.T) {
	v := loadFilterVectors(t)
	s := newRulesServer(t, v.Rules)
	c := newFilterClient(t, s)
	for _, tc := range v.Cases {
		t.Run(tc.Name, func(t *testing.T) {
			f := NewFilters()
			for _, cl := range tc.Filters {
				f.Filter(cl[0].(string), cl[1].(string), cl[2])
			}
			before := len(s.queries)
			err := search(c, f)
			if tc.Refused == nil {
				if err != nil {
					t.Fatalf("refused: %v", err)
				}
				q := s.lastQuery()
				if !strings.HasPrefix(q, "q=x&") {
					t.Errorf("the filters do not follow the other query parameters: %q", q)
				}
				got := sentFilters(t, q)
				if len(got) != len(tc.Sent) {
					t.Fatalf("sent %q, want %q", got, tc.Sent)
				}
				for i := range got {
					if got[i][0] != tc.Sent[i][0] || got[i][1] != tc.Sent[i][1] {
						t.Errorf("sent %q, want %q", got, tc.Sent)
					}
				}
				return
			}
			var ae *APIError
			if !errors.As(err, &ae) {
				t.Fatalf("got %v, want a refusal", err)
			}
			if len(s.queries) != before {
				t.Error("a refused call was sent")
			}
			if ae.Status != 0 || ae.Code != tc.Refused.Code || ae.Detail != tc.Refused.Detail || ae.Title != "The request is not valid" {
				t.Errorf("got %d %s %q", ae.Status, ae.Code, ae.Detail)
			}
			if len(ae.Errors) != len(tc.Refused.Errors) {
				t.Fatalf("errors %+v, want %+v", ae.Errors, tc.Refused.Errors)
			}
			for i := range ae.Errors {
				if ae.Errors[i] != tc.Refused.Errors[i] {
					t.Errorf("error %d: %+v, want %+v", i, ae.Errors[i], tc.Refused.Errors[i])
				}
			}
		})
	}
	// One read, then one more before each refusal (a refusal on cached rules reads them again first)
	refused := 0
	for _, tc := range v.Cases {
		if tc.Refused != nil {
			refused++
		}
	}
	if n := s.reads.Load(); int(n) != 1+refused {
		t.Errorf("the rules were read %d times, want %d", n, 1+refused)
	}
}

func TestFilterTrimIsJavaScriptsSet(t *testing.T) {
	for _, r := range []rune{0x09, 0x0A, 0x0B, 0x0C, 0x0D, 0x20, 0xA0, 0x1680, 0x2000, 0x200A, 0x2028, 0x2029, 0x202F, 0x205F, 0x3000, 0xFEFF} {
		if FilterTrim(string(r)+"a"+string(r)) != "a" {
			t.Errorf("U+%04X is not trimmed", r)
		}
	}
	for _, r := range []rune{0x85, 0x180E, 0x200B, 0x2060} {
		if FilterTrim(string(r)+"a") == "a" {
			t.Errorf("U+%04X is trimmed", r)
		}
	}
}

func TestFilterNumbers(t *testing.T) {
	for _, c := range []struct {
		v    any
		want string
	}{{3, "3"}, {int64(-7), "-7"}, {uint8(9), "9"}, {5.5, "5.5"}, {-0.25, "-0.25"}, {1e21, "1000000000000000000000"}, {1e-7, "0.0000001"},
		{float32(0.1), "0.1"}, {0.0, "0"}, {[]int{1, 2}, "1,2"}, {[]any{"a", 2.5}, "a,2.5"}, {json.Number("12"), "12"}} {
		if got, _, p := filterText(c.v); got != c.want || p != "" {
			t.Errorf("%#v: %q %q, want %q", c.v, got, p, c.want)
		}
	}
}

func TestFilterValuesThatCannotBeSentAreRefusedBeforeTheRulesAreRead(t *testing.T) {
	s := newRulesServer(t, loadFilterVectors(t).Rules)
	c := newFilterClient(t, s)
	for _, v := range []any{nanValue(), []any{"a", map[string]any{}}, struct{}{}} {
		var ae *APIError
		if err := search(c, NewFilters().Eq("metadata.title", v)); !errors.As(err, &ae) || ae.Code != "INVALID_FILTER_VALUE" {
			t.Errorf("%#v: %v", v, err)
		}
	}
	if s.reads.Load() != 0 {
		t.Error("the rules were read")
	}
}

func nanValue() float64 { z := 0.0; return z / z }

// A typed list of booleans is sent comma-joined, as the other SDKs send one; a nil value leaves its clause out.
func TestFilterBooleanListsAndNilValues(t *testing.T) {
	s := newRulesServer(t, loadFilterVectors(t).Rules)
	c := newFilterClient(t, s)
	if err := search(c, NewFilters().Eq("metadata.title", []bool{true, false}).Eq("metadata.pageType", nil)); err != nil {
		t.Fatal(err)
	}
	if got := sentFilters(t, s.lastQuery()); len(got) != 1 || got[0][0] != "filter[metadata.title][eq]" || got[0][1] != "true,false" {
		t.Errorf("sent %q", got)
	}
	// Only nil values: nothing to check, so no rules are read.
	s2 := newRulesServer(t, loadFilterVectors(t).Rules)
	if err := search(newFilterClient(t, s2), NewFilters().Eq("metadata.pageType", nil)); err != nil {
		t.Fatal(err)
	}
	if s2.reads.Load() != 0 || s2.lastQuery() != "q=x" {
		t.Errorf("%d reads, query %q", s2.reads.Load(), s2.lastQuery())
	}
}

// A pattern Go's regexp can't compile doesn't refuse: the value is sent, and the server decides.
func TestFilterAPatternThatCannotCompileDoesNotRefuse(t *testing.T) {
	s := newRulesServer(t, json.RawMessage(`{"fields":[{"key":"metadata.a","custom":true,"type":"text","operators":[{"operator":"eq","pattern":"^[z-a]$"}]}]}`))
	c := newFilterClient(t, s)
	if err := search(c, NewFilters().Eq("metadata.a", "q")); err != nil {
		t.Fatalf("refused: %v", err)
	}
	if got := sentFilters(t, s.lastQuery()); len(got) != 1 || got[0][1] != "q" {
		t.Errorf("sent %q", got)
	}
}

// Rules that are not well-formed (an allowed value that is not a string) can't be read: the whole check is skipped.
func TestFilterUnreadableRulesVectors(t *testing.T) {
	v := loadFilterVectors(t)
	if len(v.UnreadableRules) == 0 {
		t.Fatal("no unreadableRules vectors")
	}
	for _, tc := range v.UnreadableRules {
		t.Run(tc.Name, func(t *testing.T) {
			s := newRulesServer(t, tc.Rules)
			c := newFilterClient(t, s)
			f := NewFilters()
			for _, cl := range tc.Filters {
				f.Filter(cl[0].(string), cl[1].(string), cl[2])
			}
			if err := search(c, f); err != nil {
				t.Fatalf("refused: %v", err)
			}
			got := sentFilters(t, s.lastQuery())
			if len(got) != len(tc.Sent) {
				t.Fatalf("sent %q, want %q", got, tc.Sent)
			}
			for i := range got {
				if got[i][0] != tc.Sent[i][0] || got[i][1] != tc.Sent[i][1] {
					t.Errorf("sent %q, want %q", got, tc.Sent)
				}
			}
			if s.reads.Load() != 1 {
				t.Errorf("%d reads", s.reads.Load())
			}
		})
	}
}

func TestFilterBuilderKeepsOrderAndReplacesInPlace(t *testing.T) {
	f := NewFilters().Eq("a", "1").Lte("b", "2").Eq("a", "3").Exists("c", true).In("d", []string{"x", "y"}).StartsWith("e", "p")
	got := f.Clauses()
	want := []FilterClause{{"a", "eq", "3"}, {"b", "lte", "2"}, {"c", "exists", true}, {"d", "in", []string{"x", "y"}}, {"e", "startsWith", "p"}}
	if len(got) != len(want) {
		t.Fatalf("%v", got)
	}
	for i := range want {
		if got[i].Field != want[i].Field || got[i].Operator != want[i].Operator {
			t.Errorf("%d: %v, want %v", i, got[i], want[i])
		}
	}
	var none *CustomFilters
	if none.Clauses() != nil {
		t.Error("a nil CustomFilters has clauses")
	}
}

func TestFilterRulesAreReadOnceByConcurrentCalls(t *testing.T) {
	v := loadFilterVectors(t)
	s := newRulesServer(t, v.Rules)
	release := make(chan struct{})
	s.setRules(func(w http.ResponseWriter) { <-release; _, _ = w.Write(v.Rules) })
	c := newFilterClient(t, s)
	errs := make(chan error, 2)
	go func() { errs <- search(c, NewFilters().Eq("metadata.pageType", "guide")) }()
	// The second call starts once the first has started the read, and joins it.
	for s.reads.Load() == 0 {
		runtime.Gosched()
	}
	go func() { errs <- search(c, NewFilters().Eq("metadata.pageType", "reference")) }()
	for {
		c.filterRules.mu.Lock()
		read := c.filterRules.inFlight["/v3/things/t%201/filter-rules"]
		joined := read != nil && read.waiters == 1
		c.filterRules.mu.Unlock()
		if joined {
			break
		}
		runtime.Gosched()
	}
	close(release)
	for range 2 {
		if err := <-errs; err != nil {
			t.Fatal(err)
		}
	}
	if n := s.reads.Load(); n != 1 {
		t.Errorf("%d reads, want one shared read", n)
	}
}

func TestFilterRulesAreKeptForFiveMinutes(t *testing.T) {
	now := time.Date(2026, 12, 21, 9, 0, 0, 0, time.UTC)
	FilterRulesClock = func() time.Time { return now }
	t.Cleanup(func() { FilterRulesClock = time.Now })
	s := newRulesServer(t, loadFilterVectors(t).Rules)
	c := newFilterClient(t, s)
	call := func() {
		if err := search(c, NewFilters().Eq("metadata.pageType", "guide")); err != nil {
			t.Fatal(err)
		}
	}
	call()
	now = now.Add(FilterRulesTTL - time.Second)
	call()
	if n := s.reads.Load(); n != 1 {
		t.Fatalf("%d reads within five minutes", n)
	}
	now = now.Add(time.Second)
	call()
	if n := s.reads.Load(); n != 2 {
		t.Errorf("%d reads after five minutes, want 2", n)
	}
}

// Keeping a read drops the entries of other paths that have expired, and leaves alone those still fresh and a read
// still in flight.
func TestFilterKeepingRulesDropsExpiredEntries(t *testing.T) {
	now := time.Date(2026, 12, 21, 9, 0, 0, 0, time.UTC)
	FilterRulesClock = func() time.Time { return now }
	t.Cleanup(func() { FilterRulesClock = time.Now })
	s := newRulesServer(t, loadFilterVectors(t).Rules)
	c := newFilterClient(t, s)
	flying := &filterRulesRead{done: make(chan struct{})}
	c.filterRules.mu.Lock()
	c.filterRules.entries = map[string]filterRulesEntry{
		"/old":   {rules: &filterRules{}, at: now.Add(-FilterRulesTTL)},
		"/fresh": {rules: &filterRules{}, at: now.Add(-FilterRulesTTL + time.Second)},
	}
	c.filterRules.inFlight = map[string]*filterRulesRead{"/flying": flying}
	c.filterRules.mu.Unlock()
	if err := search(c, NewFilters().Eq("metadata.pageType", "guide")); err != nil {
		t.Fatal(err)
	}
	c.filterRules.mu.Lock()
	defer c.filterRules.mu.Unlock()
	if _, ok := c.filterRules.entries["/old"]; ok {
		t.Error("an expired entry was kept")
	}
	if _, ok := c.filterRules.entries["/fresh"]; !ok {
		t.Error("an entry still fresh was dropped")
	}
	if c.filterRules.inFlight["/flying"] != flying {
		t.Error("a read in flight was dropped")
	}
	if len(c.filterRules.entries) != 2 {
		t.Errorf("entries %v", c.filterRules.entries)
	}
}

func TestFilterARefusalOnCachedRulesReadsThemAgain(t *testing.T) {
	s := newRulesServer(t, json.RawMessage(`{"fields":[{"key":"metadata.a","custom":true,"type":"text","operators":[{"operator":"eq"}]}]}`))
	c := newFilterClient(t, s)
	if err := search(c, NewFilters().Eq("metadata.a", "x")); err != nil {
		t.Fatal(err)
	}
	// A field added since the rules were read is not refused: the call reads them again, past the cache.
	s.setRules(func(w http.ResponseWriter) {
		_, _ = w.Write([]byte(`{"fields":[{"key":"metadata.a","custom":true,"type":"text","operators":[{"operator":"eq"}]},` +
			`{"key":"metadata.b","custom":true,"type":"text","operators":[{"operator":"eq"}]}]}`))
	})
	if err := search(c, NewFilters().Eq("metadata.b", "y")); err != nil {
		t.Fatalf("refused a field the server now has: %v", err)
	}
	if n := s.reads.Load(); n != 2 {
		t.Fatalf("%d reads, want 2", n)
	}
	// The new rules replaced the entry.
	if err := search(c, NewFilters().Eq("metadata.b", "z")); err != nil {
		t.Fatal(err)
	}
	if n := s.reads.Load(); n != 2 {
		t.Errorf("%d reads, want the replaced entry used", n)
	}
	// Still refused after the second read: refused, as the operation's 400 class with status 0.
	var got *APIError
	op := *searchOp
	op.Errors = func(status int, e *APIError) error { got = e; return errors.New("the 400 class") }
	req := NewRequest("/v3/things/t%201/search")
	req.Filters = NewFilters().Eq("metadata.nope", "x").Clauses()
	req.FilterRulesPath, req.FilterRulesOperation = "/v3/things/t%201/filter-rules", "GetThingFilterRules"
	if _, err := c.Do(context.Background(), &op, req, nil); err == nil || err.Error() != "the 400 class" || got == nil || got.Status != 0 || got.Code != "UNKNOWN_FILTER" {
		t.Errorf("got %v, %+v", err, got)
	}
	if n := s.reads.Load(); n != 3 {
		t.Errorf("%d reads, want one more before refusing", n)
	}
}

// A first read that ends after a fresh read has replaced the entry leaves the newer rules in place.
func TestFilterALateFirstReadDoesNotOverwriteAFreshRead(t *testing.T) {
	now := time.Date(2026, 12, 21, 9, 0, 0, 0, time.UTC)
	FilterRulesClock = func() time.Time { return now }
	t.Cleanup(func() { FilterRulesClock = time.Now })
	older := []byte(`{"fields":[{"key":"metadata.a","custom":true,"type":"text","operators":[{"operator":"eq"}]}]}`)
	newer := []byte(`{"fields":[{"key":"metadata.a","custom":true,"type":"text","operators":[{"operator":"eq"}]},` +
		`{"key":"metadata.b","custom":true,"type":"text","operators":[{"operator":"eq"}]}]}`)
	s := newRulesServer(t, older)
	c := newFilterClient(t, s)
	if err := search(c, NewFilters().Eq("metadata.a", "x")); err != nil {
		t.Fatal(err)
	}
	// The entry expires; the next read is held, and answers with the older rules once released.
	now = now.Add(FilterRulesTTL)
	release := make(chan struct{})
	var n atomic.Int32
	s.setRules(func(w http.ResponseWriter) {
		if n.Add(1) == 1 {
			<-release
			_, _ = w.Write(older)
			return
		}
		_, _ = w.Write(newer)
	})
	const path = "/v3/things/t%201/filter-rules"
	done := make(chan error, 1)
	go func() { done <- search(c, NewFilters().Eq("metadata.a", "x")) }()
	for {
		c.filterRules.mu.Lock()
		started := c.filterRules.inFlight[path] != nil
		c.filterRules.mu.Unlock()
		if started && n.Load() == 1 {
			break
		}
		runtime.Gosched()
	}
	// A fresh read (a refusal on cached rules makes one) completes first, with the newer rules.
	if rules, _ := c.readFilterRules(context.Background(), "GetThingFilterRules", path, true); rules == nil || len(rules.Fields) != 2 {
		t.Fatalf("fresh read: %+v", rules)
	}
	close(release)
	if err := <-done; err != nil {
		t.Fatal(err)
	}
	c.filterRules.mu.Lock()
	kept := c.filterRules.entries[path].rules
	c.filterRules.mu.Unlock()
	if len(kept.Fields) != 2 {
		t.Errorf("the late first read replaced the newer rules: %d fields kept", len(kept.Fields))
	}
}

// panicOnRules panics on the first rules read, then sends everything through http.DefaultTransport.
type panicOnRules struct{ panicked atomic.Bool }

func (p *panicOnRules) Do(r *http.Request) (*http.Response, error) {
	if strings.HasSuffix(r.URL.Path, "/filter-rules") && p.panicked.CompareAndSwap(false, true) {
		panic("the transport failed")
	}
	return http.DefaultTransport.RoundTrip(r)
}

// A panic during the first rules read still ends it: the in-flight entry goes, and the next call reads the rules
// again instead of waiting on a read that never finishes.
func TestFilterAPanicInTheRulesReadEndsTheRead(t *testing.T) {
	s := newRulesServer(t, loadFilterVectors(t).Rules)
	c, err := NewClient(SDKInfo{Version: "0.0.0"}, "test.caitlyn.ai", Token("t"), WithEndpoint(s.URL), WithMaxAttempts(1), WithHTTPClient(&panicOnRules{}))
	if err != nil {
		t.Fatal(err)
	}
	func() {
		defer func() {
			if recover() == nil {
				t.Error("the read did not panic")
			}
		}()
		_ = search(c, NewFilters().Eq("metadata.pageType", "guide"))
	}()
	c.filterRules.mu.Lock()
	left := len(c.filterRules.inFlight)
	c.filterRules.mu.Unlock()
	if left != 0 {
		t.Fatalf("%d reads are still in flight after the panic", left)
	}
	if err := search(c, NewFilters().Eq("metadata.pageType", "guide")); err != nil {
		t.Fatal(err)
	}
	if n := s.reads.Load(); n != 1 {
		t.Errorf("%d reads reached the server, want the second call's", n)
	}
}

// Named kinds count by their kind, a pointer by what it points to (a nil one leaves its clause out), a []byte is its
// text, and a json.Number that is a whole number is sent exactly.
func TestFilterValueKinds(t *testing.T) {
	type flag bool
	type ratio float64
	type small float32
	type raw []byte
	word := "red"
	for _, c := range []struct {
		v    any
		want string
	}{{flag(true), "true"}, {ratio(2.5), "2.5"}, {small(0.1), "0.1"}, {&word, "red"}, {[]byte("hi"), "hi"}, {raw("hi"), "hi"},
		{json.Number("9007199254740993"), "9007199254740993"}, {json.Number("1.5"), "1.5"}, {[]flag{true, false}, "true,false"}} {
		if got, _, p := filterText(c.v); got != c.want || p != "" {
			t.Errorf("%#v: %q %q, want %q", c.v, got, p, c.want)
		}
	}
	var none *string
	pairs, refusal := serialiseFilters([]FilterClause{{"metadata.a", "eq", none}, {"metadata.b", "eq", "x"}})
	if refusal != nil || len(pairs) != 1 || pairs[0].name != "filter[metadata.b][eq]" {
		t.Errorf("a nil pointer: %+v %v", pairs, refusal)
	}
	var noList []string
	pairs, refusal = serialiseFilters([]FilterClause{{"metadata.a", "in", noList}, {"metadata.b", "eq", "x"}})
	if refusal != nil || len(pairs) != 1 || pairs[0].name != "filter[metadata.b][eq]" {
		t.Errorf("a nil slice: %+v %v", pairs, refusal)
	}
	if got, _, _ := filterText(time.Second); got != "1s" {
		t.Errorf("a time.Duration is its String: %q", got)
	}
}

// id is a 16-byte identifier with a text form of its own, as a uuid.UUID has.
type id [16]byte

func (v id) MarshalText() ([]byte, error) { return []byte(fmt.Sprintf("%x-%x", v[:4], v[4:])), nil }

// level is a whole number with a name of its own.
type level int

func (v level) String() string { return [...]string{"low", "high"}[v] }

// A value with a text form of its own is sent as that text, not by its kind: a TextMarshaler first (a [16]byte UUID
// is not raw bytes), then a Stringer. A byte array without one is a list of numbers; only a []byte slice is text. A
// nil item is left out of a list, a list inside a list is flattened, and a float32 negative zero is 0.
func TestFilterValuesWithTheirOwnTextForm(t *testing.T) {
	when := time.Date(2026, 12, 22, 9, 30, 0, 0, time.UTC)
	uid := id{0xde, 0xad, 0xbe, 0xef, 1, 2}
	for _, c := range []struct {
		v    any
		want string
	}{{uid, "deadbeef-010200000000000000000000"}, {&uid, "deadbeef-010200000000000000000000"}, {when, "2026-12-22T09:30:00Z"},
		{level(1), "high"}, {[]any{uid, "x"}, "deadbeef-010200000000000000000000,x"}, {[2]byte{1, 2}, "1,2"},
		{[]any{"a", nil, "b"}, "a,b"}, {[]*string{nil}, ""}, {[]any{[]any{"a", []string{"b"}}, "c"}, "a,b,c"}, {[][]int{{1}, {2, 3}}, "1,2,3"},
		{float32(math.Copysign(0, -1)), "0"}} {
		if got, _, p := filterText(c.v); got != c.want || p != "" {
			t.Errorf("%#v: %q %q, want %q", c.v, got, p, c.want)
		}
	}
	if _, isNumber, _ := filterText([]any{"a", []any{nil, 2}}); !isNumber {
		t.Error("a number inside a list inside a list is not counted as a number")
	}
}

func TestFilterRulesThatCannotBeReadSkipTheCheck(t *testing.T) {
	for name, rules := range map[string]func(w http.ResponseWriter){
		"403":       func(w http.ResponseWriter) { w.WriteHeader(http.StatusForbidden) },
		"404":       func(w http.ResponseWriter) { w.WriteHeader(http.StatusNotFound) },
		"not rules": func(w http.ResponseWriter) { _, _ = w.Write([]byte(`{"items":[]}`)) },
		"not JSON":  func(w http.ResponseWriter) { _, _ = w.Write([]byte(`<html>`)) },
	} {
		t.Run(name, func(t *testing.T) {
			s := newRulesServer(t, nil)
			s.setRules(rules)
			c := newFilterClient(t, s)
			for i := range 2 {
				if err := search(c, NewFilters().Eq("metadata.nope", "x")); err != nil {
					t.Fatalf("call %d: %v", i, err)
				}
			}
			if got := sentFilters(t, s.lastQuery()); len(got) != 1 || got[0][0] != "filter[metadata.nope][eq]" {
				t.Errorf("sent %q", got)
			}
			if n := s.reads.Load(); n != 2 {
				t.Errorf("%d reads: a failed read is kept", n)
			}
		})
	}
}

func TestFilterRequestWithoutFiltersReadsNoRules(t *testing.T) {
	s := newRulesServer(t, loadFilterVectors(t).Rules)
	c := newFilterClient(t, s)
	if err := search(c, nil); err != nil {
		t.Fatal(err)
	}
	if s.reads.Load() != 0 || s.lastQuery() != "q=x" {
		t.Errorf("%d reads, query %q", s.reads.Load(), s.lastQuery())
	}
}
