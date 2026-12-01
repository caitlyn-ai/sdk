package conformance

import (
	"bufio"
	"bytes"
	"encoding/json"
	"fmt"
	"math/rand/v2"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
)

// mock drives conformance/mock-server/server.mjs, started once for the test binary.
type mock struct{ base string }

var (
	server mock
	// root is the repository root.
	root string
)

func TestMain(m *testing.M) {
	root, _ = filepath.Abs("../..")
	// 4900 to 5049: the suites run at once in model:main, and each harness keeps to its own range of ports
	// (scripts/model-main-suites.sh)
	port := 4900 + rand.IntN(150)
	cmd := exec.Command("node", filepath.Join(root, "conformance", "mock-server", "server.mjs"))
	cmd.Env = append(os.Environ(), fmt.Sprintf("PORT=%d", port))
	out, err := cmd.StdoutPipe()
	if err != nil {
		panic(err)
	}
	if err := cmd.Start(); err != nil {
		fmt.Fprintln(os.Stderr, "node not found: the suite needs Node to run the mock server:", err)
		os.Exit(2)
	}
	bufio.NewReader(out).ReadString('\n')
	server = mock{base: fmt.Sprintf("http://127.0.0.1:%d", port)}
	code := m.Run()
	cmd.Process.Kill()
	os.Exit(code)
}

func (m mock) post(t *testing.T, path string, body any) {
	t.Helper()
	var b []byte
	if body != nil {
		b, _ = json.Marshal(body)
	}
	resp, err := http.Post(m.base+path, "application/json", bytes.NewReader(b))
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
}

// fresh resets the mock and returns it.
func fresh(t *testing.T) mock {
	t.Helper()
	server.post(t, "/__mock/reset", nil)
	return server
}

func (m mock) faults(t *testing.T, f map[string]any) { m.post(t, "/__mock/faults", f) }

type logged struct {
	Event string `json:"event"`
	// Op is the operation a held request was for (request-held, request-aborted).
	Op          string            `json:"op"`
	Method      string            `json:"method"`
	Path        string            `json:"path"`
	Query       string            `json:"query"`
	Headers     map[string]string `json:"headers"`
	HeaderNames []string          `json:"headerNames"`
	Body        string            `json:"body"`
	RequestID   string            `json:"requestId"`
	At          int64             `json:"at"`
	// BodySHA256 (standard base64) and BodyLength describe the body as received; Form is a form POST's parts in order.
	BodySHA256 string     `json:"bodySha256"`
	BodyLength int64      `json:"bodyLength"`
	Form       []formPart `json:"form"`
}

// formPart is one part of a logged form POST: a field (Value) or the file (FileName, ContentType, ByteSize, SHA256).
type formPart struct {
	Name        string `json:"name"`
	Value       string `json:"value"`
	FileName    string `json:"fileName"`
	ContentType string `json:"contentType"`
	ByteSize    int64  `json:"byteSize"`
	SHA256      string `json:"sha256"`
}

// uploads is the S3 stand-in's state (GET /__mock/uploads).
type uploadsState struct {
	MaxInFlight int `json:"maxInFlight"`
	Objects     []struct {
		Key         string `json:"key"`
		SHA256      string `json:"sha256"`
		ByteSize    int64  `json:"byteSize"`
		ContentType string `json:"contentType"`
	} `json:"objects"`
}

func (m mock) uploads(t *testing.T) uploadsState {
	t.Helper()
	resp, err := http.Get(m.base + "/__mock/uploads")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var out uploadsState
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		t.Fatal(err)
	}
	return out
}

func (m mock) requests(t *testing.T) []logged {
	t.Helper()
	resp, err := http.Get(m.base + "/__mock/requests")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var out []logged
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		t.Fatal(err)
	}
	return out
}

// awaitLogged returns once the mock has logged event (such as server-holding-stream): the mock answers at that moment,
// so a case waits on the event, not on a poll. event is a plain name, so it goes into the query as it is.
func (m mock) awaitLogged(t *testing.T, event string) {
	t.Helper()
	resp, err := http.Get(m.base + "/__mock/logged?event=" + event)
	if err != nil {
		t.Fatal(err)
	}
	resp.Body.Close()
	if resp.StatusCode != http.StatusNoContent {
		t.Fatalf("waiting for %s: %s", event, resp.Status)
	}
}

func (m mock) matching(t *testing.T, pred func(logged) bool) []logged {
	var out []logged
	for _, r := range m.requests(t) {
		if pred(r) {
			out = append(out, r)
		}
	}
	return out
}

func pathHasSuffix(s string) func(logged) bool {
	return func(r logged) bool { return r.Path != "" && strings.HasSuffix(r.Path, s) }
}

func pathContains(s string) func(logged) bool {
	return func(r logged) bool { return strings.Contains(r.Path, s) }
}

// api returns the logged requests to the API itself (not the upload target).
func (m mock) api(t *testing.T) []logged {
	return m.matching(t, func(r logged) bool { return strings.HasPrefix(r.Path, "/v3/") })
}

// primeExample makes the mock answer the next request with an example case.
func (m mock) primeExample(t *testing.T, id string) {
	m.post(t, "/__mock/example", map[string]string{"id": id})
}

type exampleResult struct {
	ID         string   `json:"id"`
	Served     bool     `json:"served"`
	Mismatches []string `json:"mismatches"`
}

func (m mock) exampleResult(t *testing.T) exampleResult {
	t.Helper()
	resp, err := http.Get(m.base + "/__mock/example")
	if err != nil {
		t.Fatal(err)
	}
	defer resp.Body.Close()
	var out exampleResult
	if err := json.NewDecoder(resp.Body).Decode(&out); err != nil {
		t.Fatal(err)
	}
	return out
}
