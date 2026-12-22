//! Custom filters (PROTOCOL.md 18): filters the server defines for each resource, such as a knowledge base's
//! metadata fields, sent as `filter[<field>][<operator>]=<value>`.
//!
//! Before sending, the runtime reads the operation's filter rules (its `@filterable` `custom.rules` operation) and
//! checks each filter against them, so a call that cannot succeed costs no request: an unknown field or operator is
//! refused with `UNKNOWN_FILTER`, a value that does not fit with `INVALID_FILTER_VALUE`, as the server's 400 would be,
//! with status 0. The rules come only from the server's response; the SDK encodes none of them. When the rules can't
//! be read, the call is sent unchecked and the server decides.

use std::collections::HashMap;
use std::sync::{Arc, Mutex, OnceLock};
use std::time::Duration;

use serde::Deserialize;
use tokio::sync::OnceCell;
use tokio::time::Instant;

use crate::error::{ApiError, Error, FieldError};
use crate::request::Operation;

/// How long the rules read for one rules path are kept.
pub(crate) const RULES_TTL: Duration = Duration::from_secs(5 * 60);

/// A custom filter's value: text, a number, a boolean, or a list of them (for `in`).
///
/// It converts from `&str`, `String`, the number types, `bool`, and arrays, vectors and slices of them. A whole number
/// (`i64`, `u64` and the smaller integer types) is kept as [`FilterValue::Integer`] and sent exactly; a float is sent as
/// the shortest decimal that reads back as the same `f64`.
#[derive(Debug, Clone, PartialEq)]
pub enum FilterValue {
    Text(String),
    Number(f64),
    /// A whole number, sent exactly: every `i64` and `u64` fits.
    Integer(i128),
    Bool(bool),
    List(Vec<FilterValue>),
}

impl From<&str> for FilterValue {
    fn from(v: &str) -> Self {
        FilterValue::Text(v.to_owned())
    }
}

impl From<String> for FilterValue {
    fn from(v: String) -> Self {
        FilterValue::Text(v)
    }
}

impl From<&String> for FilterValue {
    fn from(v: &String) -> Self {
        FilterValue::Text(v.clone())
    }
}

impl From<bool> for FilterValue {
    fn from(v: bool) -> Self {
        FilterValue::Bool(v)
    }
}

impl From<f64> for FilterValue {
    fn from(v: f64) -> Self {
        FilterValue::Number(v)
    }
}

impl From<f32> for FilterValue {
    /// The `f32`'s own shortest decimal, so `5.5f32` is `5.5` and `0.1f32` is `0.1`.
    fn from(v: f32) -> Self {
        FilterValue::Number(if v.is_finite() {
            v.to_string().parse().unwrap_or(v as f64)
        } else {
            v as f64
        })
    }
}

macro_rules! from_integer {
    ($($t:ty),*) => {$(
        impl From<$t> for FilterValue {
            fn from(v: $t) -> Self {
                FilterValue::Integer(v as i128)
            }
        }
    )*};
}
from_integer!(i8, i16, i32, i64, isize, u8, u16, u32, u64, usize);

impl<T: Into<FilterValue>> From<Vec<T>> for FilterValue {
    fn from(v: Vec<T>) -> Self {
        FilterValue::List(v.into_iter().map(Into::into).collect())
    }
}

impl<T: Into<FilterValue>, const N: usize> From<[T; N]> for FilterValue {
    fn from(v: [T; N]) -> Self {
        FilterValue::List(v.into_iter().map(Into::into).collect())
    }
}

impl<T: Into<FilterValue> + Clone> From<&[T]> for FilterValue {
    fn from(v: &[T]) -> Self {
        FilterValue::List(v.iter().cloned().map(Into::into).collect())
    }
}

/// An operation's custom filters, keyed by the full field name (`metadata.pageType`, as the wire, the rules and the
/// errors name it), sent in the order they were added.
///
/// ```
/// use caitlyn_sdk_core::CustomFilters;
///
/// let filters = CustomFilters::new().eq("metadata.pageType", "guide").lte("metadata.sinceVersion", "5.120");
/// assert_eq!(filters.len(), 2);
/// ```
///
/// Setting the same field and operator again replaces its value and keeps its place. Write a version as text
/// (`"5.120"`): as a number it would lose its trailing zeros, and a field whose rules say it is a version refuses one.
#[derive(Debug, Clone, Default, PartialEq)]
pub struct CustomFilters {
    clauses: Vec<(String, String, FilterValue)>,
}

impl CustomFilters {
    /// No filters.
    pub fn new() -> Self {
        Self::default()
    }

    /// A filter with any operator, as written inside the second brackets: for an operator this crate has no method
    /// for yet.
    pub fn filter(mut self, field: impl Into<String>, operator: impl Into<String>, value: impl Into<FilterValue>) -> Self {
        let (field, operator, value) = (field.into(), operator.into(), value.into());
        match self.clauses.iter_mut().find(|(f, o, _)| *f == field && *o == operator) {
            Some(c) => c.2 = value,
            None => self.clauses.push((field, operator, value)),
        }
        self
    }

    /// Equal to the value; on a list field, the list contains it.
    pub fn eq(self, field: impl Into<String>, value: impl Into<FilterValue>) -> Self {
        self.filter(field, "eq", value)
    }

    /// Not equal to the value.
    pub fn ne(self, field: impl Into<String>, value: impl Into<FilterValue>) -> Self {
        self.filter(field, "ne", value)
    }

    /// Equal to one of the values (a list, or comma-separated text); on a list field, the list contains one of them.
    pub fn r#in(self, field: impl Into<String>, values: impl Into<FilterValue>) -> Self {
        self.filter(field, "in", values)
    }

    /// Less than the value.
    pub fn lt(self, field: impl Into<String>, value: impl Into<FilterValue>) -> Self {
        self.filter(field, "lt", value)
    }

    /// Less than or equal to the value.
    pub fn lte(self, field: impl Into<String>, value: impl Into<FilterValue>) -> Self {
        self.filter(field, "lte", value)
    }

    /// Greater than the value.
    pub fn gt(self, field: impl Into<String>, value: impl Into<FilterValue>) -> Self {
        self.filter(field, "gt", value)
    }

    /// Greater than or equal to the value.
    pub fn gte(self, field: impl Into<String>, value: impl Into<FilterValue>) -> Self {
        self.filter(field, "gte", value)
    }

    /// Starts with the value.
    pub fn starts_with(self, field: impl Into<String>, value: impl Into<FilterValue>) -> Self {
        self.filter(field, "startsWith", value)
    }

    /// The field has a value (`true`) or has none (`false`).
    pub fn exists(self, field: impl Into<String>, value: bool) -> Self {
        self.filter(field, "exists", value)
    }

    /// The filters, in order: field, operator and value.
    pub fn iter(&self) -> impl Iterator<Item = (&str, &str, &FilterValue)> {
        self.clauses.iter().map(|(f, o, v)| (f.as_str(), o.as_str(), v))
    }

    /// How many filters there are.
    pub fn len(&self) -> usize {
        self.clauses.len()
    }

    /// Whether there are none.
    pub fn is_empty(&self) -> bool {
        self.clauses.is_empty()
    }
}

/// What generated code hands the runtime for a call with custom filters: the filters, the operation that reads
/// their rules, and that read's path with its labels filled from the call.
#[derive(Debug, Clone)]
pub struct FilterCall {
    pub(crate) rules: &'static Operation,
    pub(crate) rules_path: String,
    pub(crate) filters: CustomFilters,
}

// ------------------------------------------------------------------ the text rules (PROTOCOL.md 18)

/// The characters JavaScript's `String.prototype.trim` removes, and no others.
fn is_trimmed(c: char) -> bool {
    matches!(
        c,
        '\u{0009}'..='\u{000D}'
            | '\u{0020}'
            | '\u{00A0}'
            | '\u{1680}'
            | '\u{2000}'..='\u{200A}'
            | '\u{2028}'
            | '\u{2029}'
            | '\u{202F}'
            | '\u{205F}'
            | '\u{3000}'
            | '\u{FEFF}'
    )
}

/// Trims as JavaScript's `String.prototype.trim` does.
pub(crate) fn trim(s: &str) -> &str {
    s.trim_matches(is_trimmed)
}

/// Lowercases for a comparison without regard to letter case.
pub(crate) fn lower(s: &str) -> String {
    s.to_lowercase()
}

/// Whether the text holds a letter outside ASCII, where languages lowercase differently. A letter is a character of a
/// Unicode letter category (L*), as the other SDKs count one; `char::is_alphabetic` also takes letter numbers such as
/// `Ⅻ` and other alphabetic marks.
fn has_non_ascii_letter(s: &str) -> bool {
    static LETTER: OnceLock<regex::Regex> = OnceLock::new();
    let letter = LETTER.get_or_init(|| regex::Regex::new(r"\p{L}").expect("the letter class"));
    s.chars().any(|c| !c.is_ascii() && letter.is_match(c.encode_utf8(&mut [0; 4])))
}

/// A number as sent: the shortest decimal that reads back as the same `f64`, never with an exponent.
pub(crate) fn number(v: f64) -> String {
    if v == 0.0 {
        return "0".to_owned();
    }
    // Rust's Display for f64 is the shortest round-trip form, written out in full.
    v.to_string()
}

/// The value as sent, or `None` when it holds a number that is not finite. A list is comma-joined, a list inside it
/// flattened, as the other SDKs flatten one.
pub(crate) fn serialise(v: &FilterValue) -> Option<String> {
    let mut parts = Vec::new();
    leaves(v, &mut parts)?;
    Some(parts.join(","))
}

/// Appends the text of each value that is not a list, a list inside a list flattened; `None` for a number that is
/// not finite.
fn leaves(v: &FilterValue, out: &mut Vec<String>) -> Option<()> {
    match v {
        FilterValue::Text(s) => out.push(s.clone()),
        FilterValue::Bool(b) => out.push(b.to_string()),
        FilterValue::Number(n) => out.push(n.is_finite().then(|| number(*n))?),
        FilterValue::Integer(n) => out.push(n.to_string()),
        FilterValue::List(items) => {
            for item in items {
                leaves(item, out)?;
            }
        }
    }
    Some(())
}

fn holds_number(v: &FilterValue) -> bool {
    match v {
        FilterValue::Number(_) | FilterValue::Integer(_) => true,
        FilterValue::List(items) => items.iter().any(holds_number),
        _ => false,
    }
}

// ------------------------------------------------------------------ the rules

/// The filter rules an operation's rules read returns (the model's `FilterRules`). Unknown members are ignored; a
/// member of the wrong type (an allowed value that is not text), a field without its operators (missing or null: the
/// model requires them), or an empty pattern or separator (the model's length is at least 1) makes the body not the
/// rules. An empty operators list is read: that field takes no operator.
#[derive(Debug, Deserialize)]
pub(crate) struct FilterRules {
    pub(crate) fields: Vec<FieldRule>,
    /// Each pattern compiled once, while these rules are kept; `None` for one this engine can't read.
    #[serde(skip)]
    compiled: Mutex<HashMap<String, Option<regex::Regex>>>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct FieldRule {
    pub(crate) key: String,
    #[serde(default)]
    pub(crate) custom: Option<bool>,
    pub(crate) operators: Vec<OperatorRule>,
    #[serde(default)]
    pub(crate) value_format: Option<String>,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct OperatorRule {
    pub(crate) operator: String,
    #[serde(default)]
    pub(crate) allowed_values: Option<Vec<String>>,
    #[serde(default, deserialize_with = "not_empty")]
    pub(crate) pattern: Option<String>,
    #[serde(default, deserialize_with = "not_empty")]
    pub(crate) separator: Option<String>,
    #[serde(default)]
    pub(crate) exact: Option<bool>,
}

/// Text of at least one character, or null: an empty pattern or separator makes the body not the rules.
fn not_empty<'de, D>(d: D) -> Result<Option<String>, D::Error>
where
    D: serde::Deserializer<'de>,
{
    match Option::<String>::deserialize(d)? {
        Some(s) if s.is_empty() => Err(serde::de::Error::invalid_length(0, &"text of at least one character")),
        other => Ok(other),
    }
}

fn ticked(items: impl IntoIterator<Item = impl AsRef<str>>) -> String {
    items
        .into_iter()
        .map(|s| format!("`{}`", s.as_ref()))
        .collect::<Vec<_>>()
        .join(", ")
}

fn problem(field: &str, op: &str, code: &str, detail: String) -> FieldError {
    FieldError {
        pointer: None,
        parameter: Some(format!("filter[{field}][{op}]")),
        code: code.to_owned(),
        detail: Some(detail),
    }
}

fn compile(pattern: &str) -> Option<regex::Regex> {
    regex::Regex::new(&format!(r"\A(?:{pattern})\z")).ok()
}

/// Whether `part` matches the whole pattern. A pattern this engine can't read matches: the server decides.
fn whole_match(rules: &FilterRules, pattern: &str, part: &str) -> bool {
    let mut compiled = rules.compiled.lock().expect("compiled patterns lock");
    match compiled.entry(pattern.to_owned()).or_insert_with(|| compile(pattern)) {
        Some(re) => re.is_match(part),
        None => true,
    }
}

/// Checks one filter against its operator's rule; `None` when it passes.
fn check_value(rules: &FilterRules, field: &str, op: &str, rule: &OperatorRule, text: &str) -> Option<String> {
    let exact = rule.exact == Some(true);
    let fo = format!("{field}[{op}]");
    let text = if exact { text } else { trim(text) };
    let parts: Vec<&str> = match rule.separator.as_deref() {
        Some(sep) => {
            let parts: Vec<&str> = text
                .split(sep)
                .map(|p| if exact { p } else { trim(p) })
                .filter(|p| !trim(p).is_empty())
                .collect();
            if parts.is_empty() {
                return Some(format!("`{fo}` needs at least one value."));
            }
            parts
        }
        _ => vec![text],
    };
    for part in parts {
        let mut ok = false;
        if let Some(allowed) = &rule.allowed_values {
            ok = if exact {
                allowed.iter().any(|a| a == part)
            } else {
                let p = lower(part);
                allowed.iter().any(|a| lower(a) == p)
            };
            if !ok && !exact && (has_non_ascii_letter(part) || allowed.iter().any(|a| has_non_ascii_letter(a))) {
                ok = true;
            }
        }
        if !ok {
            if let Some(pattern) = &rule.pattern {
                ok = whole_match(rules, pattern, part);
            }
        }
        if rule.allowed_values.is_none() && rule.pattern.is_none() {
            ok = !part.is_empty();
        }
        if !ok {
            return Some(match (&rule.allowed_values, &rule.pattern) {
                (Some(allowed), _) => format!("`{fo}` takes one of {}; it is `{part}`.", ticked(allowed)),
                (None, Some(pattern)) => format!("`{fo}` must match `{pattern}`; it is `{part}`."),
                (None, None) => format!("`{fo}` needs a value."),
            });
        }
    }
    None
}

/// The filters the rules refuse, one field error each, in order.
pub(crate) fn check(rules: &FilterRules, filters: &CustomFilters) -> Vec<FieldError> {
    let mut problems = Vec::new();
    for (field, op, value) in filters.iter() {
        let Some(f) = rules.fields.iter().find(|f| f.key == field && f.custom == Some(true)) else {
            problems.push(problem(
                field,
                op,
                "UNKNOWN_FILTER",
                format!("`{field}` is not a custom filter this operation accepts."),
            ));
            continue;
        };
        let Some(rule) = f.operators.iter().find(|o| o.operator == op) else {
            let ops = ticked(f.operators.iter().map(|o| o.operator.as_str()));
            problems.push(problem(
                field,
                op,
                "UNKNOWN_FILTER",
                format!("`{field}` does not take the `{op}` operator; it takes {ops}."),
            ));
            continue;
        };
        if f.value_format.as_deref() == Some("version") && holds_number(value) {
            problems.push(problem(
                field,
                op,
                "INVALID_FILTER_VALUE",
                format!("`{field}` is a version: write it as text, for example \"5.120\", because a number loses its trailing zeros."),
            ));
            continue;
        }
        // Non-finite numbers were refused before the rules were read.
        let text = serialise(value).unwrap_or_default();
        if let Some(detail) = check_value(rules, field, op, rule, &text) {
            problems.push(problem(field, op, "INVALID_FILTER_VALUE", detail));
        }
    }
    problems
}

/// Filters holding a number that is not finite: refused before the rules are read.
pub(crate) fn not_finite(filters: &CustomFilters) -> Vec<FieldError> {
    filters
        .iter()
        .filter(|(_, _, v)| serialise(v).is_none())
        .map(|(f, o, _)| problem(f, o, "INVALID_FILTER_VALUE", format!("`{f}[{o}]` is not a finite number.")))
        .collect()
}

/// The refusal: the operation's 400 (the generated crate's validation variant), status 0, nothing sent.
pub(crate) fn refusal(problems: Vec<FieldError>) -> Error {
    let first = problems[0].code.clone();
    let code = if problems.iter().all(|p| p.code == first) {
        first
    } else {
        "VALIDATION_FAILED".to_owned()
    };
    let detail = if problems.len() == 1 {
        problems[0].detail.clone().unwrap_or_default()
    } else {
        let all: Vec<String> = problems.iter().filter_map(|p| p.detail.clone()).collect();
        format!("{} filters are not valid. {}", problems.len(), all.join(" "))
    };
    Error::Invalid(Box::new(ApiError {
        code,
        title: Some("The request is not valid".to_owned()),
        detail: Some(detail),
        errors: problems,
        ..ApiError::default()
    }))
}

/// The query parameters the filters are sent as, in order.
pub(crate) fn query(filters: &CustomFilters) -> Vec<(String, String)> {
    filters
        .iter()
        .map(|(f, o, v)| (format!("filter[{f}][{o}]"), serialise(v).unwrap_or_default()))
        .collect()
}

// ------------------------------------------------------------------ the cache

type Shared = Arc<OnceCell<Option<Arc<FilterRules>>>>;

enum Entry {
    Ready(Arc<FilterRules>, Instant),
    Reading(Shared),
}

/// Rules read per client, by rules path, for five minutes. Concurrent calls share one read; a failed read is not kept.
#[derive(Default)]
pub(crate) struct RulesCache {
    entries: Mutex<HashMap<String, Entry>>,
    /// How far tests move this cache's clock forward.
    #[cfg(test)]
    pub(crate) skew: Mutex<Duration>,
}

impl RulesCache {
    fn now(&self) -> Instant {
        #[cfg(test)]
        return Instant::now() + *self.skew.lock().expect("skew lock"); // timers: moved forward by `skew`, never waited on
        #[cfg(not(test))]
        Instant::now() // timers: the cache's own clock, not a test's; tests move it forward with `skew` instead of waiting
    }

    /// The rules for `path`, and whether they came from the cache (read by an earlier call). `read` reads them;
    /// `None` is "can't be read".
    pub(crate) async fn get<F, Fut>(&self, path: &str, read: F) -> (Option<Arc<FilterRules>>, bool)
    where
        F: FnOnce() -> Fut,
        Fut: std::future::Future<Output = Option<FilterRules>>,
    {
        let shared = {
            let mut entries = self.entries.lock().expect("filter rules lock");
            match entries.get(path) {
                Some(Entry::Ready(rules, at)) if self.now().duration_since(*at) < RULES_TTL => return (Some(rules.clone()), true),
                Some(Entry::Reading(shared)) => shared.clone(),
                _ => {
                    let shared: Shared = Arc::new(OnceCell::new());
                    entries.insert(path.to_owned(), Entry::Reading(shared.clone()));
                    shared
                }
            }
        };
        let mine = shared.clone();
        let rules = shared
            .get_or_init(|| async move {
                let rules = read().await.map(Arc::new);
                let mut entries = self.entries.lock().expect("filter rules lock");
                // Only this read's own entry: a re-read may have replaced it meanwhile.
                if matches!(entries.get(path), Some(Entry::Reading(s)) if Arc::ptr_eq(s, &mine)) {
                    match &rules {
                        Some(r) => self.keep(&mut entries, path, r.clone()),
                        None => {
                            entries.remove(path);
                        }
                    }
                }
                rules
            })
            .await;
        (rules.clone(), false)
    }

    /// Keeps rules read again before a refusal, replacing whatever the entry held.
    pub(crate) fn replace(&self, path: &str, rules: Arc<FilterRules>) {
        let mut entries = self.entries.lock().expect("filter rules lock");
        self.keep(&mut entries, path, rules);
    }

    /// Keeps `rules` for `path`, first dropping every entry that has expired, so a client that reads the rules of many
    /// paths doesn't keep them all. An entry whose read is in flight is left alone.
    fn keep(&self, entries: &mut HashMap<String, Entry>, path: &str, rules: Arc<FilterRules>) {
        let now = self.now();
        entries.retain(|_, e| !matches!(e, Entry::Ready(_, at) if now.duration_since(*at) >= RULES_TTL));
        entries.insert(path.to_owned(), Entry::Ready(rules, now));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::Value;

    const VECTORS: &str = include_str!("../../../testdata/filter-checks.json");

    fn value(v: &Value) -> FilterValue {
        match v {
            Value::String(s) => FilterValue::Text(s.clone()),
            Value::Bool(b) => FilterValue::Bool(*b),
            Value::Number(n) => match (n.as_i64(), n.as_u64()) {
                (Some(i), _) => FilterValue::from(i),
                (_, Some(u)) => FilterValue::from(u),
                _ => FilterValue::Number(n.as_f64().expect("a number")),
            },
            // A null item is left out of a list in the other SDKs; a Rust value can't be null.
            Value::Array(a) => FilterValue::List(a.iter().filter(|v| !v.is_null()).map(value).collect()),
            other => panic!("not a filter value: {other}"),
        }
    }

    #[test]
    fn every_shared_vector() {
        let all: Value = serde_json::from_str(VECTORS).expect("vectors");
        let rules: FilterRules = serde_json::from_value(all["rules"].clone()).expect("rules");
        let cases = all["cases"].as_array().expect("cases");
        assert!(cases.len() >= 40);
        for case in cases {
            let name = case["name"].as_str().unwrap();
            let mut filters = CustomFilters::new();
            for c in case["filters"].as_array().unwrap() {
                // A null value leaves its clause out in the other SDKs; a Rust value can't be null.
                if !c[2].is_null() {
                    filters = filters.filter(c[0].as_str().unwrap(), c[1].as_str().unwrap(), value(&c[2]));
                }
            }
            let mut problems = not_finite(&filters);
            if problems.is_empty() {
                problems = check(&rules, &filters);
            }
            if let Some(sent) = case.get("sent") {
                assert!(problems.is_empty(), "{name}: refused {problems:?}");
                let want: Vec<(String, String)> = serde_json::from_value(sent.clone()).unwrap();
                assert_eq!(query(&filters), want, "{name}");
                continue;
            }
            assert!(!problems.is_empty(), "{name}: not refused");
            let refused = &case["refused"];
            let Error::Invalid(e) = refusal(problems) else {
                panic!("{name}: not Invalid")
            };
            assert_eq!(e.status, 0, "{name}");
            assert_eq!(e.code, refused["code"].as_str().unwrap(), "{name}");
            assert_eq!(e.detail.as_deref(), refused["detail"].as_str(), "{name}");
            let errors = refused["errors"].as_array().unwrap();
            assert_eq!(e.errors.len(), errors.len(), "{name}");
            for (got, want) in e.errors.iter().zip(errors) {
                assert_eq!(got.parameter.as_deref(), want["parameter"].as_str(), "{name}");
                assert_eq!(got.code, want["code"].as_str().unwrap(), "{name}");
                assert_eq!(got.detail.as_deref(), want["detail"].as_str(), "{name}");
            }
        }
    }

    /// Rules that are not well-formed can't be read: the whole check is skipped and every filter is sent.
    #[test]
    fn unreadable_rules_vectors() {
        let all: Value = serde_json::from_str(VECTORS).expect("vectors");
        let cases = all["unreadableRules"].as_array().expect("unreadableRules");
        assert!(!cases.is_empty());
        for case in cases {
            let name = case["name"].as_str().unwrap();
            let body = serde_json::to_vec(&case["rules"]).unwrap();
            assert!(serde_json::from_slice::<FilterRules>(&body).is_err(), "{name}: read as rules");
            let mut filters = CustomFilters::new();
            for c in case["filters"].as_array().unwrap() {
                filters = filters.filter(c[0].as_str().unwrap(), c[1].as_str().unwrap(), value(&c[2]));
            }
            let want: Vec<(String, String)> = serde_json::from_value(case["sent"].clone()).unwrap();
            assert_eq!(query(&filters), want, "{name}");
        }
    }

    #[test]
    fn whole_numbers_are_sent_exactly() {
        assert_eq!(
            serialise(&FilterValue::from(9_007_199_254_740_993i64)).as_deref(),
            Some("9007199254740993")
        );
        assert_eq!(serialise(&FilterValue::from(u64::MAX)).as_deref(), Some("18446744073709551615"));
        assert_eq!(serialise(&FilterValue::from(i64::MIN)).as_deref(), Some("-9223372036854775808"));
        assert_eq!(serialise(&FilterValue::from(vec![1u64, 2])).as_deref(), Some("1,2"));
        assert!(holds_number(&FilterValue::from(5)));
    }

    #[test]
    fn a_letter_is_a_unicode_letter_category() {
        assert!(has_non_ascii_letter("οδος"));
        assert!(has_non_ascii_letter("ǅ")); // Lt
        assert!(!has_non_ascii_letter("\u{216B}")); // Ⅻ, a letter number (Nl), which char::is_alphabetic counts
        assert!(!has_non_ascii_letter("\u{0345}")); // a combining mark that is alphabetic, not a letter
        assert!(!has_non_ascii_letter("road"));
    }

    #[test]
    fn patterns_are_compiled_once_per_rules() {
        let rules: FilterRules = serde_json::from_str(r#"{"fields":[]}"#).unwrap();
        assert!(whole_match(&rules, "^[0-9]+$", "5"));
        assert!(!whole_match(&rules, "^[0-9]+$", "x"));
        assert_eq!(rules.compiled.lock().unwrap().len(), 1);
    }

    /// Keeping rules drops the entries of other paths that have expired, and leaves alone those still fresh and a read
    /// still in flight.
    #[tokio::test]
    async fn keeping_rules_drops_expired_entries() {
        let cache = RulesCache::default();
        let rules = || Arc::new(serde_json::from_str::<FilterRules>(r#"{"fields":[]}"#).unwrap());
        cache.replace("/old", rules());
        *cache.skew.lock().unwrap() += Duration::from_secs(200);
        cache.replace("/fresh", rules());
        cache
            .entries
            .lock()
            .unwrap()
            .insert("/flying".to_owned(), Entry::Reading(Arc::new(OnceCell::new())));
        *cache.skew.lock().unwrap() += Duration::from_secs(100); // /old is five minutes old; /fresh is not
        let (got, cached) = cache
            .get("/new", || async {
                Some(serde_json::from_str::<FilterRules>(r#"{"fields":[]}"#).unwrap())
            })
            .await;
        assert!(got.is_some() && !cached);
        let entries = cache.entries.lock().unwrap();
        let mut keys: Vec<&str> = entries.keys().map(String::as_str).collect();
        keys.sort();
        assert_eq!(keys, ["/flying", "/fresh", "/new"]);
        assert!(matches!(entries.get("/flying"), Some(Entry::Reading(_))));
    }

    /// A first read that ends after a re-read has replaced the entry keeps its rules for its own call only.
    #[tokio::test]
    async fn a_late_first_read_does_not_overwrite_a_reread() {
        let cache = RulesCache::default();
        let older = || serde_json::from_str::<FilterRules>(r#"{"fields":[]}"#).unwrap();
        let newer =
            Arc::new(serde_json::from_str::<FilterRules>(r#"{"fields":[{"key":"metadata.b","custom":true,"operators":[]}]}"#).unwrap());
        let (started_tx, started_rx) = tokio::sync::oneshot::channel::<()>();
        let (release_tx, release_rx) = tokio::sync::oneshot::channel::<()>();
        let first = cache.get("/r", || async move {
            started_tx.send(()).unwrap();
            release_rx.await.unwrap();
            Some(older())
        });
        let rest = async {
            started_rx.await.unwrap();
            cache.replace("/r", newer.clone());
            release_tx.send(()).unwrap();
        };
        let ((rules, cached), ()) = tokio::join!(first, rest);
        assert!(!cached);
        assert!(rules.unwrap().fields.is_empty(), "the call that read them keeps its own rules");
        let (kept, cached) = cache.get("/r", || async { None }).await;
        assert!(cached);
        assert!(Arc::ptr_eq(&kept.unwrap(), &newer));
    }

    #[test]
    fn trimming_is_javascripts_set() {
        assert_eq!(trim("\u{FEFF}guide"), "guide");
        assert_eq!(trim("\u{0085}guide"), "\u{0085}guide");
        assert_eq!(trim("\u{180E}guide"), "\u{180E}guide");
        assert_eq!(trim("\u{200B}guide"), "\u{200B}guide");
        assert_eq!(
            trim("\u{3000} \t\n\r\u{000B}\u{000C}\u{00A0}\u{2028}\u{2029}guide\u{202F}\u{205F}\u{1680}\u{2000}\u{200A}"),
            "guide"
        );
    }

    #[test]
    fn letter_case_outside_ascii_is_left_to_the_server() {
        let rules: FilterRules = serde_json::from_str(r#"{"fields":[]}"#).unwrap();
        let rule = OperatorRule {
            operator: "eq".into(),
            allowed_values: Some(vec!["οδος".into()]),
            pattern: None,
            separator: None,
            exact: None,
        };
        assert_eq!(check_value(&rules, "metadata.road", "eq", &rule, "ΟΔΟΣ"), None);
        // Only where a letter outside ASCII is involved: ASCII on both sides is still checked.
        let ascii = OperatorRule {
            allowed_values: Some(vec!["road".into()]),
            ..rule
        };
        assert_eq!(check_value(&rules, "metadata.road", "eq", &ascii, "Road"), None);
        assert!(check_value(&rules, "metadata.road", "eq", &ascii, "street").is_some());
    }

    #[test]
    fn a_pattern_matches_the_whole_value() {
        let rules: FilterRules = serde_json::from_str(r#"{"fields":[]}"#).unwrap();
        // The pattern alone: a check that isn't exact trims "5\n" to "5" before it gets here, so it passes there.
        assert!(!whole_match(&rules, "^[0-9]+$", "5\n"));
        assert!(!whole_match(&rules, "[0-9]+", "5x"));
        assert!(whole_match(&rules, "^[0-9]+$", "5"));
        // A pattern the engine can't read passes: the server decides.
        assert!(whole_match(&rules, "^(?<=a)b$", "b"));
        assert!(whole_match(&rules, "^[z-a]$", "q"));
    }

    #[test]
    fn numbers_are_written_in_full() {
        assert_eq!(number(5.12), "5.12");
        assert_eq!(number(3.0), "3");
        assert_eq!(number(-0.0), "0");
        assert_eq!(number(1e21), "1000000000000000000000");
        assert_eq!(number(1e-7), "0.0000001");
        assert_eq!(serialise(&FilterValue::from(0.1f32)).as_deref(), Some("0.1"));
        assert_eq!(serialise(&FilterValue::from(f64::NAN)), None);
    }

    #[test]
    fn a_number_that_is_not_finite_is_refused() {
        let filters = CustomFilters::new().gt("metadata.pages", f64::INFINITY);
        let problems = not_finite(&filters);
        assert_eq!(problems.len(), 1);
        assert_eq!(problems[0].code, "INVALID_FILTER_VALUE");
        assert_eq!(problems[0].detail.as_deref(), Some("`metadata.pages[gt]` is not a finite number."));
    }

    #[test]
    fn the_builder_keeps_order_and_replaces_in_place() {
        let f = CustomFilters::new()
            .eq("metadata.a", "1")
            .r#in("metadata.b", ["x", "y"])
            .starts_with("metadata.c", "z")
            .exists("metadata.d", true)
            .eq("metadata.a", 2);
        assert_eq!(
            query(&f),
            vec![
                ("filter[metadata.a][eq]".to_owned(), "2".to_owned()),
                ("filter[metadata.b][in]".to_owned(), "x,y".to_owned()),
                ("filter[metadata.c][startsWith]".to_owned(), "z".to_owned()),
                ("filter[metadata.d][exists]".to_owned(), "true".to_owned()),
            ]
        );
    }
}

/// The check as calls make it, against a local server.
#[cfg(test)]
mod client_tests {
    use std::sync::{Arc, Mutex};
    use std::time::Duration;

    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    use tokio::net::TcpListener;

    use super::CustomFilters;
    use crate::error::Error;
    use crate::request::{CallOptions, Operation, Request};
    use crate::{Auth, Client, ClientBuilder, SdkInfo};

    static SEARCH: Operation = Operation {
        name: "SearchThing",
        method: "GET",
        since: None,
        retry_safe: true,
        sse: false,
        idempotency_header: None,
        if_match_required: false,
        retryable: &[],
        ranges: &[],
    };

    static RULES: Operation = Operation {
        name: "GetThingFilterRules",
        method: "GET",
        since: None,
        retry_safe: true,
        sse: false,
        idempotency_header: None,
        if_match_required: false,
        retryable: &[],
        ranges: &[],
    };

    const RULES_PATH: &str = "/v3/things/t1/filter-rules";

    fn rules_body(fields: &[&str]) -> String {
        let fields: Vec<String> = fields
            .iter()
            .map(|f| format!(r#"{{"key":"{f}","custom":true,"type":"text","operators":[{{"operator":"eq","allowedValues":["guide"]}}]}}"#))
            .collect();
        format!(r#"{{"fields":[{}],"later":true}}"#, fields.join(","))
    }

    /// A server that answers the rules read with `rules` (status and body, changeable) and anything else with `{}`,
    /// recording each request's target.
    struct Server {
        client: Client,
        rules: Arc<Mutex<(u16, String)>>,
        seen: Arc<Mutex<Vec<String>>>,
    }

    impl Server {
        async fn start(status: u16, body: String) -> Server {
            let listener = TcpListener::bind("127.0.0.1:0").await.expect("bind");
            let addr = listener.local_addr().expect("address");
            let rules = Arc::new(Mutex::new((status, body)));
            let seen = Arc::new(Mutex::new(Vec::new()));
            let (r, s) = (rules.clone(), seen.clone());
            tokio::spawn(async move {
                loop {
                    let Ok((mut sock, _)) = listener.accept().await else { return };
                    let (r, s) = (r.clone(), s.clone());
                    tokio::spawn(async move {
                        let mut buf = Vec::new();
                        let mut chunk = [0u8; 1024];
                        while !buf.windows(4).any(|w| w == b"\r\n\r\n") {
                            match sock.read(&mut chunk).await {
                                Ok(0) | Err(_) => return,
                                Ok(n) => buf.extend_from_slice(&chunk[..n]),
                            }
                        }
                        let head = String::from_utf8_lossy(&buf).to_string();
                        let target = head.split(' ').nth(1).unwrap_or_default().to_owned();
                        s.lock().unwrap().push(target.clone());
                        let (status, body) = if target == RULES_PATH {
                            r.lock().unwrap().clone()
                        } else {
                            (200, "{}".to_owned())
                        };
                        let reply = format!(
                            "HTTP/1.1 {status} X\r\ncontent-type: application/json\r\ncontent-length: {}\r\nconnection: close\r\n\r\n{body}",
                            body.len()
                        );
                        let _ = sock.write_all(reply.as_bytes()).await;
                    });
                }
            });
            let sdk = SdkInfo {
                version: "0.0.0",
                model_version: "0.0.0",
                error_shapes: &[],
            };
            let client = ClientBuilder::new(sdk, "acme.caitlyn.ai", Auth::token("cait-pat-test"))
                .endpoint(format!("http://{addr}"))
                .build()
                .expect("client");
            Server { client, rules, seen }
        }

        async fn call(&self, filters: CustomFilters) -> Result<(), Error> {
            let mut req = Request::new("/v3/things/t1/search");
            req.query("q", "leave");
            req.custom_filters(&RULES, RULES_PATH, &filters);
            self.client.send(&SEARCH, req, &CallOptions::default()).await.map(|_| ())
        }

        fn reads(&self) -> usize {
            self.seen.lock().unwrap().iter().filter(|t| *t == RULES_PATH).count()
        }

        fn searches(&self) -> Vec<String> {
            self.seen.lock().unwrap().iter().filter(|t| *t != RULES_PATH).cloned().collect()
        }

        fn serve(&self, status: u16, body: String) {
            *self.rules.lock().unwrap() = (status, body);
        }

        fn later(&self, by: Duration) {
            *self.client.filter_rules_cache().skew.lock().unwrap() += by;
        }
    }

    fn guide(field: &str) -> CustomFilters {
        CustomFilters::new().eq(field, "guide")
    }

    #[tokio::test]
    async fn the_filters_are_sent_after_the_other_parameters() {
        let s = Server::start(200, rules_body(&["metadata.pageType"])).await;
        s.call(guide("metadata.pageType")).await.expect("sent");
        assert_eq!(
            s.searches(),
            vec!["/v3/things/t1/search?q=leave&filter%5Bmetadata.pageType%5D%5Beq%5D=guide".to_owned()]
        );
    }

    #[tokio::test]
    async fn concurrent_calls_share_one_rules_read() {
        let s = Server::start(200, rules_body(&["metadata.pageType"])).await;
        let (a, b) = tokio::join!(s.call(guide("metadata.pageType")), s.call(guide("metadata.pageType")));
        a.expect("first");
        b.expect("second");
        assert_eq!(s.reads(), 1);
        assert_eq!(s.searches().len(), 2);
    }

    #[tokio::test]
    async fn rules_are_kept_for_five_minutes() {
        let s = Server::start(200, rules_body(&["metadata.pageType"])).await;
        s.call(guide("metadata.pageType")).await.expect("first");
        s.later(Duration::from_secs(299));
        s.call(guide("metadata.pageType")).await.expect("within five minutes");
        assert_eq!(s.reads(), 1);
        s.later(Duration::from_secs(2));
        s.call(guide("metadata.pageType")).await.expect("after five minutes");
        assert_eq!(s.reads(), 2);
    }

    #[tokio::test]
    async fn a_refusal_on_cached_rules_reads_them_again_and_keeps_the_new_ones() {
        let s = Server::start(200, rules_body(&["metadata.pageType"])).await;
        s.call(guide("metadata.pageType")).await.expect("first");
        // A field added after the first read.
        s.serve(200, rules_body(&["metadata.pageType", "metadata.audience"]));
        s.call(guide("metadata.audience")).await.expect("accepted after reading again");
        assert_eq!(s.reads(), 2);
        // The new rules replaced the entry: the next call reads nothing.
        s.call(guide("metadata.audience")).await.expect("from the new entry");
        assert_eq!(s.reads(), 2);
        assert_eq!(s.searches().len(), 3);
    }

    #[tokio::test]
    async fn a_refusal_is_the_400_class_with_status_0_and_nothing_is_sent() {
        let s = Server::start(200, rules_body(&["metadata.pageType"])).await;
        // Read by this call: refused without reading again.
        let Err(Error::Invalid(e)) = s.call(guide("metadata.nope")).await else {
            panic!("not refused")
        };
        assert_eq!(s.reads(), 1);
        assert_eq!((e.status, e.code.as_str()), (0, "UNKNOWN_FILTER"));
        assert_eq!(e.errors.len(), 1);
        assert_eq!(e.errors[0].parameter.as_deref(), Some("filter[metadata.nope][eq]"));
        assert_eq!(e.errors[0].code, "UNKNOWN_FILTER");
        // From the cache: read once more, still refused.
        let Err(Error::Invalid(_)) = s.call(guide("metadata.nope")).await else {
            panic!("not refused")
        };
        assert_eq!(s.reads(), 2);
        assert!(s.searches().is_empty());
    }

    #[tokio::test]
    async fn rules_that_cannot_be_read_skip_the_check_and_are_not_kept() {
        for (status, body) in [(403, "{}".to_owned()), (404, "{}".to_owned()), (200, r#"{"rules":[]}"#.to_owned())] {
            let s = Server::start(status, body).await;
            s.call(guide("metadata.nope")).await.expect("sent unchecked");
            s.call(guide("metadata.nope")).await.expect("sent unchecked again");
            assert_eq!(s.reads(), 2, "{status}");
            assert_eq!(s.searches().len(), 2, "{status}");
        }
    }

    #[tokio::test]
    async fn no_filters_read_nothing() {
        let s = Server::start(200, rules_body(&[])).await;
        s.call(CustomFilters::new()).await.expect("sent");
        assert_eq!(s.reads(), 0);
        assert_eq!(s.searches(), vec!["/v3/things/t1/search?q=leave".to_owned()]);
    }
}
