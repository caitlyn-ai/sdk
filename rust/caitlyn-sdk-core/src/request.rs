//! What generated code hands the runtime for one call: the operation's description, the request before the
//! runtime adds its headers, the call options, and the response.

use std::future::{Future, IntoFuture};
use std::pin::Pin;

use http::HeaderMap;
use serde::de::DeserializeOwned;
use serde::Serialize;
use tokio_util::sync::CancellationToken;

use crate::error::{header, ConnectionError, Error};

/// A boxed, sendable future: what generated calls return.
pub type BoxFuture<'a, T> = Pin<Box<dyn Future<Output = T> + Send + 'a>>;

/// One modelled operation. Generated code declares one `static` per operation.
#[derive(Debug)]
pub struct Operation {
    pub name: &'static str,
    pub method: &'static str,
    /// The operation's `@since`.
    pub since: Option<&'static str>,
    /// `@readonly`, `@idempotent`, or has an `@idempotencyToken` (PROTOCOL.md 6.4).
    pub retry_safe: bool,
    /// `@sseEvents` operations send `Accept: text/event-stream`.
    pub sse: bool,
    /// The header bound to the `@idempotencyToken` member, if any.
    pub idempotency_header: Option<&'static str>,
    /// Refuse to send without an `If-Match` call option.
    pub if_match_required: bool,
    /// Statuses of the modelled `@retryable` errors.
    pub retryable: &'static [u16],
    /// The `@range` rules the request carries, checked before sending (PROTOCOL.md 3).
    pub ranges: &'static [crate::ranges::Range],
}

/// A member the caller set that carries `@since`, for the version check.
#[derive(Debug, Clone)]
pub struct Since {
    pub member: &'static str,
    pub version: &'static str,
}

/// One call's HTTP request before the runtime adds its own headers.
#[derive(Debug, Default, Clone)]
pub struct Request {
    pub path: String,
    pub query: Vec<(String, String)>,
    pub headers: Vec<(String, String)>,
    pub body: Option<Vec<u8>>,
    pub content_type: Option<&'static str>,
    pub set: Vec<Since>,
    /// The call's custom filters (PROTOCOL.md 18), checked against their rules and added to the query when sent.
    pub filters: Option<crate::filters::FilterCall>,
}

impl Request {
    pub fn new(path: impl Into<String>) -> Self {
        Request {
            path: path.into(),
            ..Request::default()
        }
    }

    pub fn query(&mut self, name: &str, value: impl Into<String>) {
        self.query.push((name.to_owned(), value.into()));
    }

    pub fn header(&mut self, name: &str, value: impl Into<String>) {
        self.headers.push((name.to_owned(), value.into()));
    }

    /// Sends `filters` as `filter[<field>][<operator>]` query parameters after the others, in order, once they pass
    /// the rules that `rules` reads from `rules_path` (PROTOCOL.md 18). No filters: nothing is read or sent.
    pub fn custom_filters(&mut self, rules: &'static Operation, rules_path: impl Into<String>, filters: &crate::filters::CustomFilters) {
        if !filters.is_empty() {
            self.filters = Some(crate::filters::FilterCall {
                rules,
                rules_path: rules_path.into(),
                filters: filters.clone(),
            });
        }
    }

    /// Records that the caller set a member carrying `@since`.
    pub fn since(&mut self, member: &'static str, version: &'static str) {
        self.set.push(Since { member, version });
    }

    /// Serialises `body` (an input whose HTTP-bound members are skipped) as the JSON body.
    pub fn json_body<T: Serialize>(&mut self, body: &T) -> Result<(), Error> {
        let b = serde_json::to_vec(body)
            .map_err(|e| Error::sdk("SERIALISATION_FAILED", "The input could not be serialised", Some(Box::new(e))))?;
        self.body = Some(b);
        self.content_type = Some("application/json");
        Ok(())
    }
}

/// A folder path as people write it (`/hr/leave/`) without its first and last `/`, for a request path (PROTOCOL.md 10).
pub fn trim_slashes(path: &str) -> String {
    let p = path.strip_prefix('/').unwrap_or(path);
    p.strip_suffix('/').unwrap_or(p).to_owned()
}

/// Escapes a label value for one path segment.
pub fn path_label(v: &str) -> String {
    const SEGMENT: &percent_encoding::AsciiSet = &percent_encoding::NON_ALPHANUMERIC
        .remove(b'-')
        .remove(b'_')
        .remove(b'.')
        .remove(b'~');
    percent_encoding::utf8_percent_encode(v, SEGMENT).to_string()
}

/// Options for one call: `If-Match`, the idempotency key and cancellation (PROTOCOL.md 10).
#[derive(Debug, Clone, Default)]
pub struct CallOptions {
    pub(crate) if_match: Option<String>,
    pub(crate) idempotency_key: Option<String>,
    pub(crate) cancel: Option<CancellationToken>,
}

impl CallOptions {
    pub fn new() -> Self {
        Self::default()
    }

    /// Sends `If-Match: etag`, for optimistic concurrency.
    pub fn if_match(mut self, etag: impl Into<String>) -> Self {
        self.if_match = Some(etag.into());
        self
    }

    /// Sends this `Idempotency-Key` instead of a generated one (kept across retries either way).
    pub fn idempotency_key(mut self, key: impl Into<String>) -> Self {
        self.idempotency_key = Some(key.into());
        self
    }

    /// Cancels the call, a stream or a list when `token` fires: the connection is closed and the call fails
    /// with `Cancelled`. Dropping the future or stream also cancels it.
    pub fn cancel_on(mut self, token: CancellationToken) -> Self {
        self.cancel = Some(token);
        self
    }

    /// The cancellation token, when one was set.
    pub fn cancel_token(&self) -> Option<&CancellationToken> {
        self.cancel.as_ref()
    }

    /// The same cancellation, without `If-Match` or the idempotency key: for the requests a call makes on its
    /// own behalf (resuming a stream).
    pub fn cancellation_only(&self) -> CallOptions {
        CallOptions {
            cancel: self.cancel.clone(),
            ..CallOptions::default()
        }
    }

    /// Whether the call has been cancelled already.
    pub(crate) fn is_cancelled(&self) -> bool {
        self.cancel.as_ref().is_some_and(|t| t.is_cancelled())
    }

    pub(crate) async fn cancelled(&self) {
        match &self.cancel {
            Some(t) => t.cancelled().await,
            None => std::future::pending().await,
        }
    }
}

/// A call that has not been sent yet. Set call options on it, then `.await` it.
///
/// ```ignore
/// let draft = client.agents().versions().update_draft(agent_id, input).if_match(etag).await?;
/// ```
#[must_use = "a call does nothing until it is awaited"]
pub struct Call<T, Er> {
    opts: CallOptions,
    run: Box<dyn FnOnce(CallOptions) -> BoxFuture<'static, Result<T, Er>> + Send>,
}

impl<T, Er> Call<T, Er> {
    pub fn new(run: impl FnOnce(CallOptions) -> BoxFuture<'static, Result<T, Er>> + Send + 'static) -> Self {
        Call {
            opts: CallOptions::default(),
            run: Box::new(run),
        }
    }

    /// Sends `If-Match: etag`.
    pub fn if_match(mut self, etag: impl Into<String>) -> Self {
        self.opts = self.opts.if_match(etag);
        self
    }

    /// Sends this idempotency key instead of a generated one.
    pub fn idempotency_key(mut self, key: impl Into<String>) -> Self {
        self.opts = self.opts.idempotency_key(key);
        self
    }

    /// Fails the call with `Cancelled` when `token` fires.
    pub fn cancel_on(mut self, token: CancellationToken) -> Self {
        self.opts = self.opts.cancel_on(token);
        self
    }

    /// Replaces every call option at once.
    pub fn options(mut self, opts: CallOptions) -> Self {
        self.opts = opts;
        self
    }
}

impl<T, Er> Call<T, Er> {
    /// Sends the call: the same as awaiting it.
    pub fn send(self) -> BoxFuture<'static, Result<T, Er>> {
        (self.run)(self.opts)
    }
}

impl<T, Er> IntoFuture for Call<T, Er> {
    type Output = Result<T, Er>;
    type IntoFuture = BoxFuture<'static, Result<T, Er>>;

    fn into_future(self) -> Self::IntoFuture {
        (self.run)(self.opts)
    }
}

/// A successful (2xx) response.
#[derive(Debug)]
pub struct Response {
    pub(crate) inner: reqwest::Response,
    pub(crate) cancel: Option<CancellationToken>,
    pub(crate) operation: &'static str,
}

/// The response a call's result was read from (PROTOCOL.md 4.2): generated results carry it as
/// `response_metadata`. It is metadata: two values compare equal whatever it holds.
#[derive(Clone, Debug, Default)]
#[non_exhaustive]
pub struct ResponseMetadata {
    /// The HTTP status, for example 200 or 201; 0 on a result built in code.
    pub http_status_code: u16,
    /// The `Caitlyn-Request-Id` header; quote it to support.
    pub request_id: Option<String>,
    /// The `Caitlyn-Api-Version` header: the server's model version.
    pub api_version: Option<String>,
}

impl PartialEq for ResponseMetadata {
    fn eq(&self, _: &Self) -> bool {
        true
    }
}

/// Where a thing keeps the response it was read from (PROTOCOL.md 4.2): set on a thing from one response (get,
/// update, create, wait), empty on a list item, a snapshot entry or a value built in code. Never serialised, and
/// ignored when things are compared. Read it with the thing's `response_metadata()`.
#[derive(Clone, Debug, Default)]
pub struct ThingMetadata(pub Option<ResponseMetadata>);

impl PartialEq for ThingMetadata {
    fn eq(&self, _: &Self) -> bool {
        true
    }
}

impl Response {
    /// The response's status, request id and API version. A thing's ETag is its own `etag` field.
    pub fn metadata(&self) -> ResponseMetadata {
        ResponseMetadata {
            http_status_code: self.inner.status().as_u16(),
            request_id: self.header("caitlyn-request-id"),
            api_version: self.header("caitlyn-api-version"),
        }
    }

    pub fn headers(&self) -> &HeaderMap {
        self.inner.headers()
    }

    /// The header's value, if present.
    pub fn header(&self, name: &str) -> Option<String> {
        header(self.inner.headers(), name)
    }

    /// Reads the body as JSON. An empty body gives `T::default()`.
    pub async fn json<T: DeserializeOwned + Default>(self) -> Result<T, Error> {
        let operation = self.operation;
        let bytes = self
            .inner
            .bytes()
            .await
            .map_err(|e| Error::Connection(ConnectionError::new(operation, e)))?;
        if bytes.iter().all(u8::is_ascii_whitespace) {
            return Ok(T::default());
        }
        serde_json::from_slice(&bytes).map_err(|e| Error::sdk("DECODE_FAILED", "The response could not be decoded", Some(Box::new(e))))
    }
}

/// Escapes a greedy label (`{folderPath+}`): each segment as [`path_label`] does, keeping the `/` between them, with
/// no leading or trailing `/` (the path template supplies the one before it).
pub fn path_greedy_label(v: &str) -> String {
    v.trim_matches('/').split('/').map(path_label).collect::<Vec<_>>().join("/")
}

#[cfg(test)]
mod tests {
    #[test]
    fn labels_escape_one_segment() {
        assert_eq!(super::path_label("a b/c~d"), "a%20b%2Fc~d");
    }

    #[test]
    fn greedy_labels_keep_their_slashes() {
        assert_eq!(super::path_greedy_label("/hr/leave policies/"), "hr/leave%20policies");
    }
}

/// What a method takes for a text argument it may go without, such as `send`'s message: a string, or `None` to leave
/// it out (`conversation.send(None).attachments([…])` sends the attachments alone).
///
/// It takes `&str`, `String`, `&String`, `Cow<str>`, `Box<str>` and `Option<String>`. An `Option<&str>` goes in as
/// `opt.map(String::from)`: with an impl for it too, a bare `None` would need its type spelled out.
pub trait OptionalText {
    /// The text, or `None`.
    fn into_text(self) -> Option<String>;
}

impl OptionalText for &str {
    fn into_text(self) -> Option<String> {
        Some(self.to_owned())
    }
}

impl OptionalText for String {
    fn into_text(self) -> Option<String> {
        Some(self)
    }
}

impl OptionalText for &String {
    fn into_text(self) -> Option<String> {
        Some(self.clone())
    }
}

impl OptionalText for std::borrow::Cow<'_, str> {
    fn into_text(self) -> Option<String> {
        Some(self.into_owned())
    }
}

impl OptionalText for Box<str> {
    fn into_text(self) -> Option<String> {
        Some(self.into_string())
    }
}

impl OptionalText for Option<String> {
    fn into_text(self) -> Option<String> {
        self
    }
}

#[cfg(test)]
mod optional_text_tests {
    use super::OptionalText;

    fn take(v: impl OptionalText) -> Option<String> {
        v.into_text()
    }

    #[test]
    fn a_string_or_none() {
        let owned = String::from("owned");
        assert_eq!(take("text"), Some("text".to_owned()));
        assert_eq!(take(&owned), Some("owned".to_owned()));
        assert_eq!(take(owned.clone()), Some("owned".to_owned()));
        assert_eq!(take(std::borrow::Cow::Borrowed("cow")), Some("cow".to_owned()));
        assert_eq!(take(std::borrow::Cow::<str>::Owned("cow".into())), Some("cow".to_owned()));
        assert_eq!(take(Box::<str>::from("boxed")), Some("boxed".to_owned()));
        let maybe: Option<&str> = Some("borrowed");
        assert_eq!(take(maybe.map(String::from)), Some("borrowed".to_owned()));
        assert_eq!(take(Some(owned)), Some("owned".to_owned()));
        // A bare None has one type it can be, so it needs no annotation.
        assert_eq!(take(None), None);
    }
}
