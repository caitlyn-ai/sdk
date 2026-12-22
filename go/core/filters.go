package core

import (
	"context"
	"encoding"
	"encoding/json"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"reflect"
	"regexp"
	"strconv"
	"strings"
	"sync"
	"time"
	"unicode"
)

// CustomFilters are a call's custom filters (PROTOCOL.md 18): filters on fields the server defines for each resource,
// such as a knowledge base's metadata fields, each named in full ("metadata.pageType"). They are sent as
// filter[<field>][<operator>]=<value> in the order they were added, after the call is checked against the filter
// rules the server gives for them. Adding the same field and operator again replaces the value in place.
//
// A value is a string, a number, a boolean, or a slice of them (for in). A nil value, a nil pointer or a nil slice
// leaves its clause out. Write a version as text ("5.120"): a number loses its trailing zeros, so a number given for a
// version field is refused.
//
// A value with a text form of its own is sent as that text, before its kind is looked at: an encoding.TextMarshaler
// (a uuid.UUID, a time.Time), then a fmt.Stringer. So a time.Duration is sent as "1s", not as nanoseconds, and a named
// integer with a String method for display is sent as its label: convert it to int to send the number.
type CustomFilters struct {
	clauses []FilterClause
}

// FilterClause is one custom filter: a field, an operator and its value.
type FilterClause struct {
	Field    string
	Operator string
	Value    any
}

// NewFilters returns an empty set of custom filters.
func NewFilters() *CustomFilters { return &CustomFilters{} }

// Filter adds field[operator]=value, for an operator without a method of its own.
func (f *CustomFilters) Filter(field, operator string, value any) *CustomFilters {
	for i, c := range f.clauses {
		if c.Field == field && c.Operator == operator {
			f.clauses[i].Value = value
			return f
		}
	}
	f.clauses = append(f.clauses, FilterClause{Field: field, Operator: operator, Value: value})
	return f
}

// Eq adds field[eq]=value: equal to the value; on a list field, the list contains it.
func (f *CustomFilters) Eq(field string, value any) *CustomFilters {
	return f.Filter(field, "eq", value)
}

// Ne adds field[ne]=value: not equal to the value.
func (f *CustomFilters) Ne(field string, value any) *CustomFilters {
	return f.Filter(field, "ne", value)
}

// In adds field[in]=values: equal to one of them. Give a slice, or the values comma-separated.
func (f *CustomFilters) In(field string, values any) *CustomFilters {
	return f.Filter(field, "in", values)
}

// Lt adds field[lt]=value: less than the value.
func (f *CustomFilters) Lt(field string, value any) *CustomFilters {
	return f.Filter(field, "lt", value)
}

// Lte adds field[lte]=value: less than or equal to the value.
func (f *CustomFilters) Lte(field string, value any) *CustomFilters {
	return f.Filter(field, "lte", value)
}

// Gt adds field[gt]=value: greater than the value.
func (f *CustomFilters) Gt(field string, value any) *CustomFilters {
	return f.Filter(field, "gt", value)
}

// Gte adds field[gte]=value: greater than or equal to the value.
func (f *CustomFilters) Gte(field string, value any) *CustomFilters {
	return f.Filter(field, "gte", value)
}

// StartsWith adds field[startsWith]=value: starts with the value.
func (f *CustomFilters) StartsWith(field string, value any) *CustomFilters {
	return f.Filter(field, "startsWith", value)
}

// Exists adds field[exists]=true or false: the field has a value, or has none.
func (f *CustomFilters) Exists(field string, has bool) *CustomFilters {
	return f.Filter(field, "exists", has)
}

// Clauses returns the filters in the order they were added. A nil *CustomFilters has none.
func (f *CustomFilters) Clauses() []FilterClause {
	if f == nil {
		return nil
	}
	return append([]FilterClause(nil), f.clauses...)
}

// FilterRulesTTL is how long a rules read is kept (PROTOCOL.md 18).
const FilterRulesTTL = 5 * time.Minute

// FilterRulesClock is the clock that ages the cached filter rules. Replace it only in tests.
var FilterRulesClock = time.Now

// filterRules is a FilterRules body: every filter an operation accepts, the custom ones marked.
type filterRules struct {
	Fields []filterFieldRule `json:"fields"`

	mu       sync.Mutex
	compiled map[string]*regexp.Regexp
}

type filterFieldRule struct {
	Key         string
	Custom      bool
	ValueFormat string
	Operators   []filterOperatorRule
}

type filterOperatorRule struct {
	Operator      string
	AllowedValues []string
	Pattern       *string
	Separator     string
	Exact         bool
}

// parseFilterRules reads a FilterRules body; ok is false when it is not one. It reads exactly as the other SDKs do:
// member names match exactly (encoding/json would also take "KEY" for key), a member the check reads that has the
// wrong type, a fields entry that is not an object, a field without a key, a field without its operators (missing or
// null: the model requires them), an operator rule without an operator, and an empty pattern or separator (the
// model's length is at least 1) all make the body not the rules, and the whole check is skipped. An empty operators
// list is read: that field takes no operator. Null reads as absent; unknown members are ignored.
func parseFilterRules(body []byte) (*filterRules, bool) {
	var top map[string]any
	if json.Unmarshal(body, &top) != nil {
		return nil, false
	}
	fields, ok := top["fields"].([]any)
	if !ok {
		return nil, false
	}
	r := &filterRules{Fields: make([]filterFieldRule, 0, len(fields))}
	for _, fv := range fields {
		f, ok := fv.(map[string]any)
		if !ok {
			return nil, false
		}
		var field filterFieldRule
		if field.Key, ok = f["key"].(string); !ok {
			return nil, false
		}
		if !optional(f, "custom", &field.Custom) || !optional(f, "valueFormat", &field.ValueFormat) {
			return nil, false
		}
		ops, ok := f["operators"].([]any)
		if !ok {
			return nil, false
		}
		for _, ov := range ops {
			o, ok := ov.(map[string]any)
			if !ok {
				return nil, false
			}
			var op filterOperatorRule
			if op.Operator, ok = o["operator"].(string); !ok {
				return nil, false
			}
			var allowed []any
			var pattern string
			if !optional(o, "allowedValues", &allowed) || !optional(o, "pattern", &pattern) || !optional(o, "separator", &op.Separator) ||
				!optional(o, "exact", &op.Exact) {
				return nil, false
			}
			if o["allowedValues"] != nil {
				op.AllowedValues = make([]string, len(allowed))
				for i, a := range allowed {
					if op.AllowedValues[i], ok = a.(string); !ok {
						return nil, false
					}
				}
			}
			if (o["pattern"] != nil && pattern == "") || (o["separator"] != nil && op.Separator == "") {
				return nil, false
			}
			if o["pattern"] != nil {
				op.Pattern = &pattern
			}
			field.Operators = append(field.Operators, op)
		}
		r.Fields = append(r.Fields, field)
	}
	return r, true
}

// optional sets *out from m[name] when it is present and not null; false when it has another type.
func optional[T any](m map[string]any, name string, out *T) bool {
	v, ok := m[name]
	if !ok || v == nil {
		return true
	}
	t, ok := v.(T)
	if ok {
		*out = t
	}
	return ok
}

// matches reports whether part matches the whole pattern. A pattern Go can't compile counts as a match: the server
// decides.
func (r *filterRules) matches(pattern, part string) bool {
	r.mu.Lock()
	re, seen := r.compiled[pattern]
	if !seen {
		re, _ = regexp.Compile(`^(?:` + pattern + `)$`)
		if r.compiled == nil {
			r.compiled = map[string]*regexp.Regexp{}
		}
		r.compiled[pattern] = re
	}
	r.mu.Unlock()
	return re == nil || re.MatchString(part)
}

// filterTrimmed reports whether trimming removes r: exactly the characters JavaScript's String.prototype.trim removes
// (PROTOCOL.md 18). Go's strings.TrimSpace removes U+0085 and keeps U+FEFF, so it is not used.
func filterTrimmed(r rune) bool {
	switch r {
	case 0x09, 0x0A, 0x0B, 0x0C, 0x0D, 0x20, 0xA0, 0x1680, 0x2028, 0x2029, 0x202F, 0x205F, 0x3000, 0xFEFF:
		return true
	}
	return r >= 0x2000 && r <= 0x200A
}

// FilterTrim trims s as a custom filter's value is trimmed (PROTOCOL.md 18).
func FilterTrim(s string) string { return strings.TrimFunc(s, filterTrimmed) }

// filterLower lowercases s for a comparison without regard to letter case. Go's strings.ToLower has no final sigma,
// unlike the other SDKs' lowercasing; a mismatch involving a letter outside ASCII is left to the server.
func filterLower(s string) string { return strings.ToLower(s) }

func hasNonASCIILetter(s string) bool {
	for _, r := range s {
		if r > unicode.MaxASCII && unicode.IsLetter(r) {
			return true
		}
	}
	return false
}

// FilterNumber writes a number as a custom filter sends it: the shortest decimal that reads back as the same
// number, without an exponent.
func FilterNumber(v float64) string {
	if v == 0 {
		return "0"
	}
	return strconv.FormatFloat(v, 'f', -1, 64)
}

// filterText writes a filter value as text. isNumber reports a number, or a slice holding one; problem is set for a
// value that is not a string, a number, a boolean or a slice of them, or a number that is not finite. A value with a
// text form of its own is that text: an encoding.TextMarshaler (a uuid.UUID, a time.Time) first, then a fmt.Stringer.
// Otherwise named types count by their kind, a non-nil pointer by what it points to, and a []byte slice is its text
// (a byte array is a list of numbers). A list inside a list is flattened, and a nil item is left out.
func filterText(v any) (text string, isNumber bool, problem string) {
	switch x := v.(type) {
	case string:
		return x, false, ""
	case []byte:
		return string(x), false, ""
	case json.Number:
		if i, err := x.Int64(); err == nil {
			return strconv.FormatInt(i, 10), true, ""
		}
		f, err := x.Float64()
		if err != nil {
			return "", true, "is not a number"
		}
		return finite(f, FilterNumber(f))
	}
	rv := reflect.ValueOf(v)
	if rv.Kind() == reflect.Pointer && rv.IsNil() {
		return "", false, "is a nil pointer"
	}
	switch x := v.(type) {
	case encoding.TextMarshaler:
		b, err := x.MarshalText()
		if err != nil {
			return "", false, "can't be written as text: " + err.Error()
		}
		return string(b), false, ""
	case fmt.Stringer:
		return x.String(), false, ""
	}
	switch rv.Kind() {
	case reflect.Pointer:
		return filterText(rv.Elem().Interface())
	case reflect.Bool:
		return strconv.FormatBool(rv.Bool()), false, ""
	case reflect.Float32:
		f := rv.Float()
		if f == 0 {
			return "0", true, "" // and -0
		}
		return finite(f, strconv.FormatFloat(f, 'f', -1, 32))
	case reflect.Float64:
		f := rv.Float()
		return finite(f, FilterNumber(f))
	case reflect.Int, reflect.Int8, reflect.Int16, reflect.Int32, reflect.Int64:
		return strconv.FormatInt(rv.Int(), 10), true, ""
	case reflect.Uint, reflect.Uint8, reflect.Uint16, reflect.Uint32, reflect.Uint64, reflect.Uintptr:
		return strconv.FormatUint(rv.Uint(), 10), true, ""
	case reflect.String:
		return rv.String(), false, ""
	case reflect.Slice, reflect.Array:
		if rv.Kind() == reflect.Slice && rv.Type().Elem().Kind() == reflect.Uint8 {
			return string(rv.Bytes()), false, ""
		}
		var parts []string
		if p := listParts(rv, &parts, &isNumber); p != "" {
			return "", false, p
		}
		return strings.Join(parts, ","), isNumber, ""
	}
	return "", false, fmt.Sprintf("is a %T; a value is a string, a number, a boolean or a list of them", v)
}

// listParts appends the text of each item of the list rv to parts, flattening a list inside it and leaving out a nil
// item or nil pointer, as the other SDKs leave out a null one; isNumber is set when an item is a number.
func listParts(rv reflect.Value, parts *[]string, isNumber *bool) string {
	for i := 0; i < rv.Len(); i++ {
		item := rv.Index(i)
		for item.Kind() == reflect.Interface && !item.IsNil() {
			item = item.Elem()
		}
		switch item.Kind() {
		case reflect.Invalid:
			continue
		case reflect.Interface, reflect.Pointer:
			if item.IsNil() {
				continue
			}
		case reflect.Slice:
			if item.Type().Elem().Kind() != reflect.Uint8 && !item.Type().Implements(textMarshaler) && !item.Type().Implements(stringer) {
				if p := listParts(item, parts, isNumber); p != "" {
					return p
				}
				continue
			}
		case reflect.Array:
			if !item.Type().Implements(textMarshaler) && !item.Type().Implements(stringer) {
				if p := listParts(item, parts, isNumber); p != "" {
					return p
				}
				continue
			}
		}
		t, n, p := filterText(item.Interface())
		if p != "" {
			return p
		}
		*parts = append(*parts, t)
		*isNumber = *isNumber || n
	}
	return ""
}

var (
	textMarshaler = reflect.TypeFor[encoding.TextMarshaler]()
	stringer      = reflect.TypeFor[fmt.Stringer]()
)

func finite(v float64, text string) (string, bool, string) {
	if math.IsNaN(v) || math.IsInf(v, 0) {
		return "", true, "is not a finite number"
	}
	return text, true, ""
}

// filterPair is one serialised custom filter: its query parameter's name and value.
type filterPair struct {
	name, value string
	clause      FilterClause
	isNumber    bool
}

func filterParameter(field, op string) string { return "filter[" + field + "][" + op + "]" }

// serialiseFilters writes each clause as its query parameter, refusing a value that can't be sent (PROTOCOL.md 18). A
// clause whose value is nil is left out, as the other SDKs leave out a null one.
func serialiseFilters(clauses []FilterClause) ([]filterPair, *APIError) {
	pairs := make([]filterPair, 0, len(clauses))
	var problems []FieldError
	for _, c := range clauses {
		if c.Value == nil {
			continue
		}
		if rv := reflect.ValueOf(c.Value); (rv.Kind() == reflect.Pointer || rv.Kind() == reflect.Slice) && rv.IsNil() {
			continue // a nil pointer or a nil slice is no value either
		}
		text, isNumber, problem := filterText(c.Value)
		if problem != "" {
			problems = append(problems, FieldError{Parameter: filterParameter(c.Field, c.Operator), Code: "INVALID_FILTER_VALUE",
				Detail: fmt.Sprintf("`%s[%s]` %s.", c.Field, c.Operator, problem)})
			continue
		}
		pairs = append(pairs, filterPair{name: filterParameter(c.Field, c.Operator), value: text, clause: c, isNumber: isNumber})
	}
	if len(problems) > 0 {
		return nil, filterRefusal(problems)
	}
	return pairs, nil
}

func backticked(xs []string) string {
	out := make([]string, len(xs))
	for i, x := range xs {
		out[i] = "`" + x + "`"
	}
	return strings.Join(out, ", ")
}

// checkFilterPairs checks each custom filter against the rules data only (PROTOCOL.md 18); nil when all pass.
func checkFilterPairs(rules *filterRules, pairs []filterPair) *APIError {
	var problems []FieldError
	for _, p := range pairs {
		field, op := p.clause.Field, p.clause.Operator
		fail := func(code, detail string) {
			problems = append(problems, FieldError{Parameter: p.name, Code: code, Detail: detail})
		}
		var f *filterFieldRule
		for i := range rules.Fields {
			if rules.Fields[i].Key == field && rules.Fields[i].Custom {
				f = &rules.Fields[i]
				break
			}
		}
		if f == nil {
			fail("UNKNOWN_FILTER", fmt.Sprintf("`%s` is not a custom filter this operation accepts.", field))
			continue
		}
		var r *filterOperatorRule
		ops := make([]string, len(f.Operators))
		for i := range f.Operators {
			ops[i] = f.Operators[i].Operator
			if r == nil && f.Operators[i].Operator == op {
				r = &f.Operators[i]
			}
		}
		if r == nil {
			fail("UNKNOWN_FILTER", fmt.Sprintf("`%s` does not take the `%s` operator; it takes %s.", field, op, backticked(ops)))
			continue
		}
		if f.ValueFormat == "version" && p.isNumber {
			fail("INVALID_FILTER_VALUE", fmt.Sprintf("`%s` is a version: write it as text, for example \"5.120\", because a number loses its trailing zeros.", field))
			continue
		}
		text := p.value
		if !r.Exact {
			text = FilterTrim(text)
		}
		parts := []string{text}
		if r.Separator != "" {
			parts = parts[:0]
			for _, part := range strings.Split(text, r.Separator) {
				if !r.Exact {
					part = FilterTrim(part)
				}
				if FilterTrim(part) != "" {
					parts = append(parts, part)
				}
			}
			if len(parts) == 0 {
				fail("INVALID_FILTER_VALUE", fmt.Sprintf("`%s[%s]` needs at least one value.", field, op))
				continue
			}
		}
		for _, part := range parts {
			if detail := checkFilterPart(rules, r, field, op, part); detail != "" {
				fail("INVALID_FILTER_VALUE", detail)
				break
			}
		}
	}
	if len(problems) == 0 {
		return nil
	}
	return filterRefusal(problems)
}

// checkFilterPart checks one value (or one part of an in) against an operator's rule; "" when it passes.
func checkFilterPart(rules *filterRules, r *filterOperatorRule, field, op, part string) string {
	if r.AllowedValues != nil {
		for _, a := range r.AllowedValues {
			if a == part || (!r.Exact && filterLower(a) == filterLower(part)) {
				return ""
			}
		}
		if !r.Exact {
			// Lowercasing differs between languages outside ASCII: the server decides.
			if hasNonASCIILetter(part) {
				return ""
			}
			for _, a := range r.AllowedValues {
				if hasNonASCIILetter(a) {
					return ""
				}
			}
		}
	}
	if r.Pattern != nil && rules.matches(*r.Pattern, part) {
		return ""
	}
	switch {
	case r.AllowedValues != nil:
		return fmt.Sprintf("`%s[%s]` takes one of %s; it is `%s`.", field, op, backticked(r.AllowedValues), part)
	case r.Pattern != nil:
		return fmt.Sprintf("`%s[%s]` must match `%s`; it is `%s`.", field, op, *r.Pattern, part)
	case part == "":
		return fmt.Sprintf("`%s[%s]` needs a value.", field, op)
	}
	return ""
}

// filterRefusal is the 400 the server would give, raised before sending with status 0 (PROTOCOL.md 18).
func filterRefusal(problems []FieldError) *APIError {
	code := problems[0].Code
	for _, p := range problems[1:] {
		if p.Code != code {
			code = "VALIDATION_FAILED"
		}
	}
	detail := problems[0].Detail
	if len(problems) > 1 {
		parts := make([]string, len(problems))
		for i, p := range problems {
			parts[i] = p.Detail
		}
		detail = fmt.Sprintf("%d filters are not valid. %s", len(problems), strings.Join(parts, " "))
	}
	e := sdkError(code, "The request is not valid", nil)
	e.Detail, e.Errors = detail, problems
	return e
}

// filterRulesCache keeps each rules read for FilterRulesTTL, per client and rules path; concurrent calls share one
// read in flight. A failed read is not kept, and keeping a read drops every entry that has expired, so a client that
// reads the rules of many paths doesn't keep them all. A read in flight is in inFlight, which that never touches.
type filterRulesCache struct {
	mu       sync.Mutex
	entries  map[string]filterRulesEntry
	inFlight map[string]*filterRulesRead
}

type filterRulesEntry struct {
	rules *filterRules
	at    time.Time
}

type filterRulesRead struct {
	done    chan struct{}
	rules   *filterRules
	waiters int // calls that joined this read, for the tests
}

// readFilterRules reads the rules at path: from the cache (cached true), else by joining or starting a read. With
// fresh, it always reads again, joins nothing, and replaces the entry when the read succeeds; a first read still in
// flight then no longer owns the entry, so it can't overwrite the newer rules when it ends late. Nil rules: they can't
// be read, and the check is skipped.
func (c *Client) readFilterRules(ctx context.Context, opName, path string, fresh bool) (rules *filterRules, cached bool) {
	fc := &c.filterRules
	fc.mu.Lock()
	if !fresh {
		if e, ok := fc.entries[path]; ok && FilterRulesClock().Sub(e.at) < FilterRulesTTL {
			fc.mu.Unlock()
			return e.rules, true
		}
		if read, ok := fc.inFlight[path]; ok {
			read.waiters++
			fc.mu.Unlock()
			select {
			case <-read.done:
				return read.rules, false
			case <-ctx.Done():
				return nil, false
			}
		}
	}
	read := &filterRulesRead{done: make(chan struct{})}
	if !fresh {
		if fc.inFlight == nil {
			fc.inFlight = map[string]*filterRulesRead{}
		}
		fc.inFlight[path] = read
	}
	fc.mu.Unlock()

	// The bookkeeping is deferred, so a panic in the read (a transport's or an interceptor's) still ends it: otherwise its
	// in-flight entry would stay, and every later call would wait on it until its context ended. Waiters then get no
	// rules, and skip the check.
	defer func() {
		fc.mu.Lock()
		// Only this read's own entry: a fresh read may have replaced it meanwhile.
		own := fresh || fc.inFlight[path] == read
		if own && read.rules != nil {
			now := FilterRulesClock()
			if fc.entries == nil {
				fc.entries = map[string]filterRulesEntry{}
			}
			for p, e := range fc.entries {
				if now.Sub(e.at) >= FilterRulesTTL {
					delete(fc.entries, p)
				}
			}
			fc.entries[path] = filterRulesEntry{rules: read.rules, at: now}
			if fresh {
				// A first read still in flight no longer owns the entry; calls already waiting on it keep their result.
				delete(fc.inFlight, path)
			}
		}
		if !fresh && own {
			delete(fc.inFlight, path)
		}
		fc.mu.Unlock()
		close(read.done)
	}()
	read.rules = c.fetchFilterRules(ctx, opName, path)
	return read.rules, false
}

// fetchFilterRules sends GET path through the client's own request path; nil on any failure.
func (c *Client) fetchFilterRules(ctx context.Context, opName, path string) *filterRules {
	req := NewRequest(path)
	req.Header.Set("Accept", "application/json")
	resp, err := c.Do(ctx, &Operation{Name: opName, Method: http.MethodGet, RetrySafe: true}, req, nil)
	if err != nil {
		return nil
	}
	defer resp.Body.Close()
	body, err := io.ReadAll(resp.Body)
	if err != nil {
		return nil
	}
	rules, ok := parseFilterRules(body)
	if !ok {
		return nil
	}
	return rules
}

// checkFilters serialises the call's custom filters and checks them against the rules (PROTOCOL.md 18): read from the
// cache or the server, checked, and read again once, past the cache, before refusing on cached rules. Rules that
// can't be read skip the check.
func (c *Client) checkFilters(ctx context.Context, req *Request) *APIError {
	if len(req.Filters) == 0 {
		return nil
	}
	pairs, refusal := serialiseFilters(req.Filters)
	if refusal != nil {
		return refusal
	}
	req.filterPairs = pairs
	if len(pairs) == 0 || req.FilterRulesPath == "" {
		return nil
	}
	rules, cached := c.readFilterRules(ctx, req.FilterRulesOperation, req.FilterRulesPath, false)
	if rules == nil {
		return nil
	}
	refusal = checkFilterPairs(rules, pairs)
	if refusal == nil || !cached {
		return refusal
	}
	if rules, _ = c.readFilterRules(ctx, req.FilterRulesOperation, req.FilterRulesPath, true); rules == nil {
		return nil
	}
	return checkFilterPairs(rules, pairs)
}

// filterQuery appends the custom filters to an encoded query, in the order given.
func filterQuery(query string, pairs []filterPair) string {
	var b strings.Builder
	b.WriteString(query)
	for _, p := range pairs {
		if b.Len() > 0 {
			b.WriteByte('&')
		}
		b.WriteString(url.QueryEscape(p.name))
		b.WriteByte('=')
		b.WriteString(url.QueryEscape(p.value))
	}
	return b.String()
}

// FilterValueRefusal is the refusal Do would give before reading any rules because a custom filter's value can't be
// sent (a map, or a number that is not finite), or nil. EncodeQuery leaves such a clause out, so a caller that shows
// the query without sending it (a dry run) checks this first.
func (r *Request) FilterValueRefusal() error {
	if len(r.Filters) == 0 {
		return nil
	}
	if _, refusal := serialiseFilters(r.Filters); refusal != nil {
		return refusal
	}
	return nil
}

// EncodeQuery is the query string the request is sent with: Query, then the custom filters in the order given.
func (r *Request) EncodeQuery() string {
	pairs := r.filterPairs
	if pairs == nil && len(r.Filters) > 0 {
		pairs, _ = serialiseFilters(r.Filters)
	}
	return filterQuery(r.Query.Encode(), pairs)
}
