//! Errors (PROTOCOL.md section 6). The generated crate wraps [`Error`] in its own enum, with one variant per
//! modelled error shape, chosen by HTTP status; this module holds what every variant carries.

use std::fmt;

use http::HeaderMap;
use serde::Deserialize;
use serde_json::Value;

/// Everything the runtime can fail with. The generated crate's `Error` maps [`Error::Api`] to its typed
/// variants by status and keeps the rest as they are.
#[derive(Debug)]
#[non_exhaustive]
pub enum Error {
    /// An RFC 9457 problem from Caitlyn, or one the SDK raised itself (`status` 0: `STREAM_LOST`,
    /// `NO_FINAL_EVENT`, `UPLOAD_PUT_FAILED`).
    Api(Box<ApiError>),
    /// No response arrived (the connection was refused or reset, DNS or TLS failed, or a timeout passed before the
    /// headers), or the connection failed while the body was read, after any retries (PROTOCOL.md 6.5).
    Connection(ConnectionError),
    /// An operation, or a member the caller set, is newer than the server. Nothing was sent.
    NotSupportedByServer(NotSupportedByServer),
    /// A required input is missing. Nothing was sent.
    Input(InputError),
    /// Signing in failed: the token endpoint refused, or the identity it exchanges could not be had.
    Auth(AuthError),
    /// The call's cancellation token fired.
    Cancelled,
    /// A cancelled call that carries what it had done so far: a `sync`'s report (the generated crate's
    /// `SyncReport`), read with the generated error's `report()`.
    CancelledWith(Partial),
    /// A problem the SDK raised itself that also carries what the call had done (a declined `sync` confirm: `CANCELLED`,
    /// status 0, with the report so far).
    ApiWith(Box<ApiError>, Partial),
    /// A wait's time limit passed (PROTOCOL.md 16): status 0, code `WAIT_TIMEOUT`. The watch it was reading is closed.
    WaitTimeout,
    /// A request refused before sending, with its field errors and status 0: a value outside its member's `@range`
    /// (PROTOCOL.md 3), `VALIDATION_FAILED`; or a custom filter its rules refuse (PROTOCOL.md 18), `UNKNOWN_FILTER`,
    /// `INVALID_FILTER_VALUE`, or `VALIDATION_FAILED` when both. The generated crate raises it as its 400 variant, as
    /// the server's refusal would be.
    Invalid(Box<ApiError>),
}

impl Error {
    /// The problem details, for an [`Error::Api`].
    pub fn api(&self) -> Option<&ApiError> {
        match self {
            Error::Api(e) | Error::ApiWith(e, _) | Error::Invalid(e) => Some(e),
            _ => None,
        }
    }

    /// The HTTP status of a problem, and 0 for a connection error or a problem the SDK raised itself.
    pub fn status(&self) -> Option<u16> {
        match self {
            Error::Api(e) | Error::ApiWith(e, _) | Error::Invalid(e) => Some(e.status),
            Error::Connection(_) | Error::WaitTimeout => Some(0),
            _ => None,
        }
    }

    /// The stable code of a problem (`NOT_FOUND`), or `CONNECTION_ERROR`.
    pub fn code(&self) -> Option<&str> {
        match self {
            Error::Api(e) | Error::ApiWith(e, _) | Error::Invalid(e) => Some(&e.code),
            Error::Connection(_) => Some(CONNECTION_ERROR),
            Error::WaitTimeout => Some(WAIT_TIMEOUT),
            _ => None,
        }
    }

    /// An error the SDK raises itself, in the problem-details form (status 0).
    pub fn sdk(code: &str, title: &str, source: Option<Box<dyn std::error::Error + Send + Sync>>) -> Self {
        Error::Api(Box::new(ApiError {
            code: code.to_owned(),
            title: Some(title.to_owned()),
            source,
            ..ApiError::default()
        }))
    }

    /// A required input member is missing.
    pub fn missing_input(operation: &str, member: &str) -> Self {
        Error::Input(InputError {
            operation: operation.to_owned(),
            member: member.to_owned(),
            reason: "is required".to_owned(),
        })
    }
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Error::Api(e) | Error::ApiWith(e, _) | Error::Invalid(e) => e.fmt(f),
            Error::NotSupportedByServer(e) => e.fmt(f),
            Error::Input(e) => e.fmt(f),
            Error::Auth(e) => e.fmt(f),
            Error::Connection(e) => e.fmt(f),
            Error::Cancelled | Error::CancelledWith(_) => f.write_str("caitlyn: the call was cancelled"),
            Error::WaitTimeout => f.write_str("caitlyn: the wait's time limit passed"),
        }
    }
}

impl std::error::Error for Error {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            Error::Api(e) | Error::ApiWith(e, _) | Error::Invalid(e) => e.source.as_deref().map(|s| s as _),
            Error::Connection(e) => Some(&e.source),
            _ => None,
        }
    }
}

impl From<AuthError> for Error {
    fn from(e: AuthError) -> Self {
        Error::Auth(e)
    }
}

/// An RFC 9457 problem (PROTOCOL.md 6.3): every typed error carries these fields.
#[derive(Debug, Default)]
#[non_exhaustive]
pub struct ApiError {
    /// The HTTP status, or 0 for an error the SDK raised itself.
    pub status: u16,
    /// The stable product code, for example `NOT_FOUND`.
    pub code: String,
    pub title: Option<String>,
    pub detail: Option<String>,
    /// The code's page in the error reference, `https://build.caitlyn.ai/errors/{code}`.
    pub r#type: Option<String>,
    /// From the body, else the `Caitlyn-Request-Id` header. Quote it to support.
    pub request_id: Option<String>,
    /// `Retry-After`, in whole seconds, on 409, 429 and 503. A 409's says when `TARGET_IN_USE` or
    /// `DOCUMENT_INGESTION_IN_PROGRESS` may clear; the SDK never retries a 409 itself.
    pub retry_after_seconds: Option<u64>,
    /// Field problems on a 400 `VALIDATION_FAILED`.
    pub errors: Vec<FieldError>,
    /// The problem body as received, unknown fields included; `None` when the body is not JSON.
    pub raw: Option<Value>,
    /// The response body as received, as text, at most its first 8 KiB: the only view of a body that is not problem
    /// details, such as a proxy's or a web framework's own error page. Empty for an empty body and for errors
    /// the SDK raises itself.
    pub raw_body: String,
    /// True when the body was longer than 8 KiB and `raw_body` holds only its first 8 KiB.
    pub raw_body_truncated: bool,
    /// What caused an SDK-raised error, where there is one.
    pub source: Option<Box<dyn std::error::Error + Send + Sync>>,
}

impl fmt::Display for ApiError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("caitlyn: ")?;
        if self.status != 0 {
            write!(f, "{} ", self.status)?;
        }
        f.write_str(&self.code)?;
        if let Some(t) = &self.title {
            write!(f, ": {t}")?;
        }
        if let Some(d) = &self.detail {
            write!(f, " ({d})")?;
        }
        if let Some(r) = &self.request_id {
            write!(f, " [{r}]")?;
        }
        if let Some(s) = &self.source {
            write!(f, ": {s}")?;
        }
        Ok(())
    }
}

impl std::error::Error for ApiError {}

impl ApiError {
    /// The problem body's member `name`, decoded as `T`: how the generated errors whose shapes model members beyond
    /// the problem-details fields read them. `None` when the body has no such member, it is null, or it is not a `T`;
    /// the member is still in [`raw`](Self::raw) as received.
    pub fn member<T: serde::de::DeserializeOwned>(&self, name: &str) -> Option<T> {
        let v = self.raw.as_ref()?.get(name)?;
        if v.is_null() {
            return None;
        }
        T::deserialize(v).ok()
    }
}

/// One problem with one request member or query parameter.
#[derive(Debug, Clone, Default, PartialEq, Eq, Deserialize)]
#[non_exhaustive]
pub struct FieldError {
    /// A JSON Pointer into the request body, for example `/identity`.
    #[serde(default)]
    pub pointer: Option<String>,
    /// The query parameter at fault.
    #[serde(default)]
    pub parameter: Option<String>,
    #[serde(default)]
    pub code: String,
    #[serde(default)]
    pub detail: Option<String>,
}

#[derive(Deserialize, Default)]
#[serde(default)]
struct Problem {
    #[serde(rename = "type")]
    kind: Option<String>,
    title: Option<String>,
    status: Option<u16>,
    detail: Option<String>,
    code: Option<String>,
    #[serde(rename = "requestId")]
    request_id: Option<String>,
    errors: Vec<FieldError>,
}

/// Builds the problem for an error response. The class is chosen by the HTTP status (PROTOCOL.md 6.2), so
/// `status` is always the response's own.
pub(crate) fn problem_from_response(status: u16, headers: &HeaderMap, body: &[u8]) -> ApiError {
    let mut e = problem_from_body(status, body);
    e.status = status;
    (e.raw_body, e.raw_body_truncated) = raw_body_of(body);
    if e.request_id.is_none() {
        e.request_id = header(headers, "caitlyn-request-id");
    }
    if e.code.is_empty() {
        e.code = format!("HTTP_{status}");
    }
    if status == 409 || status == 429 || status == 503 {
        e.retry_after_seconds = header(headers, "retry-after").and_then(|v| parse_retry_after(&v));
    }
    e
}

/// The most of an error body kept as `raw_body` (PROTOCOL.md 6.3).
pub const RAW_BODY_LIMIT: usize = 8192;

/// An error body as text: whole up to 8 KiB, else its first 8 KiB cut back to a character boundary.
pub(crate) fn raw_body_of(body: &[u8]) -> (String, bool) {
    if body.len() <= RAW_BODY_LIMIT {
        return (String::from_utf8_lossy(body).into_owned(), false);
    }
    let mut end = RAW_BODY_LIMIT;
    while end > 0 && body[end] & 0xC0 == 0x80 {
        end -= 1; // never split a UTF-8 sequence
    }
    (String::from_utf8_lossy(&body[..end]).into_owned(), true)
}

/// Builds the problem carried by an SSE failure event: its status comes from the body.
pub(crate) fn problem_from_body(status: u16, body: &[u8]) -> ApiError {
    let mut e = ApiError {
        status,
        ..ApiError::default()
    };
    if let Ok(raw) = serde_json::from_slice::<Value>(body) {
        if let Ok(p) = Problem::deserialize(&raw) {
            e.r#type = p.kind;
            e.title = p.title;
            e.detail = p.detail;
            e.code = p.code.unwrap_or_default();
            e.request_id = p.request_id;
            e.errors = p.errors;
            if let Some(s) = p.status.filter(|s| *s != 0) {
                e.status = s;
            }
        }
        e.raw = Some(raw);
    }
    e
}

pub(crate) fn header(headers: &HeaderMap, name: &str) -> Option<String> {
    headers.get(name).and_then(|v| v.to_str().ok()).map(str::to_owned)
}

/// `Retry-After` as delta-seconds or an HTTP-date, rounded up to whole seconds.
pub(crate) fn parse_retry_after(v: &str) -> Option<u64> {
    let v = v.trim();
    if let Ok(n) = v.parse::<u64>() {
        return Some(n);
    }
    let at = chrono::DateTime::parse_from_rfc2822(v).ok()?;
    let ms = (at.with_timezone(&chrono::Utc) - chrono::Utc::now()).num_milliseconds().max(0);
    Some((ms as u64).div_ceil(1000))
}

/// An operation, or a member the caller set, needs a newer server (PROTOCOL.md section 9): found before anything is
/// sent, or from the server's answer that it has no such operation (a 404 `UNKNOWN_OPERATION` or a 405 `METHOD_NOT_ALLOWED`).
#[derive(Debug, Clone, PartialEq, Eq)]
#[non_exhaustive]
pub struct NotSupportedByServer {
    pub operation: String,
    /// The member, when the operation itself is supported.
    pub member: Option<String>,
    /// The release the operation or member needs; `unknown` when the operation has no `@since`.
    pub requires: String,
    /// The server's `Caitlyn-Api-Version`; `unknown` when no response has said it.
    pub server: String,
}

impl fmt::Display for NotSupportedByServer {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "caitlyn: {}", self.operation)?;
        if let Some(m) = &self.member {
            write!(f, ".{m}")?;
        }
        write!(f, " needs Caitlyn {}; the server is {}", self.requires, self.server)
    }
}

impl std::error::Error for NotSupportedByServer {}

/// A required input is missing; nothing was sent.
#[derive(Debug, Clone, PartialEq, Eq)]
#[non_exhaustive]
pub struct InputError {
    pub operation: String,
    pub member: String,
    pub reason: String,
}

impl InputError {
    /// `member` of `operation` is refused before sending, for `reason` ("is required").
    pub fn new(operation: impl Into<String>, member: impl Into<String>, reason: impl Into<String>) -> Self {
        InputError {
            operation: operation.into(),
            member: member.into(),
            reason: reason.into(),
        }
    }
}

impl fmt::Display for InputError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "caitlyn: {}: {} {}", self.operation, self.member, self.reason)
    }
}

impl std::error::Error for InputError {}

/// A sign-in failure: the token endpoint's OAuth error, or a failure to get the identity it exchanges.
#[derive(Debug, Clone, PartialEq, Eq)]
#[non_exhaustive]
pub struct AuthError {
    /// The OAuth error code (`invalid_client`, `invalid_grant`…), the STS code, or `sign_in_required`,
    /// `invalid_state`, `invalid_request`.
    pub code: String,
    pub message: String,
    /// The HTTP status of the refusal, where there was one.
    pub status: Option<u16>,
    pub request_id: Option<String>,
}

impl AuthError {
    pub(crate) fn new(code: &str, message: impl Into<String>) -> Self {
        AuthError {
            code: code.to_owned(),
            message: message.into(),
            status: None,
            request_id: None,
        }
    }
}

impl fmt::Display for AuthError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "caitlyn: sign-in failed: {}: {}", self.code, self.message)
    }
}

impl std::error::Error for AuthError {}

/// The code of a [`ConnectionError`].
/// What a cancelled call had done so far ([`Error::CancelledWith`]): a value the generated crate reads back as its own
/// type (a `sync`'s `SyncReport`).
pub struct Partial(pub Box<dyn std::any::Any + Send + Sync>);

impl fmt::Debug for Partial {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str("Partial(..)")
    }
}

/// The code of [`Error::WaitTimeout`]: a wait whose time limit passed.
pub const WAIT_TIMEOUT: &str = "WAIT_TIMEOUT";

pub const CONNECTION_ERROR: &str = "CONNECTION_ERROR";

/// No response arrived, or the connection failed while the body was read (PROTOCOL.md 6.5). Its status is 0 and
/// its code `CONNECTION_ERROR`; [`std::error::Error::source`] is the network error.
#[derive(Debug)]
#[non_exhaustive]
pub struct ConnectionError {
    /// The operation that was being called.
    pub operation: String,
    /// The network error.
    pub source: reqwest::Error,
}

impl ConnectionError {
    pub(crate) fn new(operation: &str, source: reqwest::Error) -> Self {
        ConnectionError {
            operation: operation.to_owned(),
            source,
        }
    }

    /// Always 0: no HTTP status arrived.
    pub fn status(&self) -> u16 {
        0
    }

    /// Always `CONNECTION_ERROR`.
    pub fn code(&self) -> &'static str {
        CONNECTION_ERROR
    }
}

impl fmt::Display for ConnectionError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "caitlyn: {CONNECTION_ERROR}: {}: no response: {}", self.operation, self.source)
    }
}

impl std::error::Error for ConnectionError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        Some(&self.source)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_member_beyond_the_problem_details_decodes_as_its_type() {
        #[derive(Debug, PartialEq, Deserialize)]
        struct Trigger {
            id: String,
            title: String,
        }
        let e = problem_from_body(
            409,
            br#"{"status":409,"code":"VERSION_IN_USE","unattendedRunTriggers":[{"id":"t1","title":"Nightly"}],"count":3,"gone":null,"wrong":"x"}"#,
        );
        assert_eq!(
            e.member::<Vec<Trigger>>("unattendedRunTriggers"),
            Some(vec![Trigger {
                id: "t1".into(),
                title: "Nightly".into()
            }])
        );
        assert_eq!(e.member::<i32>("count"), Some(3));
        // Absent, null and the wrong type are None; the member is still in raw.
        assert_eq!(e.member::<i32>("missing"), None);
        assert_eq!(e.member::<i32>("gone"), None);
        assert_eq!(e.member::<i32>("wrong"), None);
        assert_eq!(e.raw.as_ref().and_then(|r| r.get("wrong")).and_then(|v| v.as_str()), Some("x"));
        // A body that is not problem details has no members.
        assert_eq!(problem_from_body(409, b"<html>busy</html>").member::<String>("title"), None);
    }

    #[test]
    fn retry_after_seconds_and_dates() {
        assert_eq!(parse_retry_after("7"), Some(7));
        assert_eq!(parse_retry_after("Wed, 21 Oct 2015 07:28:00 GMT"), Some(0));
        assert_eq!(parse_retry_after("soon"), None);
    }

    #[test]
    fn a_body_that_is_not_json_keeps_the_status_and_the_text() {
        let e = problem_from_response(502, &HeaderMap::new(), b"Bad Gateway");
        assert_eq!(
            (
                e.status,
                e.code.as_str(),
                e.request_id.as_deref(),
                e.raw.is_none(),
                e.raw_body.as_str()
            ),
            (502, "HTTP_502", None, true, "Bad Gateway")
        );
    }

    #[test]
    fn status_comes_from_the_response() {
        let mut h = HeaderMap::new();
        h.insert("caitlyn-request-id", "R1".parse().unwrap());
        h.insert("retry-after", "3".parse().unwrap());
        let e = problem_from_response(429, &h, br#"{"status":400,"code":"RATE_LIMITED"}"#);
        assert_eq!(
            (e.status, e.code.as_str(), e.request_id.as_deref(), e.retry_after_seconds),
            (429, "RATE_LIMITED", Some("R1"), Some(3))
        );
    }
}
