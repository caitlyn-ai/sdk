package core

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math/big"
	"net/http"
	"net/url"
	"strconv"
	"strings"
	"time"

	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/propagation"
	"go.opentelemetry.io/otel/trace"
)

// Operation describes one modelled operation. Generated code declares one per operation.
type Operation struct {
	Name   string
	Method string
	// Since is the operation's @since.
	Since string
	// RetrySafe is true for @readonly and @idempotent operations and those with an @idempotencyToken (PROTOCOL.md 6.4).
	RetrySafe bool
	// SSE operations send Accept: text/event-stream.
	SSE bool
	// IdempotencyHeader is the header bound to the @idempotencyToken member, if any.
	IdempotencyHeader string
	// IfMatchRequired operations refuse to send without WithIfMatch.
	IfMatchRequired bool
	// Redirect is the 3xx status the operation answers with on success (GetDocumentContent's 302): that response is
	// the result, and the SDK does not follow it.
	Redirect int
	// Retryable lists the statuses of modelled @retryable errors.
	Retryable []int
	// Errors builds typed errors by status.
	Errors ErrorFor
	// Ranges are the @range rules the request carries, checked before sending (PROTOCOL.md 3).
	Ranges []Range
}

// Since names a member the caller set and the release that introduced it.
type Since struct{ Member, Version string }

// Request is one call's HTTP request before the runtime adds its headers. Generated code fills it in.
type Request struct {
	Path        string
	Query       url.Values
	Header      http.Header
	Body        []byte
	ContentType string
	// Set lists the members the caller set that carry @since, for the version check.
	Set []Since
	// Filters are the call's custom filters (PROTOCOL.md 18), sent after Query in the order given, once checked
	// against the rules read at FilterRulesPath (the operation FilterRulesOperation, with this call's labels).
	Filters              []FilterClause
	FilterRulesPath      string
	FilterRulesOperation string

	filterPairs []filterPair
}

// NewRequest returns an empty request for path.
func NewRequest(path string) *Request {
	return &Request{Path: path, Query: url.Values{}, Header: http.Header{}}
}

// JSONBody marshals v (an input with json tags on its body members) as the body.
func (r *Request) JSONBody(v any) error {
	b, err := json.Marshal(v)
	if err != nil {
		return sdkError("SERIALISATION_FAILED", "The request could not be serialised", err)
	}
	r.Body, r.ContentType = b, "application/json"
	return nil
}

// CallOption configures one call.
type CallOption func(*callSettings)

type callSettings struct {
	ifMatch        *string
	idempotencyKey string
	// sentAuth is the Authorization header of the latest attempt, so a 401 forgets that token only.
	sentAuth string
}

// WithIfMatch sends If-Match: etag, for optimistic concurrency.
func WithIfMatch(etag string) CallOption { return func(c *callSettings) { c.ifMatch = &etag } }

// WithIdempotencyKey sends this Idempotency-Key instead of a generated one.
func WithIdempotencyKey(key string) CallOption {
	return func(c *callSettings) { c.idempotencyKey = key }
}

// Response is a successful (2xx) response.
type Response struct {
	*http.Response
	op string
}

// ResponseMetadata is the response a call's result was read from (PROTOCOL.md 4.2). Generated results return it
// from ResponseMetadata().
type ResponseMetadata struct {
	// HTTPStatusCode is the HTTP status, for example 200 or 201.
	HTTPStatusCode int
	// RequestID is the Caitlyn-Request-Id header; quote it to support.
	RequestID string
	// APIVersion is the Caitlyn-Api-Version header, the server's model version ("5.120.0"), or "" when absent.
	APIVersion string
}

// Metadata returns the response's status, request id and API version. An ETag is not metadata: it is the thing's
// ETag field, or the result's header-bound member.
func (r *Response) Metadata() ResponseMetadata {
	return ResponseMetadata{HTTPStatusCode: r.StatusCode, RequestID: r.Header.Get("Caitlyn-Request-Id"),
		APIVersion: r.Header.Get("Caitlyn-Api-Version")}
}

// DecodeJSON reads the body into v and closes it. An empty body leaves v as it is. A connection that fails while
// the body is read is a *ConnectionError (PROTOCOL.md 6.5).
func (r *Response) DecodeJSON(v any) error {
	defer r.Body.Close()
	b, err := io.ReadAll(r.Body)
	if err != nil {
		return newConnectionError(r.op, err)
	}
	if len(bytes.TrimSpace(b)) == 0 {
		return nil
	}
	if err := json.Unmarshal(b, v); err != nil {
		return sdkError("DECODE_FAILED", "The "+r.op+" response could not be decoded", err)
	}
	return nil
}

// HeaderPtr returns the header's value, or nil when it is absent.
func (r *Response) HeaderPtr(name string) *string {
	if vs := r.Header.Values(name); len(vs) > 0 {
		v := vs[0]
		return &v
	}
	return nil
}

// HeaderValue returns the header's value, or "".
func (r *Response) HeaderValue(name string) string { return r.Header.Get(name) }

// errNoResponse marks a failure before any response arrived (retryable on retry-safe operations).
type errNoResponse struct{ err error }

func (e *errNoResponse) Error() string { return "caitlyn: no response: " + e.err.Error() }
func (e *errNoResponse) Unwrap() error { return e.err }

func (cs *callSettings) requireIfMatch(op *Operation) error {
	if op.IfMatchRequired && cs.ifMatch == nil {
		return &InputError{Operation: op.Name, Member: "If-Match", Reason: "is required: pass caitlyn.WithIfMatch(etag)"}
	}
	return nil
}

// RequireIfMatch makes Do's If-Match check early, for a call that uploads a file before sending its request: an
// operation that requires If-Match fails before anything is sent, upload included.
func RequireIfMatch(op *Operation, opts []CallOption) error {
	var cs callSettings
	for _, o := range opts {
		o(&cs)
	}
	return cs.requireIfMatch(op)
}

// Do sends a request with retries and returns the 2xx response, whose body the caller must consume or close.
func (c *Client) Do(ctx context.Context, op *Operation, req *Request, opts []CallOption) (*Response, error) {
	var cs callSettings
	for _, o := range opts {
		o(&cs)
	}
	if err := c.checkSince(op, req); err != nil {
		return nil, err
	}
	if err := cs.requireIfMatch(op); err != nil {
		return nil, err
	}
	if err := checkRanges(op.Ranges, req); err != nil {
		// The operation's 400 error (ValidationError), as the server's refusal would be, with status 0 (PROTOCOL.md 6.3)
		if op.Errors != nil {
			return nil, op.Errors(http.StatusBadRequest, err)
		}
		return nil, err
	}
	if err := c.checkFilters(ctx, req); err != nil {
		// The same 400 class, with status 0: a custom filter the rules refuse (PROTOCOL.md 18)
		if op.Errors != nil {
			return nil, op.Errors(http.StatusBadRequest, err)
		}
		return nil, err
	}
	idemKey := ""
	if op.IdempotencyHeader != "" {
		idemKey = cs.idempotencyKey
		if idemKey == "" {
			idemKey = uuid4()
		}
	}

	ctx, span := c.tracer.Start(ctx, "caitlyn.call", trace.WithSpanKind(trace.SpanKindClient),
		trace.WithAttributes(attribute.String("rpc.system", "caitlyn"), attribute.String("rpc.method", op.Name)))
	defer span.End()

	// attempt counts toward the retries of section 6.4; sent counts every request, including the one sign-in
	// retry after a 401 (section 12.4), which counts nothing against them.
	signedInAgain := false
	lastRetryCost := 0 // the cost of this call's last retry (PROTOCOL.md 6.4.6)
	for attempt, sent := 0, 0; ; sent++ {
		resp, err := c.attempt(ctx, op, req, &cs, idemKey, sent)
		if resp != nil {
			span.SetAttributes(attribute.String("caitlyn.request_id", resp.Header.Get("Caitlyn-Request-Id")))
		}
		// Cancelled wins (PROTOCOL.md 6.4.5): once the caller has cancelled, the call ends with the context's error,
		// whatever the attempt brought back, an answer or an error, and nothing more is sent.
		if ctxErr := ctx.Err(); ctxErr != nil {
			if resp != nil && resp.Body != nil {
				resp.Body.Close()
			}
			recordFailure(span, ctxErr)
			return nil, ctxErr
		}
		if err == nil {
			c.budget.release(lastRetryCost)
			return resp, nil
		}
		var ae interface{ apiError() *APIError }
		if errors.As(err, &ae) && ae.apiError().RequestID != "" {
			span.SetAttributes(attribute.String("caitlyn.request_id", ae.apiError().RequestID))
		}
		if !signedInAgain && c.auth.renews() && ctx.Err() == nil && ae != nil && ae.apiError().Status == http.StatusUnauthorized {
			signedInAgain = true
			c.auth.invalidate(cs.sentAuth)
			continue
		}
		// An operation the server does not have (PROTOCOL.md 9): its routing answers 404 UNKNOWN_OPERATION or 405
		// METHOD_NOT_ALLOWED, even before this client has seen the server's version. Never retried. A 405 without
		// that code (a proxy's) stays the generic error.
		if ae != nil && ((ae.apiError().Status == http.StatusMethodNotAllowed && ae.apiError().Code == "METHOD_NOT_ALLOWED") ||
			(ae.apiError().Status == http.StatusNotFound && ae.apiError().Code == "UNKNOWN_OPERATION")) {
			requires, server := op.Since, c.ServerVersion()
			if requires == "" {
				requires = "unknown"
			}
			if server == "" {
				server = "unknown"
			}
			err = &NotSupportedByServerError{Operation: op.Name, Requires: requires, Server: server, Cause: err}
			recordFailure(span, err)
			return nil, err
		}
		delay, retry := c.retryDelay(ctx, op, err, attempt)
		if retry {
			cost := retryCost
			var nr *errNoResponse
			if errors.As(err, &nr) {
				cost = noResponseRetryCost
			}
			// The budget is spent: fail at once with this attempt's error, without waiting.
			if retry = c.budget.acquire(cost); retry {
				lastRetryCost = cost
			}
		}
		if !retry {
			var nr *errNoResponse
			if errors.As(err, &nr) {
				err = newConnectionError(op.Name, nr.err)
			}
			recordFailure(span, err)
			return nil, err
		}
		t := time.NewTimer(delay)
		select {
		case <-t.C:
		case <-ctx.Done():
			t.Stop()
			recordFailure(span, ctx.Err())
			return nil, ctx.Err()
		}
		attempt++
	}
}

func (e *APIError) apiError() *APIError { return e }

func (c *Client) attempt(ctx context.Context, op *Operation, req *Request, cs *callSettings, idemKey string, attempt int) (*Response, error) {
	u := c.s.endpoint + req.Path
	ctx, span := c.tracer.Start(ctx, "caitlyn.attempt", trace.WithSpanKind(trace.SpanKindClient),
		trace.WithAttributes(append(httpAttributes(op.Method, u), attribute.Int("http.request.resend_count", attempt))...))
	defer span.End()

	if q := req.EncodeQuery(); q != "" {
		u += "?" + q
	}
	var body io.Reader
	if req.Body != nil {
		body = bytes.NewReader(req.Body)
	}
	// The request timeout (PROTOCOL.md 6.4): the attempt's own context is cancelled when its response's headers have
	// not arrived in time, which aborts the request and closes its connection. Once the headers are in, the timer is
	// stopped and the context lives until the body is closed, so a stream is never cut by it.
	actx, cancel := context.WithCancelCause(ctx)
	var timer *time.Timer
	if t := c.s.requestTimeout; t > 0 {
		timer = time.AfterFunc(t, func() { cancel(&requestTimeoutError{after: t}) })
	}
	hr, err := http.NewRequestWithContext(actx, op.Method, u, body)
	if err != nil {
		cancel(nil)
		return nil, sdkError("HTTP_CLIENT_FAILED", "The HTTP client could not make the "+op.Name+" request", err)
	}
	for k, vs := range req.Header {
		hr.Header[k] = vs
	}
	hr.Header.Set("User-Agent", c.userAgent)
	hr.Header.Set("Caitlyn-Sdk-Model", c.sdk.ModelVersion)
	if req.ContentType != "" {
		hr.Header.Set("Content-Type", req.ContentType)
	}
	if op.SSE {
		hr.Header.Set("Accept", "text/event-stream")
	}
	if idemKey != "" {
		hr.Header.Set(op.IdempotencyHeader, idemKey)
	}
	if cs.ifMatch != nil {
		hr.Header.Set("If-Match", *cs.ifMatch)
	}
	if err := c.auth.Authorize(ctx, hr); err != nil {
		cancel(nil)
		if ctx.Err() != nil {
			return nil, ctx.Err()
		}
		var authErr *AuthError
		if errors.As(err, &authErr) {
			return nil, authErr
		}
		return nil, fmt.Errorf("caitlyn: authorise: %w", err)
	}
	cs.sentAuth = hr.Header.Get("Authorization")
	c.s.propagator.Inject(ctx, propagation.HeaderCarrier(hr.Header))

	resp, err := c.s.httpClient.Do(hr)
	if timer != nil && !timer.Stop() && err == nil {
		// The timeout fired as the headers arrived: the body's context is cancelled, so the attempt failed all the same.
		resp.Body.Close()
		resp, err = nil, context.Cause(actx)
	}
	if err != nil {
		var timedOut *requestTimeoutError
		if errors.As(context.Cause(actx), &timedOut) {
			err = timedOut
		}
		cancel(nil)
		if ctx.Err() != nil {
			recordFailure(span, ctx.Err())
			return nil, ctx.Err()
		}
		// The call raises this as a *ConnectionError once retries are spent; the attempt reports it as one.
		recordFailure(span, newConnectionError(op.Name, err))
		return nil, &errNoResponse{err: err}
	}
	span.SetAttributes(attribute.Int("http.response.status_code", resp.StatusCode))
	if rid := resp.Header.Get("Caitlyn-Request-Id"); rid != "" {
		span.SetAttributes(attribute.String("caitlyn.request_id", rid))
	}
	if v := resp.Header.Get("Caitlyn-Api-Version"); v != "" {
		span.SetAttributes(attribute.String("caitlyn.server.api_version", v))
	}
	c.noteServerVersion(resp.Header.Get("Caitlyn-Api-Version"))
	resp.Body = &cancelOnClose{ReadCloser: resp.Body, cancel: cancel}
	if resp.StatusCode >= 200 && resp.StatusCode < 300 || op.Redirect != 0 && resp.StatusCode == op.Redirect {
		return &Response{Response: resp, op: op.Name}, nil
	}
	b, _ := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	resp.Body.Close()
	ae := problemFromBody(resp.StatusCode, resp.Header, b)
	ae.RawBody, ae.RawBodyTruncated = rawBodyOf(b)
	if ae.Status != resp.StatusCode {
		ae.Status = resp.StatusCode // the class is chosen by the HTTP status (PROTOCOL.md 6.2)
	}
	var typed error = ae
	if op.Errors != nil {
		typed = op.Errors(resp.StatusCode, ae)
	}
	recordFailure(span, typed)
	return nil, typed
}

// retryDelay applies PROTOCOL.md 6.4.
func (c *Client) retryDelay(ctx context.Context, op *Operation, err error, attempt int) (time.Duration, bool) {
	if !op.RetrySafe || attempt+1 >= c.s.maxAttempts || ctx.Err() != nil {
		return 0, false
	}
	var nr *errNoResponse
	if errors.As(err, &nr) {
		return backoff(attempt), true
	}
	var ae interface{ apiError() *APIError }
	if !errors.As(err, &ae) {
		return 0, false
	}
	e := ae.apiError()
	retryable := false
	for _, s := range op.Retryable {
		retryable = retryable || s == e.Status
	}
	if !retryable {
		return 0, false
	}
	if e.RetryAfterSeconds != nil {
		d := time.Duration(*e.RetryAfterSeconds) * time.Second
		if d > c.s.maxRetryDelay {
			return 0, false
		}
		return d, true
	}
	return backoff(attempt), true
}

// backoff is full-jitter exponential: random(0, min(8 s, 0.5 s × 2^retry)).
func backoff(retry int) time.Duration {
	ceil := 500 * time.Millisecond << retry
	if ceil > 8*time.Second || ceil <= 0 {
		ceil = 8 * time.Second
	}
	n, err := rand.Int(rand.Reader, big.NewInt(int64(ceil)))
	if err != nil {
		return ceil / 2
	}
	return time.Duration(n.Int64())
}

func (c *Client) checkSince(op *Operation, req *Request) error {
	server := c.ServerVersion()
	if server == "" {
		return nil
	}
	if op.Since != "" && CompareVersions(op.Since, server) > 0 {
		return &NotSupportedByServerError{Operation: op.Name, Requires: op.Since, Server: server}
	}
	for _, m := range req.Set {
		if CompareVersions(m.Version, server) > 0 {
			return &NotSupportedByServerError{Operation: op.Name, Member: m.Member, Requires: m.Version, Server: server}
		}
	}
	return nil
}

// CompareVersions compares dotted numeric versions.
func CompareVersions(a, b string) int {
	x, y := strings.Split(a, "."), strings.Split(b, ".")
	for i := 0; i < len(x) || i < len(y); i++ {
		var xi, yi int
		if i < len(x) {
			xi, _ = strconv.Atoi(x[i])
		}
		if i < len(y) {
			yi, _ = strconv.Atoi(y[i])
		}
		if xi != yi {
			if xi < yi {
				return -1
			}
			return 1
		}
	}
	return 0
}

func uuid4() string {
	var b [16]byte
	_, _ = rand.Read(b[:])
	b[6] = b[6]&0x0f | 0x40
	b[8] = b[8]&0x3f | 0x80
	h := hex.EncodeToString(b[:])
	return h[:8] + "-" + h[8:12] + "-" + h[12:16] + "-" + h[16:20] + "-" + h[20:]
}

// PathLabel escapes a label value for one path segment.
func PathLabel(v string) string { return url.PathEscape(v) }

// GreedyPathLabel escapes a greedy label's value ({folderPath+}): each "/"-separated segment on its own, so the
// slashes stay.
func GreedyPathLabel(v string) string {
	parts := strings.Split(v, "/")
	for i, p := range parts {
		parts[i] = url.PathEscape(p)
	}
	return strings.Join(parts, "/")
}

// FormatTime formats a timestamp as RFC 3339 with milliseconds and Z (PROTOCOL.md 3).
func FormatTime(t time.Time) string { return t.UTC().Format("2006-01-02T15:04:05.000Z") }

// requestTimeoutError is an attempt whose response headers did not arrive within the request timeout.
type requestTimeoutError struct{ after time.Duration }

func (e *requestTimeoutError) Error() string {
	return "no response headers within " + FormatTimeout(e.after)
}

// Timeout reports true, as net.Error's does.
func (e *requestTimeoutError) Timeout() bool { return true }

// cancelOnClose ends an attempt's context when its response body is closed.
type cancelOnClose struct {
	io.ReadCloser
	cancel context.CancelCauseFunc
}

func (b *cancelOnClose) Close() error {
	err := b.ReadCloser.Close()
	b.cancel(nil)
	return err
}
