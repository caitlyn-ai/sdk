# `ai.caitlyn.protocols#restJson`: the Caitlyn v3 wire protocol and SDK runtime rules

This document is the wire protocol and runtime rules for every Caitlyn v3 SDK: how a generated client and its runtime core talk to the API that the model (`smithy/model/`) defines. Each SDK's runtime core implements it (for example `@caitlyn-ai/sdk-core` for TypeScript and `caitlyn-core` for Python), and each SDK's conformance suite tests it. When the runtime cores disagree, this document decides. When it is silent, raise the gap as a change to this document rather than choosing in one runtime core.

A change to this document is agreed for every SDK before any SDK implements it, and lands in one merge request with a conformance case. The `smithy/` code owners approve it.

Terms: "the model" is the Smithy model in `smithy/model/`. "SDK" is a generated client plus its runtime core. MUST, SHOULD and MAY are used as in RFC 2119.

## 1. Where the protocol is declared

- The service carries `@ai.caitlyn.protocols#restJson` (defined in `smithy/model/protocols.smithy`).
- It also carries `@aws.protocols#restJson1`, only because Smithy's OpenAPI converter and smithy-python understand no other protocol. The HTTP bindings of the two are identical; the differences are errors, headers and the runtime rules below. SDK generators MUST select `restJson`.

## 2. Model lint rules

These are the lint rules an SDK relies on; a model change that breaks one fails the model build. Each is checked by the Caitlyn validator named beside it, in `smithy/validators`. The other validators there, listed in `smithy/model/validation.smithy`, enforce the design guide rather than anything an SDK reads:

1. **One error shape per HTTP status** (`CaitlynErrors`). Within the service (operation errors plus service errors), no two `@error` structures share an `@httpError` code. The SDKs choose the error class by status (rule 6.2), so a second shape for the same status could never be produced.
2. **Every error structure uses the `ProblemDetails` mixin** (`CaitlynErrors`), so it has `type`, `title`, `status`, `code` and `requestId`. Every code the shape carries is listed in its `@errorCodes`.
3. **Every operation has a client method** (`CaitlynClientMethod`). It is either a lifecycle, instance or collection operation of a `resource`, or it carries `@clientMethod(namespace, name)` (section 10). No namespace starts `core.`.
4. **`@sseEvents(final: …)` names a union member whose target has exactly one member** (`CaitlynEvents`). `finalMessage()` returns that member.
5. **`clear` members** are lists of an enum named `Clearable…Field`, and the enum lists exactly the input's `@clearable` members, as member paths with dots for nested members (section 8; `CaitlynUpdate`). A PATCH that reaches a `@clearable` member takes `clear`; a PUT does not need one.
6. **Every operation and every member newer than the support floor carries `@since`** (`CaitlynSince` for operations; the breaking-change check for members added after the last published model). Authors write `@since("next")`; the release replaces it with the release number before the model is published, so a published model never contains "next".

## 3. Requests

| Rule            |                                                                                                                                                                                                                                                                                                 |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base URL        | `https://<workspace>/api`, the endpoint of section 12.1: each operation's `@http` path (`/v3/…`) is appended to it, so `GetCaller` is `GET https://<workspace>/api/v3/me`. It is the `servers` entry of the published OpenAPI document. An `endpoint` client option replaces it (section 12.1). |
| Bindings        | Smithy HTTP bindings (`@http`, `@httpLabel`, `@httpQuery`, `@httpHeader`, `@httpPayload`, `@httpResponseCode`), with `@jsonName` for body member names.                                                                                                                                         |
| Body            | `application/json`. An operation whose input has body members sends `{}` when every body member is unset; an operation with no body members sends no body and no `Content-Type`. A `@httpPayload` with `@mediaType` sends that media type.                                                      |
| Timestamps      | RFC 3339 `date-time` with milliseconds and `Z`, in bodies, headers and query strings, unless `@timestampFormat` says otherwise.                                                                                                                                                                 |
| Absent and null | Unset members are not sent. The SDK never sends `null`; clearing uses `clear` (section 8).                                                                                                                                                                                                      |

- **Ranges are checked before sending.** A value outside its member's `@range` (the member's own, else its target's), in a query parameter or anywhere in the body, is refused before anything is sent. The SDK raises `VALIDATION_FAILED`, the code the server's 400 has: the server's 400 class with `status` 0 (section 6.3's one exception). It carries one field error per value out of range, naming the value as the server's field errors do: `parameter` for a query parameter, or `pointer`, a JSON Pointer, for a body value. Its `detail` is, for example, "`limit` must be between 1 and 100; it is 500." Conformance case `requests.range`.

### 3.1 Request headers

Every request carries exactly these SDK-originated headers, and no `x-amz-*`, `amz-sdk-*` or `x-amzn-*` header:

| Header                                 | Value                                                                                                                                                                                                                                                                                                                                                                   |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `User-Agent`                           | `caitlyn-sdk-<sdk>/<sdkVersion> lang/<lang>[#<langVersion>] [md/<runtime>#<runtimeVersion>] [os/<os>] [app/<appId>] [ci/<provider>] [agent/<name>]`, with each SDK's tokens as section 3.2 lists them. `app/<appId>`, `ci/<provider>` and `agent/<name>` are the caller's own suffixes, from client options (section 3.2). Declared only, never used for authorisation. |
| `Caitlyn-Sdk-Model`                    | The model version the SDK was generated from: the highest `@since` anywhere in the published service.                                                                                                                                                                                                                                                                   |
| `Authorization`                        | `Bearer <token>`, from the sign-in mode (section 12). Not sent in `session` mode, which sends `Cookie` and, on writes, `Origin`.                                                                                                                                                                                                                                        |
| `Idempotency-Key`                      | On operations with an `@idempotencyToken` member (section 7).                                                                                                                                                                                                                                                                                                           |
| `If-Match`                             | Where the model binds it; a call option in the SDKs.                                                                                                                                                                                                                                                                                                                    |
| `traceparent`, `tracestate`, `baggage` | Only when an OpenTelemetry propagator is configured; with none, the OpenTelemetry API is a no-op and nothing is sent.                                                                                                                                                                                                                                                   |
| `Accept`                               | `text/event-stream` on `@sseEvents` operations (proxies and CDNs key on it to stop buffering, and resuming a stream depends on it); otherwise the HTTP library's default.                                                                                                                                                                                               |
| `Content-Type`                         | Per section 3.                                                                                                                                                                                                                                                                                                                                                          |

Transport headers the HTTP library adds itself (`Host`, `Accept-Encoding`, `Connection`, `Content-Length`) are not SDK-originated and are not part of this contract.

`Caitlyn-Api-Version` is **never** sent; it is a response header.

SDKs MUST NOT read AWS configuration: no `AWS_*` environment variable, no `~/.aws/config` or credentials file, no instance metadata service. Retry settings, endpoints and timeouts come from client options only. The one exception is the `awsIam` sign-in mode, which reads the AWS credential and region variables listed in section 12.2, and only when the caller chooses that mode. Every conformance suite runs once with hostile `AWS_*` values set and assert that nothing changes.

### 3.2 User-Agent tokens

Each SDK fills in the `User-Agent` format of section 3.1 with its own tokens. A token in brackets is left out when the SDK's language has no such value. A new SDK adds its row here in the same merge request that introduces it, and its conformance suite checks the header against it.

| SDK        | `<sdk>`  | `lang/`                                            | `md/`                                                                                           | `os/`                  | Example                                                                         |
| ---------- | -------- | -------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------------- |
| TypeScript | `ts`     | `js`                                               | `nodejs#<version>`, `bun#<version>`, `deno#<version>` or `browser`                              | not sent               | `caitlyn-sdk-ts/0.0.1 lang/js md/nodejs#24.17.0` (browsers may drop the header) |
| Python     | `python` | `python#<major.minor>`                             | `<implementation>#<version>`, for example `cpython#3.12.9` (`platform.python_implementation()`) | not sent               | `caitlyn-sdk-python/0.0.1 lang/python#3.12 md/cpython#3.12.9`                   |
| Go         | `go`     | `go#<Go version>`                                  | `gc` (the compiler, `runtime.Compiler`)                                                         | `runtime.GOOS`         | `caitlyn-sdk-go/0.0.1 lang/go#1.25.3 md/gc os/linux`                            |
| Rust       | `rust`   | `rust#<version of the rustc that built the crate>` | `rustc`                                                                                         | `std::env::consts::OS` | `caitlyn-sdk-rust/0.0.1 lang/rust#1.99.1 md/rustc os/linux`                     |

**Applications built on an SDK.** An application names itself with `app/<appId>`, where `<appId>` is `<name>` or `<name>#<version>`, the same shape as the other tokens; the SDK sends it as given. It may add two declared tokens of its own, each from its own client option, which the SDK appends after `app/` in this order:

- `ci/<provider>` when it runs in a CI system it recognises: `github`, `gitlab`, `buildkite`, `circleci`, `jenkins`, `azure-pipelines`, `bitbucket`, or `generic` for one it detects but cannot name.
- `agent/<name>` when an AI agent it recognises is driving it, for example `claude-code`.

Each value is `[a-z0-9-]`, 1 to 32 characters. An SDK refuses a value outside that when the client is built, rather than sending it or silently dropping it. Neither token is used for authorisation; they let a workspace count CI and agent use, and let the audit log say an action came through an agent. The conformance case (the SDK appends the caller's `ci/` and `agent/` values after `app/`, in that order, and refuses a value outside `[a-z0-9-]{1,32}` when the client is built, sending nothing) follows in the SDK repository.

| Application | `app/`                  | Example                                                                                                  |
| ----------- | ----------------------- | -------------------------------------------------------------------------------------------------------- |
| Caitlyn CLI | `caitlyn-cli#<version>` | `caitlyn-sdk-go/0.14.0 lang/go#1.25.3 md/gc os/linux app/caitlyn-cli#0.12.0 ci/gitlab agent/claude-code` |

## 4. Responses

| Header                | SDK behaviour                                                                                                                                                                                                                                  |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Caitlyn-Request-Id`  | Exposed on every output (as the modelled `requestId` member and in response metadata) and on every error.                                                                                                                                      |
| `Caitlyn-Api-Version` | The server's model version. The SDK keeps the latest value it has seen, per client, for the `@since` check (section 9).                                                                                                                        |
| `ETag`                | Bound by the model where it matters (`etag`).                                                                                                                                                                                                  |
| `Retry-After`         | Delta-seconds or HTTP-date; used by retries (section 6.4) and bound into `retryAfterSeconds` on 409, 429 and 503 errors (on a 409, when `TARGET_IN_USE` or `DOCUMENT_INGESTION_IN_PROGRESS` may clear; the SDKs never retry a 409 themselves). |
| `WWW-Authenticate`    | On every 401: the bearer challenge of section 12.7. SDKs MAY read it and need not.                                                                                                                                                             |

### 4.1 `raw`: unknown fields

- Every deserialised **structure**, at any depth (the output itself, nested structures, and each item of a list of structures), exposes `raw`: the JSON object it was read from, unknown fields included, under their JSON names.
- TypeScript: a non-enumerable `raw` property, so spreading or serialising the object does not copy it; outputs are typed `WithRaw<…>`. Python: a `raw` attribute (a `dict`); Pydantic models may additionally keep unknown fields (`extra="allow"`), but `raw` is the cross-language contract.
- Streaming outputs (SSE, blobs) have no `raw`. A body that is not JSON has no `raw`.
- Unknown enum values are kept as the raw string (TypeScript: the string itself; Python: an "unknown" enum member carrying the string). They never raise.

### 4.2 Things, and response metadata

A call that gives a thing (its output's only body member is an `@httpPayload` structure) returns that thing's own type: get, update, create, what `wait()` returns, a list's items and a watch snapshot's entries are all `KnowledgeBase`, `Document`, `IngestionBatch` and so on, with no wrapper (conformance case `result.thing`). Calls whose output is not a thing (estimates, compare, download, BatchDeleteDocuments, publish, start, the `{document, operation}` and similar wrappers) keep their named results.

`etag` is a field on the thing from every source. When a single read's body has no `etag`, the SDK fills it from the `ETag` header (`result.thing-etag`). A list item's `etag` is the same ETag a read gives, so it can be sent as `If-Match` (`result.list-etag-if-match`). Like every structure, a thing keeps `raw` (`result.thing-raw`).

A thing from one response (get, update, create, `wait()`) also carries that response's metadata; a list item or a snapshot entry carries none, and the metadata is never serialised with the thing (`result.thing-metadata`):

| Field       | Source                | TypeScript                 | Python                               | Go                                  | Rust                                    |
| ----------- | --------------------- | -------------------------- | ------------------------------------ | ----------------------------------- | --------------------------------------- |
| HTTP status | The response's status | `$metadata.httpStatusCode` | `response_metadata.http_status_code` | `ResponseMetadata().HTTPStatusCode` | `response_metadata()?.http_status_code` |
| Request id  | `Caitlyn-Request-Id`  | `$metadata.requestId`      | `response_metadata.request_id`       | `ResponseMetadata().RequestID`      | `response_metadata()?.request_id`       |
| API version | `Caitlyn-Api-Version` | `$metadata.apiVersion`     | `response_metadata.api_version`      | `ResponseMetadata().APIVersion`     | `response_metadata()?.api_version`      |

TypeScript's `$metadata` is not enumerable, so spreading a thing or `JSON.stringify` gives its data alone. An absent header is `undefined`, `None`, `""` or `None`. A named result (not a thing) carries the same metadata as before, and its own `etag` member where the model has one.

## 5. Server-sent events (`@sseEvents`)

1. The response is `text/event-stream`. Each SSE `event:` name is the `@jsonName` of a member of the `events` union (or the member name); `data:` is that member's JSON body; `id:` is exposed as `eventId`. Comment lines and `retry:` are ignored.
2. An event name the SDK does not know is skipped silently.
3. Events with an `id` already seen are dropped.
4. The stream ends successfully after the `final` event. `finalMessage()` drains the stream if needed and returns the final event's single member.
5. **A failure event ends a stream with a `final` event.** On such a stream it raises the typed error built from its problem body (section 6.3) and ends the stream. On a stream without a `final` event (a watch), it is delivered as an event like any other and is never raised, and the stream carries on: on WatchConversation, `message.failed` ends that answer, not the watch. The failure event is the union member whose target uses the `ProblemDetails` mixin; on the conversation stream that is `message.failed`. Keep-alives are SSE comment lines (`: keep-alive`), not events.
6. A transport failure mid-stream, **or a clean end of stream before the final event** (what a proxy or load balancer produces when it cuts a connection), reconnects with the `resumeWith` operation.
   - The reconnect sends `Last-Event-ID` set to the last `id` seen, and leaves the header out when no event has arrived yet. (The server treats an empty `Last-Event-ID`, as the SSE standard allows, the same as an absent one; an SDK still leaves it out.)
   - Labels are copied from the original input by member name. When an operation resumes itself (a watch), the whole original input is sent again, except that a cursor sent as `after` is left out once `Last-Event-ID` carries the position.
   - Before each reconnect the SDK waits an exponential backoff with jitter: `min(8 s, 0.5 s × 2^(n−1)) × random(0.5, 1)` before the nth reconnect in a row, so 0.25–0.5 s, then 0.5–1 s, then 1–2 s. Half of each pause is fixed, so each pause is longer than the one before (unlike the full jitter of section 6.4's retries).
   - At most 3 reconnects in a row without a new event; then the stream fails with `STREAM_LOST`. Only an event with an `id` not seen before counts as new: a replayed duplicate does not. On a watch that starts each connection with a `snapshot` (section 16), the snapshot does not count as a new event either, whatever its `id`: only an event after it does (conformance case `watch.snapshot-not-progress`). A connection that stayed open for at least a minute before it ended also starts the count again, so a quiet watch the server ends every hour (below) never reaches `STREAM_LOST`.
   - **The server ends every stream after at most an hour**, with `retry:` and then a clean end, as it does when it shuts down. That is a clean end like any other: a stream with a `final` event reconnects through `resumeWith` under this rule, and a watch reconnects under rule 7, both with `Last-Event-ID`, so nothing is lost or repeated. SDKs reconnect transparently. Every reconnect checks access again, so a revoked credential stops receiving events within an hour, or sooner when it expires.
   - Without `resumeWith`, the failure is raised.
7. Without a `final` member, a clean end of stream reconnects as rule 6 says when the operation has `resumeWith` (a watch: the server ends one cleanly when it shuts down, and after at most an hour), and otherwise ends the stream.
8. Cancellation (`AbortSignal` in TypeScript, task cancellation in Python) closes the connection and raises the language's own cancellation error, never `STREAM_LOST`.
9. **A stream with a `final` event resumed through an open-ended watch** (SendMessage reconnecting through WatchConversation) ends at its `final` event, as rule 4 says. If the answer finished while it was disconnected, the watch sends `stream.reset` instead. The SDK then ends that stream there, with no error and no further reconnect: iterating it yields the reset, and `finalMessage()` fails with `NO_FINAL_EVENT`, because the final event went to the earlier connection. The answer is then read from the conversation's messages: by the caller, or by the SDK on the caller's behalf (an SDK MAY do this, for example to return the answer from `finalMessage()` instead of failing; none has to). A response that ends cleanly without carrying any event, on a stream without `resumeWith`, ends the stream with no error. Comment lines (keep-alives) are not events; an event the SDK skips (unknown name, duplicate id) is. A watch whose events union has a `snapshot` member (an unattended run's, WatchUnattendedRun) is not ended by `stream.reset`, though it has a `final` event: it starts each connection with that snapshot, and its final event still follows, even for a thing that had already ended (conformance case `unattended.watch-reset`).
10. Every stream exposes the `Caitlyn-Request-Id` of the response that opened it (TypeScript `requestId`, set once iteration starts; Python `request_id`; Go `RequestID()`; Rust `request_id()`), and every event its SSE event name (TypeScript and Python `type`, Go `EventType()`, Rust `event_type()`). Rust events serialise to their JSON object with `type` added, the shape TypeScript gives them.
11. **`stream.reset`: the server cannot carry on from the cursor.** A stream that carries on from a cursor (`after`, or `Last-Event-ID` on a reconnect) sends a `stream.reset` event, rather than an error, when it cannot resume from the cursor it was given: on the workspace stream, the cursor is older than the recent events the server still holds, or catching up from it would pass the catch-up limit; on a conversation watch, or the answer within an unattended run's watch, the answer the cursor names has ended, another has started since, or it can no longer be replayed. Its data is `{"cursor": "<event id>"}`, and its SSE `id:` is that same cursor.
    - Events not yet sent before the reset are never sent (a reset during catch-up may follow some that were). The stream does not end (except as rule 9 says for a stream with a `final` event resumed through an open-ended watch; a watch whose events have a `snapshot` member carries on, rule 9): the events after the new cursor follow on the same response.
    - On the workspace stream, a cursor it never issued is still refused with 400 `INVALID_CURSOR`. A conversation watch takes a `Last-Event-ID` that names no answer, as a reset's own cursor does, as "from now" and never resets it, so a reconnect after a reset is not reset again.
    - A client that keeps state built from the stream's events treats that state as out of date: it reads what it needs again with the List and Get operations, then carries on from the new cursor. It does not wait for the missed events.
    - Every SDK delivers `stream.reset` to the caller as an event (rule 2 never skips it), and a reconnect after it sends its `id`, as rule 6 says. It is never raised as an error and never causes a retry.
12. **Events after the headers are delivered.** On the watch streams (`WatchWorkspaceEvents`, `WatchConversation`), the server is listening before it sends the response's headers, so a client that opens a watch, waits for its headers, then makes a call, receives that call's events. A conversation watch also sends an answer whose run started after the watch opened, even one that finished before the watch next looked.

## 6. Errors

### 6.1 Wire format

Error responses are RFC 9457 problem details, `application/problem+json`:

```json
{
  "type": "https://build.caitlyn.ai/errors/NOT_FOUND",
  "title": "Not found",
  "status": 404,
  "detail": "No knowledge base KBNOPE0000",
  "code": "NOT_FOUND",
  "requestId": "01JC9Q2W7R4M0H2T6N1S8V3B5X"
}
```

`code` is the stable, documented product code. It is always a field, never a shape name. `type` is that code's page in the public error reference, `https://build.caitlyn.ai/errors/{code}`. `instance` is not used, because `requestId` identifies the occurrence. No `X-Amzn-Errortype` header is sent or read.

**Bodies that are not problem details.** Something in front of the API can answer instead of Caitlyn: a proxy or load balancer (a `text/plain` 502), or the web framework itself (an HTML 404 page for a route that does not exist, a 405 with no body). An error response whose body is empty, is not JSON, or is JSON but not an object is still the typed error for its status (section 6.2), never a parse error. Its fields are filled as section 6.3 says when there is no body: `status` is the HTTP status, `code` is `HTTP_<status>` (for example `HTTP_404`), `title`, `detail` and `type` are empty, `requestId` is the `Caitlyn-Request-Id` header if there is one and otherwise empty, and the body is kept as text in `rawBody`. The usual retry rules apply (section 6.4): such a 502 is not retried.

### 6.2 Choosing the error class

1. Collect every error shape in the service (the operations' and the service's).
2. The class is the one whose `@httpError` equals the response status, **whether or not the operation lists that error**: a 404 from an operation that models no 404 is still the not-found class, because that is what callers switch on. Lint rule 1 makes the class unique. The operation's own list is documentation and decides nothing.
3. If no error shape in the service has the status (a 405, a 502), the SDK raises its generic error: TypeScript `CaitlynError` (the generated base `CaitlynServiceException`), Python `CaitlynError`, Go `*Error`, Rust `Error::Api`. Its class name is `CaitlynError` in TypeScript (`name`) and Python; the code stays in `code`. It still carries every field below.
4. Per-code subclasses (one class for `PRECONDITION_FAILED`, say) are deferred. If they come, they will be an opt-in trait mapping `code` values to subclasses of the status class, so existing `catch` and `except` blocks keep working.

### 6.3 Fields every error carries

| Field                     | Source                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`                  | The HTTP status of the response, always. A `status` in the body is ignored for this field: a proxy or a faulty handler can put the wrong number there, and the HTTP status is what the client got. The class is chosen by the HTTP status too (section 6.2). A failure event on a stream (section 5.5) has no HTTP status of its own, so its body `status` is used. |
| `code`                    | Body `code`, else `HTTP_<status>`.                                                                                                                                                                                                                                                                                                                                  |
| `title`, `detail`, `type` | Body.                                                                                                                                                                                                                                                                                                                                                               |
| `requestId`               | Body `requestId`, else the `Caitlyn-Request-Id` header; empty when neither has one.                                                                                                                                                                                                                                                                                 |
| `retryAfterSeconds`       | `Retry-After`, on 409, 429 and 503 (conformance case `errors.409-retry-after`).                                                                                                                                                                                                                                                                                     |
| `rawBody`                 | The response body as received, as text (invalid UTF-8 replaced), **at most 8 KiB**: a longer body keeps its first 8,192 bytes, cut back to the start of a UTF-8 character so none is split. Empty for an empty body and for errors the SDK raises itself. TypeScript `rawBody`, Python and Rust `raw_body`, Go `RawBody`.                                           |
| `rawBodyTruncated`        | `true` when the body was longer than 8 KiB and `rawBody` holds only its start; otherwise `false`. TypeScript `rawBodyTruncated`, Python and Rust `raw_body_truncated`, Go `RawBodyTruncated`.                                                                                                                                                                       |

- **Errors the SDK raises itself.** Any failure during a call reaches the caller as a Caitlyn error with a code, in every SDK: never as the language's own error. The error has `status` 0 (nothing was received from Caitlyn, or what was received could not be used), the generic error class, and the native error that caused it as its cause: TypeScript `cause`, Python `__cause__`, Go `Cause` (and `Unwrap()`), Rust `source()`. A failure that is already a typed Caitlyn error passes as it is, and a call that got no response stays `CONNECTION_ERROR` (section 6.5). Each code has a constant beside the model's codes. None of them is retried: `CONNECTION_ERROR` is raised only once section 6.4's retries are spent. Every SDK raises each of these wherever its case can happen:
  - `CONNECTION_ERROR`: no response, after the retries (section 6.5).
  - `STREAM_LOST`: a stream or a watch dropped and could not be resumed.
  - `NO_FINAL_EVENT`: a stream ended without its final event.
  - `WAIT_TIMEOUT`: a wait's time limit passed.
  - `CANCELLED`: the work a wait followed was cancelled, or a sync's plan was declined.
  - `DECODE_FAILED`: a response or an event could not be read as the operation's output (a body that is not JSON, or not the model's shape).
  - `SERIALIZATION_FAILED`: a request could not be serialised.
  - `HTTP_CLIENT_FAILED`: the HTTP client could not be built, or could not make the request. It cannot happen in TypeScript, which sends with `fetch`: there is no client to build, and a fetch that fails is `CONNECTION_ERROR`.
  - `JOB_FAILED`: a job ended failed without an error code of its own.
  - `INGESTION_BATCH_FAILED`: an ingestion batch ended failed without a failure code of its own.
  - `FILE_UNREADABLE`: a file could not be read (a path to nothing, a stream that fails).
  - `FILE_TOO_LARGE`: a file is larger than the operation accepts.
  - `FILE_CHANGED`: a file's size or bytes no longer match what was described for it.
  - `UPLOAD_PUT_FAILED`: a file's bytes could not be sent to its upload address.
  - `UPLOAD_FAILED`: a file's upload still failed after its retries; only its item fails (section 15).
  - `UPLOAD_POLICY_MISSING`: a batch gave no upload policy for the files awaiting upload.
  - `INGESTION_ITEM_REFUSED`: an item a sync added to its batch was refused; the message names the item and its own code.
  - `INGESTION_ITEM_HAS_NO_FILE`: a sync's batch awaits a file the call has none for.
  - `INGESTION_BATCH_NOT_PLANNED`: the upload estimate was asked for on a draft batch.
  - `INGESTION_BATCH_NOT_STARTED`: files were uploaded to a batch that has not started.

  One exception: a value outside its `@range`, refused before sending (section 3), is the class the server's 400 would be (`ValidationError`, Go `*ValidationError`, Rust `Error::Validation`) with code `VALIDATION_FAILED` and its field errors, so code that checks the class handles both; its `status` is still 0, because nothing was sent.

- **Runtime-specific codes.** Only programmer misuse that one language's types or argument checks catch before any call, or a case that only one platform has, may be raised by one SDK alone, and its constant documents why: `BAD_METHOD` (Rust: a generated HTTP method its client's `Method` type refuses), `FILE_ALREADY_READ` (Go: one `io.Reader` given to two calls) and `REDIRECT_UNREADABLE` (TypeScript in a browser, which hides a redirect's address from the page). `scripts/check-error-codes.mjs` fails a build in which an SDK raises another SDK's runtime-specific code, or does not raise a code every SDK raises, unless its case is recorded as unable to happen there.
- Conformance cases `errors.decode-failed`, `errors.job-failed-no-code`, `errors.file-unreadable` and `errors.item-has-no-file`.
- `NotSupportedByServer` (section 9) is a separate class, because nothing was sent.

### 6.4 Retries

1. At most 3 attempts in total (client option).
2. Only operations that are `@readonly`, `@idempotent`, or have an `@idempotencyToken` member are retried. Generators emit that list; nothing else is ever retried, whatever the error.
3. Retried: modelled `@retryable` errors (429, 503), and failures with no response (connection refused or reset, DNS, a timeout before the response headers). Not retried: everything else, including other 5xx and failures after response bytes arrived.
4. Delay: `Retry-After`, honoured in full up to `maxRetryDelay` (client option: TypeScript `maxRetryDelayMs`, default 60 s). Above that, fail at once with the typed error. Without `Retry-After`: full-jitter exponential, `random(0, min(8 s, 0.5 s × 2^retry))`.
5. **Cancelled wins.** Cancellation interrupts the wait. A call the caller cancels before its result is handed back ends with the language's own cancellation error (TypeScript an `AbortError`, Python `asyncio.CancelledError`, Go the context's error, Rust its cancellation error), wherever the cancel lands: during an attempt, between an attempt's answer and the retry wait, or during that wait. This holds even when an answer or an error had already arrived: the call never returns the attempt's error, or its result, after the caller cancelled it, and nothing more is sent (conformance case `cancel.before-retry`).
6. **Retry budget.** Each client holds a budget of retry tokens, shared by all its calls, so that a failing or overloaded server does not get every call multiplied by its retries:
   - The budget starts full, at its size: 500 tokens by default (client option: TypeScript `retryBudget`, Python `retry_budget`, Go `WithRetryBudget`, Rust `retry_budget`). A size of 0 turns retries off.
   - A retry costs 5 tokens, or 10 when the attempt it repeats got no response (a refused or reset connection, a timeout). The cost is taken when the retry is decided, before the wait.
   - When the budget holds less than the cost, the call fails at once with the error the attempt got, without waiting.
   - A call that succeeds returns tokens, up to the size: the cost of its last retry when it retried, and 1 when it did not. A call that fails returns nothing.
   - The first attempt of a call is never blocked; the budget only decides retries. Section 12.4's one sign-in retry after a 401 is not a retry here and costs nothing.

   The numbers are the AWS SDKs' "standard" retry quota: 500 tokens, 5 for a retry, 10 for a retry after a timeout, 1 back for a success. With the default 3 attempts, a client can spend its whole budget on 50 calls that each fail twice; a healthy client earns tokens back with every success, so isolated failures never exhaust it.

7. **No client-side rate limiting.** The SDKs do not measure their own send rate or slow themselves down (the AWS SDKs' "adaptive" mode). The server says when to slow down, with 429 and `Retry-After`, which rule 4 honours.

8. **Request timeout.** An attempt whose response headers have not arrived within the request timeout fails as a failure with no response (rule 3, section 6.5), and is retried as one. The SDK closes that attempt's connection: it never leaves the request open behind the error.
   - The timeout covers the wait for the headers, never the reading of a body. A stream (section 5), a watch, `wait()` and `planned()` stay open as long as events or keep-alives arrive.
   - The server sends an SSE keep-alive comment at least every 30 s, well within any SDK's default.
   - The connection error's message names the operation and the timeout: "GetKnowledgeBase: no response headers within 120 s".

   | Language   | Default | What is timed                                                                        | Option, and how to turn it off                                                                                                                     |
   | ---------- | ------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
   | TypeScript | 120 s   | the wait for the response headers                                                    | `requestHandler: { requestTimeout }` (ms); `0` turns it off                                                                                        |
   | Go         | 120 s   | the wait for the response headers                                                    | `WithRequestTimeout(d)`; `0` turns it off                                                                                                          |
   | Rust       | 120 s   | connecting, and each read of the response (its headers, then each chunk of its body) | `ClientBuilder::request_timeout(Some(d))`; `None` turns it off. It sets the SDK's own HTTP client; a client given with `http_client` keeps its own |
   | Python     | 120 s   | connecting, each read and each write of an API call (httpx's timeout)                | `timeout=` (seconds, or an `httpx.Timeout`); `None` turns it off                                                                                   |

   Rust and Python time each read rather than only the headers. Each read covers the wait for the headers too, and a stream stays open while its keep-alives come more often than the timeout.

### 6.5 Connection errors

A call that gets no HTTP response (the connection is refused or reset, DNS fails, TLS fails, or a timeout passes before the response headers), or whose connection fails while the response body is being read, fails with the language's connection error once section 6.4's retries are spent:

| Language   | Type                                 | Is also                                        | The cause                    |
| ---------- | ------------------------------------ | ---------------------------------------------- | ---------------------------- |
| TypeScript | `CaitlynConnectionError`             | a `CaitlynError` (`instanceof`)                | `cause`                      |
| Python     | `CaitlynConnectionError`             | a `CaitlynError`                               | `__cause__` (`raise … from`) |
| Go         | `*ConnectionError`                   | an `*Error` (`errors.As` finds either)         | `Unwrap()` and `Cause`       |
| Rust       | `Error::Connection(ConnectionError)` | `status()` and `code()` read it like a problem | `source()`                   |

It carries `status` 0 and `code` `CONNECTION_ERROR`, with `requestId` and `rawBody` empty and `rawBodyTruncated` false; the message names the operation and the cause. The retry rules are section 6.4's: a retry-safe operation is retried when nothing arrived, and a failure after response bytes arrived is never retried. Cancellation (section 5.8) is never a connection error, and a failed token request is a sign-in error (section 12.5), not this one.

## 7. Idempotency

If an `@idempotencyToken` member is unset, the SDK generates a UUID version 4 once per call and reuses it on every retry. The caller may pass its own (TypeScript and Python: an `idempotencyKey` call option).

## 8. Partial updates: a resource-shaped body plus `clear`

- `PATCH` bodies are shaped like the resource's writable fields: an absent member is unchanged; a present member replaces the value; nested structures merge; lists are replaced whole. The content type is `application/json`; the body is not an RFC 7396 merge patch and is not labelled as one.
- **Clearing never uses `null`.** The input has `clear: [<field>, …]`, a list of a `Clearable…Field` enum. Each named field returns to its default. A nested member is named by its path, with dots: `guidance.identity`. Where an operation documents it, a member that is a map also takes one key, as `<member>.<key>` (`metadata.author`); those values are not in the enum, and the SDKs send them as given.
- **`PUT` replaces the whole resource.** Every member that is absent returns to its default, so a `PUT` takes no `clear`. It requires `If-Match`, as a `PATCH` does, unless it is one of the operations below.
- **`If-Match` is required on every write that binds it, except on the ten operations that carry `@ai.caitlyn.traits#ifMatchOptional` with its reason:** the draft's update, replace and save, publishing a version, `access.set` (conformance case `access.set-no-if-match`), starting an ingestion batch, adding a document version, a field's update, resolving a batch item and cancelling a batch item. Sam approved exactly these; a validator test pins the set, and the lint refuses an optional `If-Match` without the trait. Without the header, such a change applies to the resource as it is; with it, a stale value is still refused with 412. The SDKs expose it as the same call option either way.
- **`If-Match: *`** is accepted wherever `If-Match` is: it means "succeed if the resource exists, whatever its version" (RFC 9110 section 13.1.1), so it never matches a resource that does not exist, which is refused with 412. It satisfies a required `If-Match` but guards nothing against a concurrent change. The SDKs send `*` only when the caller passes it explicitly as the `ifMatch` call option, and never default to it or fill it in. No SDK helper fills in `*`. A helper that sends `If-Match` sends the ETag it read (sync's Start sends the plan's), or nothing. The conformance mock refuses an `If-Match: *` that the case did not ask for, so every case guards this, as well as `if-match.never-wildcard`.
- The server answers **400 `VALIDATION_FAILED`**, with the field in `errors`, when a field is both set and named in `clear`, or when `clear` names a field that cannot be cleared (there are no separate codes for these two cases).
- SDKs type `clear` as the enum's known values (TypeScript union, Python `Literal`) but send the strings as given, so a newer server's fields can be cleared by an older SDK.

## 9. Version checks (`@since`) and the support floor

- The SDK remembers the latest `Caitlyn-Api-Version` it has seen, per client.
- Before sending, if that version is known and the operation's `@since`, or the `@since` of any member the caller set, is newer, the SDK raises `NotSupportedByServer(operation[.member], requires, server)` and sends nothing.
- Before any response has been seen, there is no check.
- **An operation the server does not have.** A response of 404 `UNKNOWN_OPERATION` (the server has nothing at that address) or 405 `METHOD_NOT_ALLOWED` (it has the address but not that method) to a modelled operation means the server does not have the operation. The SDK raises `NotSupportedByServer(operation, requires, server)`: `requires` is the operation's `@since`, or `unknown` when it has none, and `server` is the response's `Caitlyn-Api-Version`. Unlike the check before sending, the request was sent, but neither code means the operation ran, and it is not retried. This covers a first call, before any `Caitlyn-Api-Version` has been seen, and a server at the same version as the SDK's stamp. A `NOT_FOUND` from an operation the server has still means the thing is missing, and stays a `NotFoundError`. A 405 without the code `METHOD_NOT_ALLOWED` (a proxy's) stays the generic error. Conformance case `since.unknown-operation`.
- The support floor (the oldest server an SDK accepts) is the release that launches v3; enforcement is a separate check on the same header.

## 10. Client methods: scopes

The SDKs present the resource tree as **scopes**. A scope is a reference to one thing, made by calling a collection with the thing's identifier: `caitlyn.knowledgeBases(kbId)` is a knowledge base, and `caitlyn.knowledgeBases(kbId).documents(documentId)` one of its documents. Making a scope sends nothing; every operation on the thing hangs off it, with the identifiers filled in. The only calls without a scope are the `list` and `create` of top-level things (`caitlyn.knowledgeBases.list()`, `caitlyn.agents.create(…)`) and operations bound to no resource.

- **Every resource with an identifier of its own is a scope**, reached from its parent's scope through a collection named after it: the resource name with any trailing `Resource` removed, pluralised and lower-camel-cased (`DocumentResource` gives `documents`). `@ai.caitlyn.traits#scope(collection, singular)` renames them: `collection` is a dotted path under the parent (IngestionBatch's is `ingestion.batches`, so `kb.ingestion.batches(batchId)`), and `singular` names the scope method in Go and Rust (`batch`).
- **A singleton resource** (one with no identifier beyond its parent's, such as an agent's Draft) is a scope reached as a property named by its `collection` (`agent.draft`).
- **Named scopes.** `@ai.caitlyn.traits#scopeAliases` gives a resource scopes with a fixed identifier beside the one taking an identifier: VersionResource's `draft` and `live` give `agent.draft` and `agent.live` beside `agent.versions(name)`. An alias may leave operations out (`live` has no `delete` or `publish`). When a singleton resource and an alias share a name, they are one scope: `agent.draft` has Version's `get`, `compare`, `publish` and `conversations.create` and Draft's `update`, `replace`, `save` and `reset`.
- **One operation on several scopes.** An input member marked `@ai.caitlyn.traits#fromScope(Resource)` puts the operation on that resource's scope too, filling the member from the scope's identifier: GetAccess is `kb.access.get()`, `kb.folders(path).access.get()` (filling `folder`) and `kb.documents(id).access.get()` (filling `document`). A folder scope takes its path as people write it (`kb.folders('/hr/leave/')`); the SDK sends it without its first and last `/` where a request path needs that.
- **Method names.** On the collection: `list`, `create` and the resource's collection operations. On the scope: `get`, `update`, `delete`, `put` and the instance operations. Any other bound operation is named after the operation, less the first occurrence of its resource's own name, in lower camel case: `StartIngestionBatch` gives `start`, `RetryDocument` gives `retry`. When the operation's name does not contain the resource's name, or nothing would be left, the whole name is used.
- **`@clientMethod(namespace, name)` overrides the place or the name.** For a bound operation, `namespace` is relative to its scope (or collection) and optional: CreateConversation, bound to VersionResource, is `@clientMethod(namespace: "conversations", name: "create")`, so `agent.live.conversations.create()`. For an operation bound to no resource, `namespace` is absolute (ListModels is `caitlyn.agents.options.models()`), or absent for a method at the top of the client (GetCaller is `caitlyn.me()`). Python snake-cases names.
- **`core`: the building blocks.** A resource or operation marked `@ai.caitlyn.traits#lowLevel` is placed under `caitlyn.core`, taking its scopes' identifiers as leading arguments instead of hanging off a scope: `caitlyn.core.uploads.reserve(…)`, `caitlyn.core.ingestion.completeUploads(kbId, batchId, itemIds)`, `caitlyn.core.operations(kbId, operationId).get()`. The everyday surface stays small, and the building blocks stay reachable.
- **Estimates.** An operation marked `@ai.caitlyn.traits#estimate(for: Job)` is placed beside its job, with the job's arguments (lint rule `CaitlynEstimate`): TypeScript and Python `kb.fields.fillIn.estimate(keys)`, Go `kb.Fields.EstimateFillIn(ctx, keys)`, Rust `kb.fields().estimate_fill_in(keys)`. Where the job takes a file, the estimate takes the file and its own members only (section 16).
- **Spelling per language.** TypeScript and Python scopes are callable values with the collection's calls as properties (`caitlyn.knowledgeBases(id)` and `caitlyn.knowledgeBases.list()`). Go and Rust cannot call a value that also has fields, so a scope there is a method named in the singular beside the plural collection: Go `c.KnowledgeBase(id)` and `c.KnowledgeBases.List(ctx)`, Rust `client.knowledge_base(id)` and `client.knowledge_bases().list()`. Python's synchronous and asynchronous clients both have scopes.
- **`create` returns the new thing's scope**, with its identifier and the response's fields: `const agent = await caitlyn.agents.create({...})` gives `agent.draft` at once.
- **Call options.** `If-Match` (`ifMatch`), the idempotency token (`idempotencyKey`) and cancellation are call options, not input fields.
- **Lists** (`@paginated`) are read three ways, each from the input's `cursor` (the first page without one): iterated for their items, following `nextCursor`; `pages()` (Go `ListPages`) for each page with its `items` and `nextCursor`; and `page()` (Go `ListPage`) for one page, in exactly one request, whose `nextCursor` given as `cursor` reads the next. Conformance cases `pagination.to-last-page`, `pagination.page` and `pagination.pages-from-cursor`.
- **Uploads.** `@presignedUpload` gives `caitlyn.core.uploads.send(file)`: hash the file as section 14 says, call the operation, then `PUT` the bytes to `uploadUrl` with `requiredHeaders`, and return the Upload. `@uploadTarget(member)` lets the operation's method take a file in place of `member`: it calls `core.uploads.send(file)` and then the operation with `member` set to the upload's `id`. `member` may be a dotted path to a nested member (`avatar.mark.pictureUploadId`): the method accepts a file in place of the identifier at that path, and the SDK reserves the upload with the `purpose` the member's documentation names (for an avatar picture, `{agentAvatar: true}`). So `kb.documents.create(file, {folder})` returns the new document's scope, and `kb.documents(id).replace(file)` adds a version. Many files go through `kb.ingestion.sync` (section 15), never one upload each.

### 10.1 Waiters (`@smithy.waiters#waitable`)

The model declares no waiters: every scope's `wait()` (section 16) does their job, through the knowledge base's watch. Should a waiter be added, the SDKs poll its operation until an acceptor matches: the first read at once, then `random(minDelay, min(maxDelay, minDelay × 2^(n−1)))` before the nth next read; limited to its `@ai.caitlyn.traits#waitLimits` entry, or 5 minutes; acceptors checked in order, `success` returning the output (or nothing, when reached through an error), `failure` and an unmatched error ending the wait with a waiter error that names the waiter, says `failure` or `timeout`, and carries the last result and the number of reads. Cancellation is the language's own and never a waiter error.

## 11. Conformance

Every suite runs against the mock server and covers, at least:

- retries honour `Retry-After` in full;
- the retry budget: repeated 503s drain it and then calls fail without retrying, a success refunds it, and the first attempt always goes (section 6.4.6);
- a `Retry-After` above `maxRetryDelay` fails at once;
- an operation that is not retry-safe (`SendMessage`) is sent once on a 503;
- the idempotency key is kept across retries;
- pagination runs to the last page;
- SSE: typed events, resume with `Last-Event-ID` without duplicates, unknown events skipped, `finalMessage()`;
- unknown enum values are kept;
- unknown fields are kept in `raw`, on the output and on nested items;
- typed errors carry `status`, `code` and `requestId`, chosen by status with and without `X-Amzn-Errortype`, for 404, 409, 412 and 429;
- cancellation, of a stream and of a single call;
- `If-Match` and the new ETag;
- `clear` sends only the clear list;
- `@since` fails before sending;
- `Caitlyn-Request-Id` on outputs;
- the response metadata of a successful call: its HTTP status and request id (section 4.2);
- a connection closed before any response, and a refused connection, are the connection error (section 6.5);
- `rawBody` keeps at most 8 KiB, cut on a character boundary, with `rawBodyTruncated` (section 6.3);
- wire headers: section 3.1, with no AWS headers;
- a hostile `AWS_*` environment changes nothing;
- telemetry: one span per call and one per attempt;
- telemetry: span names and attributes as section 13 lists them, on a failed call and an upload;
- an error status the operation does not list is still that status's class (section 6.2);
- a SendMessage stream resumed after its answer finished yields `stream.reset` and ends with no error and no further reconnect, and `finalMessage()` fails with `NO_FINAL_EVENT` unless the SDK reads the answer from the conversation's messages (section 5.9); a watch that the server ends cleanly reconnects (section 5.7);
- a reconnect waits a growing, jittered pause, and fails with `STREAM_LOST` after three in a row without a new event, a replayed duplicate not counting (section 5.6); a reconnect before any event sends no `Last-Event-ID`, and a watch's reconnect leaves out `after` once it sends `Last-Event-ID` (section 5.6);
- on a watch, `message.failed` is delivered as an event, never raised, and the events after it (the next answer) follow on the same stream; on SendMessage it raises and ends the stream (section 5.5);
- scopes: making a scope sends nothing; a scope's call fills its identifiers; a named scope (`agent.live`) sends its fixed value and lacks the operations it leaves out; an operation with `@fromScope` called on that scope sends the member filled from the scope's identifier (section 10);
- `watch()` yields a snapshot first, and again first after a reconnect, which sends no cursor; `wait()` returns the thing when no job on it is running, returns on `completed_with_failures` with the partial failures on the thing, raises the failed job's error, and on a call that starts work waits for that work (section 16);
- `send()` sends the message when it is called, whether or not its stream is read (section 16);
- `stream.reset` is delivered as an event, never skipped or raised, the stream carries on after it, and a reconnect sends its `id` (section 5.11);
- every `@examples` entry in the model, as a request the mock server answers with the example's output or error;
- sign-in: each mode, the shared token request and early renewal, and the one retry after a 401 (section 12);
- one refresh for many concurrent 401s, and one refresh across clients sharing a locking token store (section 12.2, `oauth` step 5);
- a workspace given as a URL is reduced to its hostname, and a path, query string or other scheme is refused (section 12.1);
- files: each kind of source the SDK accepts gives the same SHA-256 and size; a stream that cannot be read twice is spooled (to memory under 8 MiB, to a temporary file over it, which is gone after the call); a file over 2 GB fails with `FILE_TOO_LARGE`, and one whose bytes change between hashing and sending fails with `FILE_CHANGED`, in both cases before or instead of the upload request (section 14);
- unattended runs, the cases section 16 lists (`unattended.*`);
- `ingestion.sync`: the steps in section 15's order; at most 6 uploads at once; each form POST sends the policy's fields in order, then `key`, `Content-Type`, the checksum fields and the file; the policy is renewed when less than its renewal margin is left (section 15), and once after a 403 that says it expired; uploads are reported in groups of at most 100; only items awaiting upload are uploaded; and the report lists every item (section 15).

## 12. Sign-in

How an SDK gets the credential it sends. Each SDK's runtime core implements this section (for example `auth.ts` in TypeScript's `@caitlyn-ai/sdk-core`, and `caitlyn_core.auth` in Python, for both the synchronous and the asynchronous client); the conformance cases `auth.*` test it, and fail for any SDK whose runtime does not implement it yet.

### 12.1 The workspace, the endpoint and the audience

- The client is created for a **workspace**, given as a hostname (`your-company.caitlyn.ai`) or as its URL (`https://your-company.caitlyn.ai`, with or without a trailing `/`). The SDK reduces it to the hostname, in lower case, keeping a port if one is given.
- Anything else is refused when the client is created, before any request, with an error that names the expected form (`your-company.caitlyn.ai` or `https://your-company.caitlyn.ai`) and what was wrong: a scheme other than `https` (`http://`, `ftp://`), a path (`https://your-company.caitlyn.ai/api`), a query string or fragment, user information (`user@…`), or an empty value. TypeScript throws a `TypeError`, Python raises `ValueError`, Go's `NewClient` returns an error, and Rust's `build` returns `Error::Input` for the member `workspace`. A local server or a proxy is reached with the `endpoint` option, not through the workspace.
- The workspace sets two things:
  - the **endpoint**, `https://<workspace>/api`: operation paths (`/v3/…`) and the sign-in paths (`/oauth/token`, `/oauth/authorize`) are appended to it;
  - the **token audience**, always `https://<workspace>/api`: the `resource` parameter of every token request and authorisation URL, and the audience of the AWS identity token in `awsIam` mode. It is one audience for the workspace's whole REST API, v2 and v3 alike; there is no separate v3 audience. (The server also accepts `https://<workspace>/api/v3`, which SDK versions up to 0.0.2 request, as an alias.)
- An `endpoint` client option (a proxy, a local app) replaces the base URL, so requests and the sign-in paths go there. It never changes the audience: a token is always for the workspace the client names.
- A mode that offers a `resource` option (`clientCredentials`, `oauth`, `workloadIdentity` in TypeScript) uses it in place of the workspace audience. `awsIam` offers `audience` instead, which changes only the audience of the AWS identity token.

### 12.2 Modes

Every mode except `token` and `session` ends in the same thing: a short-lived Caitlyn access token from `{endpoint}/oauth/token`, sent as `Authorization: Bearer <token>`. Token requests are `POST`s with an `application/x-www-form-urlencoded` body and `Accept: application/json`.

| Mode                | What the caller gives                                                                                             | How the SDK gets the token                                                                                                                                                                                                       |
| ------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `token`             | A personal access token.                                                                                          | None: the token is sent as it is, and never renewed.                                                                                                                                                                             |
| `clientCredentials` | Client ID and secret; optional scopes.                                                                            | `grant_type=client_credentials` with `client_id`, `client_secret`, `resource` and, when scopes are given, `scope` (space-separated). Asked again when the token is due for renewal; there is no refresh token.                   |
| `oauth`             | Client ID; client secret on a server only; redirect URI; scopes; a token store.                                   | Authorisation code with PKCE, then refresh tokens (below).                                                                                                                                                                       |
| `awsIam`            | Optional region, credentials, signing algorithm, lifetime, audience.                                              | STS `GetWebIdentityToken` on the regional STS endpoint, then an RFC 8693 token exchange of the JWT it returns (below).                                                                                                           |
| `workloadIdentity`  | A function that returns a JWT from another trusted issuer (a GitLab CI `id_tokens` variable, for example).        | The function is called at every sign-in and its JWT exchanged (RFC 8693, below). The server accepts each JWT once, for the exact audience, before it expires, so the SDK never keeps or reuses one.                              |
| `session`           | The browser session (a cookie, given on a server; in a browser the browser sends its own) and an optional Origin. | None. No `Authorization` header is sent. The cookie goes in `Cookie` when given, and every request other than `GET` and `HEAD` carries `Origin` (default `https://<workspace>`). For the Caitlyn app itself and local recording. |

**`oauth`.**

1. _Start:_ the SDK builds `{endpoint}/oauth/authorize?response_type=code&client_id=…&redirect_uri=…&code_challenge=…&code_challenge_method=S256&state=…&resource=…[&scope=…]`. The PKCE verifier is 48 random bytes, base64url-encoded; the challenge is the base64url SHA-256 of the verifier. `state` is random unless the caller gives one. A redirect URI is required. The caller keeps the state and the verifier.
2. _Callback:_ when the caller passes the state it expects, a different returned state fails with `invalid_state` before any request. Then `grant_type=authorization_code` with `code`, `code_verifier`, `redirect_uri`, `resource`, `client_id` and, for a confidential client, `client_secret`. The tokens are saved to the token store (default: in memory for the life of the client).
3. _Calls:_ the SDK loads the store. A stored access token with more than a minute left (or no expiry), and that is not the token this client already holds or last saw refused, is used as it is (another process signed in or refreshed). Otherwise the stored refresh token is used: `grant_type=refresh_token` with `refresh_token`, `client_id` and `client_secret` when there is one. The new tokens are saved; when the response has no refresh token, the old one is kept. A refresh refused with `invalid_grant` clears the store and fails the call with that code. With nothing to refresh, the call fails with `sign_in_required` and sends nothing.
4. _Sign-out:_ a `POST` to the token endpoint with `action=revoke`, `token=<refresh token>` and the client parameters, whose failure is ignored; then the cached token and the store are cleared.
5. _One refresh at a time._ Refresh tokens are single-use and rotate: the server refuses a refresh token used a second time (and may treat the reuse as a stolen token). So a refresh token is never sent twice:
   - Within a client, section 12.3 already makes one token request serve every waiting call, and section 12.4 forgets only the token that was refused, so a 401 that arrives after a refresh does not throw the new token away and refresh again.
   - Across clients and processes that share a token store, the store may offer a lock: TypeScript `withLock(fn)`, Python `with_lock(fn)`, Go the optional `TokenStoreLocker` interface (`WithLock(ctx, fn)`), Rust `TokenStore::with_lock`. When it does, the SDK runs step 3 (load, decide, refresh, save) inside it. Whoever waited then loads the tokens the winner saved and uses them instead of refreshing again. A store shared between processes should offer it: a database row lock, a Redis lock, `navigator.locks` for browser tabs. The in-memory default store needs none.
   - A compare-and-swap `save` is not offered, because it would only notice the race after the second refresh request had already spent the token.

**Device sign-in.** The device authorisation grant (RFC 8628, `urn:ietf:params:oauth:grant-type:device_code`) is not an SDK mode. The server allows it for one client, `caitlyn-cli`, the Caitlyn CLI: any other client is refused with `unauthorized_client`, and dynamic registration cannot register a client for it.

**`awsIam`.**

1. Region: the option, then `AWS_REGION`, then `AWS_DEFAULT_REGION`; with none, the call fails with `invalid_request`.
2. Credentials: the option (credentials, or a provider the SDK calls at each sign-in, such as the AWS SDK's own providers); otherwise `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY` (with `AWS_SESSION_TOKEN`); otherwise the container credentials endpoint (`AWS_CONTAINER_CREDENTIALS_FULL_URI` or `AWS_CONTAINER_CREDENTIALS_RELATIVE_URI`, with `AWS_CONTAINER_AUTHORIZATION_TOKEN` or `AWS_CONTAINER_AUTHORIZATION_TOKEN_FILE`), as ECS, Fargate and AgentCore runtimes set it. Profiles, single sign-on and instance metadata are reached only by passing a provider. This mode, and only this mode, reads those `AWS_*` variables; section 3.1's rule holds for every other mode and for everything else the SDK does.
3. A Signature Version 4 signed `POST` to `https://sts.<region>.amazonaws.com/` (or the `stsEndpoint` option): `Action=GetWebIdentityToken`, `Version=2011-06-15`, `Audience.member.1=<audience>`, `DurationSeconds` (default 300, the most allowed) and `SigningAlgorithm` (default `ES384`; `RS256` allowed). An STS refusal fails the call with the STS error code (`SignatureDoesNotMatch`, for example). Any other failure to get the identity token, including finding no credentials, fails it with `aws_identity_failed`.
4. The returned JWT is exchanged as below.

**Token exchange** (`awsIam`, `workloadIdentity`): `grant_type=urn:ietf:params:oauth:grant-type:token-exchange`, `subject_token=<JWT>`, `subject_token_type=urn:ietf:params:oauth:token-type:jwt`, `requested_token_type=urn:ietf:params:oauth:token-type:access_token`, `resource`.

### 12.3 One cached token, renewed early by one request

- The SDK keeps one access token per client and sends it on every call until it is due for renewal.
- A token is due **a minute before it expires**, or, for a token that lives less than two minutes, **halfway through its life** (from `expires_in`, measured when the token arrives). A token with no `expires_in` is kept until a 401.
- When the token is due, or there is none yet, the first call to need one starts **one** token request, and every call that needs a token while it is in flight waits for the same request, however many there are. A failure fails every waiting call; the next call starts a new request.
- `token` and `session` mode have nothing to cache or renew.

### 12.4 One sign-in retry on a 401

- In `clientCredentials`, `oauth`, `awsIam` and `workloadIdentity` mode, a 401 response makes the SDK forget its cached token and send the call **once more**, with a new token got as in section 12.3. A 401 on that second attempt is raised. This happens for every operation, including those section 6.4 never retries, because the server refused the first attempt before acting on it. It is separate from, and counts nothing against, the retries of section 6.4.
- In `oauth` mode the refused token is never reloaded from the store; the refresh token replaces it.
- The SDK forgets only the token it sent and the server refused. When several calls were sent with the same token and their 401s arrive one after another, the first starts the renewal and the later ones find the new token already cached, so one renewal serves them all.
- In `token` and `session` mode a 401 is raised at once: the SDK has no other credential to try.

### 12.5 Sign-in errors

A failed token request is a sign-in error (`CaitlynAuthError` in TypeScript and Python), not one of the operation error classes of section 6.2. It carries:

| Field       | Source                                                                                                |
| ----------- | ----------------------------------------------------------------------------------------------------- |
| `code`      | The OAuth `error` (`invalid_client`, `invalid_grant`…), else the body's `code`, else `http_<status>`. |
| `message`   | `error_description`, else `detail`.                                                                   |
| `status`    | The HTTP status.                                                                                      |
| `requestId` | The `Caitlyn-Request-Id` header.                                                                      |

A token response without `access_token` is a sign-in error too. Errors the SDK raises itself use the same class with these codes: `sign_in_required` (`oauth` with no tokens), `invalid_state` (the callback's state does not match), `invalid_request` (a missing redirect URI or region, or an `oauth` step on a client in another mode), the STS code or `aws_identity_failed` (`awsIam`), and, in the TypeScript SDK only, `not_allowed_in_browser` (section 12.6). A 401 from an operation is not a sign-in error: it is section 6.2's class for 401, after section 12.4's retry.

### 12.6 In a browser (TypeScript only)

The TypeScript SDK is the only one that runs in a browser page, so only it has this rule. A browser page is where `globalThis` has both a `window` and a `document`. Node, Deno and Bun have no `document`; web, service and shared workers have neither. A test environment that simulates a DOM, such as jsdom, counts as a browser.

In a browser, creating a client (`new Caitlyn(…)`, `createCaitlynClient(…)` or `createAuth(…)`) checks the sign-in mode before anything is sent:

| Mode                                                   | In a browser                                                                                                                                                                                                                                                        |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `clientCredentials`, and `oauth` with a `clientSecret` | Refused: throws `CaitlynAuthError` with code `not_allowed_in_browser`. A client secret in a browser is visible to everyone who loads the page. The message points to `oauth` without a secret (authorisation code with PKCE), or signing in on a server.            |
| `awsIam`, `workloadIdentity`                           | Refused the same way: they sign in a server workload with its own identity.                                                                                                                                                                                         |
| `token`                                                | Allowed, with one `console.warn` per client: a long-lived token in a browser is exposed to anyone who can run script on the page, so the mode is for local testing, and `oauth` should be used instead. `allowBrowserToken: true` on the mode silences the warning. |
| `session`, and `oauth` without a `clientSecret`        | Unaffected.                                                                                                                                                                                                                                                         |

### 12.7 The challenge on a 401

This is server behaviour that SDKs MAY use; none needs it, because section 12.4 already decides what to do with a 401.

- Every v3 401 carries `WWW-Authenticate` with the bearer scheme (RFC 6750). It is `Bearer error="invalid_token"` when the request presented a bearer token that was refused: malformed, unknown, revoked, expired, issued for another workspace, or not checkable because of a server failure (which counts as a refusal). Otherwise it is plain `Bearer`: the request sent no credential, or its browser session cookie is missing, expired or unreadable, which the server treats as no credential. The problem body (section 6.1) is the same 401 `UNAUTHENTICATED` either way.
- The server answers the 401 before any check meant for a browser session, so a token caller never gets a session-specific refusal instead.
- A script on a browser origin the workspace has registered can read the header on every 401, including one answered before the caller is identified: the response carries the workspace's CORS headers, and `Access-Control-Expose-Headers` lists `WWW-Authenticate` with `Caitlyn-Request-Id`, `Caitlyn-Api-Version`, `ETag`, `Retry-After` and `Location`. A response to an origin the workspace has not registered carries no CORS headers, so a script there cannot read it at all.
- A widget guest token used from a website other than the one it was issued for is refused with 403 `PERMISSION_DENIED`, not 401, so it carries no challenge and no CORS headers.

## 13. Telemetry

Every SDK emits the same OpenTelemetry spans. The span names and attributes are in the shared registry (the `caitlynTelemetryAttributes` list in `smithy/model/telemetry-attributes.json`, maintained by hand), alongside the OpenTelemetry semantic conventions. TypeScript, Python and Go use the OpenTelemetry API, a no-op until the caller configures a provider; Rust uses `tracing` spans, which `tracing-opentelemetry` turns into the same spans (`otel.name`, `otel.kind` and `otel.status_code` fields).

| Span                                                      | Kind and parent                     | Attributes                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| --------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `caitlyn.call`, one per call                              | client; the caller's current span   | `rpc.system` = `caitlyn`, `rpc.method` = the operation (`GetAgentVersion`), `caitlyn.request_id` (the last attempt's)                                                                                                                                                                                                                                                                                                                                                        |
| `caitlyn.attempt`, one per HTTP attempt                   | client; the call span               | `http.request.method`, `server.address`, `url.full`, `http.request.resend_count` (0 for the first), and when a response arrived `http.response.status_code`, `caitlyn.request_id` and `caitlyn.server.api_version`                                                                                                                                                                                                                                                           |
| `caitlyn.upload`, the bytes of an upload helper's `PUT`   | client; the caller's current span   | `http.request.method`, `server.address`, `url.full`, `http.response.status_code`                                                                                                                                                                                                                                                                                                                                                                                             |
| `caitlyn.batch.item`, one per item an upload helper sends | internal; the caller's current span | `caitlyn.ingestion_batch.id`, `caitlyn.ingestion_batch.item.id`, `caitlyn.ingestion_batch.item.path`. Its events are the item's steps, in order: `opened`, `checked`, `sending` (`server.address`), `sent` (`http.response.status_code`, where the SDK sees it), then `completed`, or `failed` (`caitlyn.error.code`, and the span's status is error). `retrying` marks a `CHECKSUM_MISMATCH` sent again. Off when telemetry is off. Conformance case `telemetry.batch-item` |

- `url.full` never carries the query string, fragment or user information: a presigned upload URL's query is its signature.
- A failed call, attempt or upload records its failure the same way: the span's status is error, with the error's message as the status description (`otel.status_message` in Rust); `error.type` is the error's class name; `caitlyn.error.code` is its `code` when it has one; and an `exception` event records the class name and the message.
- An attempt fails when its response is 400 or above, with the error that response is (`ServiceUnavailableError` for a 503), or when no response arrived, which it reports as the call does once retries are spent: `CaitlynConnectionError`, `CONNECTION_ERROR`. The class name is the same in every SDK: the model's error shape for a typed error (`NotFoundError`), `CaitlynError` for the generic one, `CaitlynConnectionError`, `CaitlynAuthError`, `NotSupportedByServer`.
- `traceparent`, `tracestate` and `baggage` are injected from the attempt span (section 3.1).

## 14. Files

How an SDK reads a file the caller gives it, for every operation that takes one (`@uploadTarget`, a conversation's `send()` attachments in section 16, and `ingestion.sync` in section 15).

- **Sources.** Each SDK accepts a path, bytes, a stream and, in TypeScript in a browser, a `File` or `Blob`, as one `UploadFile` type with constructors for each (TypeScript `UploadFile.fromPath`, `fromBytes`, `fromStream`; Python `UploadFile.from_path`, `from_bytes`, `from_stream`; Go `FileFromPath`, `FileFromBytes`, `FileFromReader`; Rust `UploadFile::from_path`, `from_bytes`, `from_reader`). A name is required for bytes and streams, and taken from the path otherwise.
- **The SHA-256 is known before anything is sent**, because the upload is bound to it. Outside browsers the SDK hashes with streaming reads, never holding the whole file in memory. In a browser it uses Web Crypto over the whole file, as the Caitlyn app does.
- **Spooling.** A stream that cannot be read twice is copied while it is hashed: into memory up to 8 MiB, and past that into a temporary file readable only by its owner (mode `0600`), which is deleted when the call ends, whether it succeeds, fails or is cancelled. The copy is what is sent.
- **Size.** A file is at most 2 GB (2,147,483,648 bytes). A larger one fails with `FILE_TOO_LARGE` before any request. A stream whose length is not known is counted as it is spooled.
- **A file that changes.** For a path, the SDK checks the size and modification time again before sending; if either changed since hashing, the call fails with `FILE_CHANGED` and nothing more is sent. The server's checksum check catches any change that slips past.
- **Content type.** Taken from the caller when given, otherwise from the file name's extension by a table every SDK shares (`application/pdf` for `.pdf`, `application/vnd.openxmlformats-officedocument.wordprocessingml.document` for `.docx`, `text/markdown` for `.md`, and so on), and `application/octet-stream` when the extension is not in it.
- **Sending.** A single file is a `PUT` to the Upload's `uploadUrl` with `requiredHeaders` (section 10); a batch's files are form POSTs under its upload policy (section 15). Either is retried as a retry-safe call (section 6.4): its bytes are bound to its key, so sending them twice changes nothing. A failed `PUT` after retries is `UPLOAD_PUT_FAILED`; a failed form POST after retries is `UPLOAD_FAILED` (section 15).
- **Checksum encodings.** Request and response bodies and headers carry the SHA-256 as standard base64 (44 characters, with `=`; the model's `Sha256`). Object keys use URL-safe base64 (`-` and `_` for `+` and `/`, no padding), so a `/` never splits a key. Callers only ever give standard base64; an SDK builds the URL-safe form itself where a key needs it.

**Stall timer.** Every send to storage has a stall timer: a presigned PUT, and a batch's form POST.

- An attempt is abandoned, and its connection closed, when it has sent no request bytes and received no response for the stall timeout. The default is 60 s.
- The timer starts again with each chunk of the body sent, so it is not an overall limit. A large file on a slow link carries on while its bytes keep moving.
- The timer is combined with the caller's cancellation, so cancelling still cancels.
- An abandoned attempt is a failure with no response, retried as section 6.4 says.
- When the retries are spent, the send fails with `UPLOAD_FAILED` (a form POST: that item only) or `UPLOAD_PUT_FAILED` (a presigned PUT). The detail says "storage sent nothing for 60 s".
- Each language sets the timeout this way:
  - TypeScript: `storageStallTimeoutMs`.
  - Go: `WithStorageStallTimeout(d)`.
  - Rust: `ClientBuilder::storage_stall_timeout(Some(d))`.
  - Python: `storage_stall_timeout=` (seconds; `None` never gives up). It is set as httpx's timeout on each send to storage, whose per-read and per-write limits are the stall timer, so it holds with your own `http_client` too.
- In TypeScript, a browser page cannot send a request body as a stream of known length. There, each attempt's limit is the stall timeout plus one second for each 64 KiB of the body.
- Conformance cases `files.storage-stall` and `files.slow-not-stalled`.

## 15. The `ingestion.sync` helper

`kb.ingestion.sync(directoryOrItems, options)` keeps a knowledge base in step with a folder of files, or a list of items, through one ingestion batch. Files are keyed by their relative path unless the caller says otherwise, and go to `/` unless a `folder` is given. `kb.ingestion.sync.estimate(directoryOrItems, options)` runs steps 1 to 3 and returns the plan with its estimate, uploading nothing. Each SDK implements both in its runtime core, in this order:

1. **Hash.** Walk the directory (symbolic links are not followed; `include` and `exclude` globs and a `.caitlynignore` file filter it), and hash each file as section 14 says. With `removeMissing`, list the knowledge base's documents under the target folder and add a `remove` item for each one with no file.
2. **Create.** `CreateIngestionBatch` with `start: manual` and the first 10,000 items, and `awaitMoreItems: true` when there are more; `BatchCreateIngestionBatchItems` (`core.ingestion.addItems`) for the rest, 10,000 at a time, the last call with `last: true`. Item `externalId`, `sourceUrl` and `metadata` come from the caller's functions of each file.
3. **Plan.** Wait with the batch's `planned()`, which follows the knowledge base's watch.
   - Price the plan with `EstimateIngestion` only when someone will see the price: for `sync.estimate`, and for `sync` when a `confirm` is given. A `sync` with no `confirm` never calls `EstimateIngestion`.
   - Price every item that could need its bytes, unresolved ones included, so that the estimate is the most the batch could cost.
   - When `EstimateIngestion` fails:
     - `sync.estimate` raises the error.
     - `sync` with a `confirm` hands `confirm` the plan with no `estimate` and with `estimateError`: the typed error the call raised (Python `estimate_error`, Go `EstimateErr`, Rust `estimate_error`). The caller decides whether to go on without a price.
     - A cancellation is never caught.
   - Conformance cases `sync.no-confirm-no-estimate` and `sync.confirm-estimate-unavailable`.
4. **Resolve.** With `confirm`, call it with the plan: its estimate, or `estimateError` when the estimate was unavailable. `false` cancels the batch and ends the call. A declined confirm raises the SDK's own `CANCELLED` error (`status` 0, section 6.3) as the language's ordinary error type, never its cancellation type, carrying `report` as a cancelled sync's error does (conformance cases `sync.confirm` and `sync.cancel-report`). Items still `unresolved` under the policy are passed to the caller's resolver when it gives one; with none, the helper fails with `INGESTION_BATCH_UNRESOLVED` and leaves the batch planned for the caller to finish.
5. **Start.** `StartIngestionBatch` with the plan's ETag. It returns the upload policy.
6. **Upload.** List the items with `filter[status][eq]=awaiting_upload` and send each file to its `objectKey` as an HTML form POST to the policy's `uploadUrl`: first every entry of `formFields`, in order, then `key` (the item's `objectKey`), `Content-Type`, `x-amz-checksum-algorithm` (`SHA256`), `x-amz-checksum-sha256` (standard base64), and the file last. When `formFields` already has a field the SDK sends itself (`key`, `Content-Type`, `x-amz-checksum-algorithm`, `x-amz-checksum-sha256` or `file`, matched without regard to case, as storage matches form field names), the SDK leaves the policy's copy out and sends its own in the order above, so no field appears twice: storage refuses a form that repeats one. Conformance case `batch-upload.policy-sets-key`. At most 6 uploads run at once (an option). Each is retried as section 14 says; one that still fails after its retries fails that item, and only that item, with `UPLOAD_FAILED` (a code the SDK sets itself, section 6.3): the file's form POST to the upload policy did not succeed, so its bytes never arrived. The other uploads carry on. The item is reported failed through `onItem` and in the final report, and is never sent to `CompleteIngestionBatchUploads`; once the batch's `uploadsExpireAt` has passed, the server fails the item with `UPLOAD_EXPIRED`. When the policy has less than its renewal margin left, renew it with `CreateIngestionBatchUploadPolicy` before the next upload starts. The renewal margin is 5 minutes, or half the policy's lifetime (from when the SDK received it to its `expiresAt`) when that is shorter, so a batch made with a short `uploadWindowSeconds` renews partway through each policy rather than at once; a 403 that says the policy expired renews it once and sends that file again. As uploads finish, report them with `CompleteIngestionBatchUploads`, at most 100 item identifiers a call; an item it fails with `CHECKSUM_MISMATCH` is uploaded again once.

   - **Keep-alive.** The server judges each item by when its bytes arrive, against the batch's `uploadsExpireAt`, and renewing the upload policy moves that deadline on. So while any upload is in flight, the SDK renews the policy on a timer as well as before each upload starts:
     - The timer is due at the current policy's `expiresAt` minus its renewal margin; after each renewal it is set again from the new policy. It renews at most once a second, so a policy that is already short cannot cause a loop of renewals.
     - It uses the same CreateIngestionBatchUploadPolicy call and the same renewal as before: an upload that starts while a renewal is in flight waits for it, and two renewals never run at once.
     - A renewal the timer started that fails does not fail the uploads in flight: their policy is valid until it expires, so the timer tries again at its next tick. If the call ends while that failure stands, nothing more happens.
     - The timer stops when the last upload in flight settles (succeeded or failed), and when the call is cancelled. No renewal starts after the call has returned or raised.
     - The rule for a 403 that says the policy expired (renew once, and send that file again) is unchanged.
     - Conformance case `batch-upload.keep-alive`.
   - **A policy with no `expiresAt`:** it counts as already within its renewal margin.
     - It is renewed before each upload starts; two renewals still never run at once.
     - No keep-alive timer runs for it, so uploads keep working against a server that leaves the member out, and nothing loops.
     - A renewal that brings a policy with no `expiresAt` again is used as it is.
   - **An `expiresAt` that is not a time:** the call that returned it fails with `DECODE_FAILED`. Renewal is never switched off without a word.
   - Conformance case `batch-upload.unreadable-expiry`.
   - **Short windows.** `uploadWindowSeconds` (on `ingestion.sync` and on creating a batch) and `expiresInSeconds` (on a single file's upload) pass straight through to CreateIngestionBatch and CreateUpload. The SDKs add no default of their own and never shorten or lengthen them; the server's defaults are 30 minutes for a batch's window and 15 minutes for an upload. The upload deadline, `uploadsExpireAt`, is the policy's `expiresAt` plus a grace of 5 minutes, or of the window when that is shorter.

7. **Wait.** The batch's `wait()`, then list the items for the report.

**Progress.** `onProgress` is called with `{phase, done, total, item?}`, where `phase` is, in order, `checksum`, `planning`, `planned`, `upload` (with bytes sent), `queued`, `processing` and a final state. `checksum` and `upload` come from the SDK's own counts; the others from the batch's counts and item statuses.

**The report** lists every item with its outcome, resolution, status, document, version and failure, and the batch's counts. Each item also reaches `onItem` exactly once, only when its status is final: `indexed`, `skipped`, `moved`, `updated`, `removed`, `cancelled` or `failed`. An upload being accepted never calls it; an upload that fails reaches it at once, as `failed` with `UPLOAD_FAILED`. A `cancelled` item (its document was deleted while it was being ingested, or the item was cancelled while it waited for its upload) reaches `onItem` with no failure code, counts as done in progress, and is never uploaded or completed again (conformance case `sync.cancelled-item`). A failure of one item, `UPLOAD_FAILED` included, is reported there and never raised. The `sync` call itself raises only for cancellation, or for an error that stops the whole batch: the batch cannot be created, planned or started, or its upload policy cannot be renewed. Cancelling the call (an abort signal, a cancelled task or context, Ctrl-C, or a dropped future) stops new uploads, aborts those in flight, and raises the language's own cancellation error, never `CANCELLED`; in Go, `errors.Is(err, context.Canceled)` holds only for this, never for a declined confirm; with `cancelIngestion: true` it also calls `CancelIngestionBatch` with `stopRunning: true`. By then `onItem` has seen every item that reached a final status, and it is never called after the error is raised. The cancellation error carries the report so far as `report` (TypeScript and Python `error.report`, Go `err.Report`, Rust `report()`), every item included: those still unfinished appear with their last status (conformance cases `sync.on-item-once` and `sync.cancel-report`).

## 16. Watching and waiting

Anything that changes can be watched and waited on, whether the scope was just created or made from an identifier after a page reload. The model says how, with `@ai.caitlyn.traits#longRunning(watch, filter)` on a resource or on an operation that starts work.

- **`watch()`** opens the named watch, with the scope's identifier in its `filter` member (`kb.documents(id).watch()` opens WatchKnowledgeBase with `document`), and yields its events. The first event of every connection is a `snapshot`: the thing as it stands, its running and recently finished jobs, and the progress of what is being processed. Then one event per change. A dropped connection, or the clean end the server makes after at most an hour, is reconnected with no cursor (section 5's backoff and `STREAM_LOST` rules apply); the new connection starts with a snapshot again, so nothing is replayed and nothing is lost, and the SDK yields that snapshot too. A reconnect answered with 404 ends the watch at once, with the thing gone: it does not count towards `STREAM_LOST`, and a `wait()` on it ends on the gone rule below. Every watch event exposes the thing's processing through one accessor (TypeScript and Python `processing`, Go `GetProcessing()`, Rust `processing()`; Go's events are the model's structures, and `DocumentProgress` keeps its `Processing` field, so the method takes protobuf-Go's `Get` prefix), whether the event is the snapshot (whose per-document entries are in its `progress` member), `document.progress` (where the accessor equals the event's `processing` field) or a job event, and absent when the event carries none (conformance case `watch.processing`). A document's processing is its `DocumentProcessing`; a batch's or a folder's is the `Job` running on it. On the knowledge base's own watch, where an event may be about any of its documents, folders or batches, the accessor takes the thing's identifier: TypeScript `processingOf(id)`, Python and Rust `processing_of(id)`, Go `ProcessingOf(id)`. A conversation is watched through WatchConversation, which keeps its own `Last-Event-ID` resumption; opened with none, it replays the answer in flight from its start (its snapshot), and sends `stream.reset` for an answer too long to replay, which the caller then reads with ListMessages. It has no `wait()`, because a conversation is never done.
- **`wait()`** is built on `watch()`. It returns once the snapshot or a later event shows nothing running on the thing:
  - **Busy** means a job on the thing is running, or the thing's own `status` is one of its resource's working values, even when no job is listed (conformance case `wait.busy-status`). From the model's enums: a knowledge base `creating`, `moving` or `deleting` (KnowledgeBaseStatus); a document `pending`, `processing` or `deleting` (DocumentStatus), so `doc.delete().wait()` keeps waiting while the document is deleting and then ends on the gone rule below; an ingestion batch `planning` or `running` (IngestionBatchStatus). A folder has no status of its own: it is busy while a `folder_change` job on it is running, which covers a folder being created, renamed, moved or deleted.
  - **What it returns** is what the scope's `get()` returns. A folder has no `get`, so a folder's `wait()` returns its `Folder`, as ListFolders gives it.
  - **Partial failures.** A job or an ingestion batch that ended `completed_with_failures` returns, with the partial failures on the thing (conformance case `wait.partial`).
  - **Failures.** A job that ended `failed` raises the typed error for its code. One that ended `cancelled` raises `CANCELLED` with `status` 0, an error the SDK raises itself (section 6.3). After a delete, a job on the thing that ends `cancelled` is the delete stopping it, not a failure; the wait ends on the gone rule (conformance case `wait.delete-processing`). After a cancel, the job the call cancelled ends `cancelled` as the call intended; the cancel's own wait returns the thing (the cancelled IngestionBatch, or the Document as it then stands), and doesn't raise CANCELLED for that job (conformance case `wait.cancel-returns`). Any other wait that sees its job cancelled raises CANCELLED.
  - **Gone.** A thing that is gone (a 404, or a deleted event) ends the wait: after a delete, as success; otherwise as the 404.
  - **Time.** It takes a time limit as a call option, with no default. A wait that runs out of time raises the code `WAIT_TIMEOUT` with `status` 0, as the language's own timeout type: in TypeScript and Python a `TimeoutError` carrying the code; in Go an `*Error` for which `errors.Is(err, context.DeadlineExceeded)` holds; in Rust `Error::Timeout` (conformance case `wait.timeout`). Cancellation is the language's own.
  - **An upload deadline that only a read acts on.** Once a batch's `uploadsExpireAt` has passed, the server settles its items still awaiting upload when the batch is next read, not on its own: an item whose bytes arrived in time is accepted, and the rest fail with `UPLOAD_EXPIRED`. The batch's watch can therefore stay silent. The rules below apply to a batch's `watch()`, `wait()` and `planned()`, and to the helpers that follow a batch (`ingestion.sync`, `batch.upload`).
    - **The due time.** Each time the SDK sees the batch, in a snapshot or a read, it works out a due time: `uploadsExpireAt` plus a 30-second grace. The batch carries `uploadsExpireAt` only while an item awaits upload. The grace is not an option.
    - **The read.** If the batch is still open at the due time, the SDK reads it with GetIngestionBatch and carries on as if a snapshot had shown what the read returns. A final status ends the wait as usual. `watch()` yields the read to the caller as a `snapshot` event holding the batch, with no jobs and no progress.
    - **A snapshot already past due.** If a snapshot arrives after its own due time, the batch is read at once. That snapshot is yielded with the read's batch in its place, keeping its jobs and progress, so a wait never settles on a batch the read would have ended.
    - **The timer.** The timer starts again from each snapshot, because renewing the upload policy moves `uploadsExpireAt` later. It keeps running through a reconnect's back-off.
    - **Once per deadline.** A deadline is read at most once. A read that returns the same deadline schedules nothing more.
    - **Conformance:** case `wait.deadline-reread`.
  - **Progress.** `wait()` takes a progress callback (TypeScript `onProgress`, Python `on_progress`, Go `WithProgress`, Rust `on_progress`). It is called first with the snapshot's processing of the thing, then once for each progress event (`document.progress`, `job.progress`), each time with the thing's processing as the event reports it: once per report, in the order the reports arrive, and never after `wait()` has returned or raised (conformance case `wait.progress`). A document's processing is its `DocumentProcessing`; a batch's or a folder's is the `Job` running on it.
  - `batch.planned()` waits the same way until the batch is `planned` or past it.
- **Calls that start work** (marked `@longRunning` on the operation) return a handle with `wait()` and `watch()`, and the operation's response as its result. `wait()` and `watch()` can be called on the handle directly, before its response has been read, and send the request first if it has not gone yet (conformance case `wait.started-work`):
  - TypeScript: the call returns a promise that also has `.wait()` and `.watch()` (`await kb.documents.create(file).wait()`), as the Anthropic SDK's `APIPromise` does; awaiting the handle alone gives the response.
  - Python: the synchronous client returns the handle at once, so `.wait()` chains (`kb.documents.create(file).wait()`), and `.result` holds the response; the asynchronous client awaits the call, then the wait.
  - Go: the call returns the handle, with the response in its `Result` field and a `Wait(ctx)` method.
  - Rust: `send()` returns the handle, with `result()` and `wait()`.
  - Where the work's scope is new (a document, a folder, a knowledge base), the handle is also that scope.
- **Unattended runs.** A run is watched through WatchUnattendedRun (`run.watch()`), which has the run's own identifier in its path, so `@longRunning` on the run names it with no `filter`.
  - **The stream.** Every connection starts with `snapshot`, carrying the run as it stands, with no SSE `id`, so it never moves the cursor. While the run writes an answer, the answer's events follow with the IDs a conversation's watch gives them, so a reconnect with `Last-Event-ID` carries on without repeating text (`stream.reset` for an answer too long to replay). Each change of status is `unattended_run.status_changed`, carrying the run. `unattended_run.ended` carries the finished run and is the stream's final event (`@sseEvents(final)`); a run that had already ended gets it straight after the snapshot. The stream never sends `message.failed`, so section 5.5's rule that a failure event on a stream with a final event raises never applies to a run.
  - **`wait()` is a stated exception to the convention above.** It returns the run once it sees `unattended_run.ended`, or a snapshot whose status is final, for **every** final status: `succeeded`, `failed` (with `failure`), `cancelled`, `interrupted` and `untracked`. It raises none of them: a run's outcome is data on the run (Sam, 18 November 2026), unlike a job or an ingestion batch, whose `failed` raises its error and whose `cancelled` raises CANCELLED. `pending` and `running` are busy. Only the call's own problems raise: a 404 when the run is gone or not visible, `WAIT_TIMEOUT` and `STREAM_LOST`. It takes the time limit and the progress callback every `wait()` takes; the callback is called with each `progress.updated`.
  - **Starting.** `agent.<version>.unattendedRuns.create(message, options)` sends CreateUnattendedRun, uploading each file in `attachments` first with CreateUpload and `purpose: {unattendedRun: {agentId, version}}`, as `send()` does for a conversation: when one upload fails, no run is started. It returns the run's scope with the response as its result, so `await create(…).wait()` waits for the run. It is retry-safe because it carries an `Idempotency-Key`: the SDK generates one per call unless the caller passes its own, and reuses it on every retry. `replay({version?})` is the same, and sends no `version` unless one is given.
  - **Cancelling.** `run.cancel()` sends CancelUnattendedRun, which answers 202 with the run as it stands; its `wait()` returns the run once it ends `cancelled` (or as it ended, when it had already ended).
  - **`.text()`** on `run.watch()` yields the text of each `text.delta` in order, across the run's answers, and ends at `unattended_run.ended`; `finalMessage()` returns the run's `result`.
  - **Webhook deliveries** (SendUnattendedRunTriggerDelivery) carry `@noClientMethod`: the customer's own system sends them, signed with any Standard Webhooks library, so the SDKs generate no method for them.
  - **Conformance:** `unattended.wait-succeeded` (returns the run, with `result`), `unattended.wait-failed` (returns the run with `failure`, raises nothing), `unattended.wait-cancelled` (returns the run, raises nothing, unlike a batch), `unattended.wait-interrupted`, `unattended.wait-untracked`, `unattended.wait-ended-before-watch` (the snapshot, then `ended` at once), `unattended.wait-reconnect` (`Last-Event-ID`, a snapshot again, no repeated text), `unattended.create-idempotent` (one key, kept across a 503 retry), `unattended.create-reused-key` (422 `IDEMPOTENCY_KEY_REUSED`), `unattended.start-errors` (403 `RUN_AS_REQUIRED`, 422 `NO_UNATTENDED_PHASE`), `unattended.cancel` (`cancel().wait()` returns the cancelled run), `unattended.replay-default-version` (no `version` sent unless given), `unattended.watch-text` (`text()` ends at `unattended_run.ended`; `finalMessage()` returns the run's `result`), `unattended.watch-reset` (a `stream.reset` after a reconnect does not end the watch, which carries on to `unattended_run.ended`, and `wait()` returns the run; section 5, rule 9) and `unattended.list-filters` (`agentId`, `status`, the start-time window and pagination).
- **`send()`** on a conversation sends the message when it is called (in Rust, when the call is awaited, as every Rust request is). Its stream may be read or dropped; the message is sent either way, and `watch()` on the conversation shows the answer.
- **Attachments.** `send()` takes files in its `attachments` option, as `kb.documents.create` takes a file: `conversation.send('Does this leave form match our policy?', { attachments: ['./leave.pdf'] })` (Python `attachments=["./leave.pdf"]`, Go `WithAttachments(...)`, Rust `.attachments(...)`). Each entry is a file (any section 14 source) or the identifier of an upload the caller already made. The SDK reserves each file with CreateUpload and `purpose: {conversationId}` set to the conversation, so the agent's attachment settings are checked before any bytes are sent, sends the bytes as section 14 says, and then sends the message with `attachments` naming every upload in the order given. An upload identifier is passed through as it is. If any file fails to upload, the message is not sent and the call raises that file's error. The SDK does not check `maxFiles` itself; it limits the whole conversation, and the server refuses a message that would take the conversation over it. Each upload is used up when the message is saved, so sending the same files again uploads them again (conformance case `send.attachments`).
- **`.text()`** on the stream `send()` returns yields the text of each `text.delta` event in order, skipping every other event, and ends at `message.completed`; `message.failed` raises its error, as section 5.5 says (conformance case `send.text`).
- **Leaving a `send()` stream.** Breaking out of its events or its `.text()` leaves the connection open: `finalMessage()` (Python `final_message()`, Go `FinalMessage()`, Rust `final_message()`) then drains it, returns the completed message and closes it. A stream left without that closes when the caller closes it: TypeScript `stream.close()`, its abort signal or `await using`, Python leaving its context or `close()`, Go `Close()` or cancelling the context, Rust dropping it (conformance case `send.break-then-final`). A watch, which has no final event, closes as soon as it is left (`watch.break-closes`).
- **`download()`** calls GetDocumentDownload, which answers 200 with `{url, expiresAt}` as JSON, and returns that; it never follows a redirect, and the caller decides where the bytes go (conformance case `scope.download`). GetDocumentContent, the same address as a 302, is for links and command-line tools: a browser script cannot read a redirect's `Location`. It is a building block (`core.documents.content(kbId, documentId)`), which treats the 302 as success and returns its `Location` unfollowed, sending nothing to that address; no SDK's HTTP client follows redirects (conformance case `core.content-redirect`). In a browser, `fetch` sees only an opaque redirect (status 0, no `Location`), so the address cannot be read there: `core.documents.content()` raises `REDIRECT_UNREADABLE` with `status` 0, never retried, and its message points to `kb.documents(id).download()`.
- **Estimates** do no work and have no `wait()`. An estimate for a job that takes a file (`kb.documents.create.estimate(file)`, `doc.replace.estimate(file)`) takes the file and the estimate's own members only, and sends the file's description, never its bytes.
