---
type: feat
scope: rust
breaking: true
replaces: coding-agent-option, rust-workspace-host, sign-in-session-names, response-metadata-etag, wait-option-names, rust-phase-opening-input, sync-local-file, serialisation-failed, model-5-166-0
summary: the coding-agent option, `workspace_host()`, ETags, `WaitTimeout`, conflict errors, sync's `LocalFile`, the message scope and optional text follow the other SDKs and the API
---

- **The client:** the builder's `.agent("claude-code")` is now `.coding_agent("claude-code")`, as it names the AI coding
  agent driving your program, not a Caitlyn agent. The workspace's hostname is `client.workspace_host()` and
  `client.auth().workspace_host()`, where both were `workspace()`; `client.workspace()` is now the workspace's own
  calls, as `client.workspace` is in TypeScript and Python. See [The workspace](/getting-started/#the-workspace).
- **ETags:** `response_metadata().etag` is gone: read a thing's own `etag`, filled from the `ETag` header when the body
  has none, so `doc.response_metadata().and_then(|m| m.etag.clone())` becomes `doc.etag`. See
  [Conditional writes: ETags and If-Match](/errors/#conditional-writes-etags-and-if-match).
- **Errors:** `Error::Timeout` is now `Error::WaitTimeout`, as it is only ever a wait's limit passing; its code is still
  `WAIT_TIMEOUT`, and spans record its `error.type` as `WaitTimeout` (was `Timeout`), so update any trace query or
  dashboard that filters on it. `Error::Conflict` holds a `Box<ConflictError>`, which derefs to `ApiError`, so code that
  passes it on as a `Box<ApiError>` takes `e.api`. `ErrorCode::SERIALIZATION_FAILED` is now
  `ErrorCode::SERIALISATION_FAILED`. See [Errors the SDK raises itself](/errors/#errors-the-sdk-raises-itself) and
  [The fields](/errors/#the-fields).
- **Sync's files:** the `LocalFile` that `sync` passes to `external_id`, `source_url` and `metadata` has `path`, the
  document's path in the knowledge base, as in TypeScript and Go. Where it is on disk is `disk_path` and its size
  `byte_size`. `path` is still a `String`, so `std::fs::read(&f.path)` and `UploadFile::from_path(&f.path)` compile but
  look for the knowledge-base path on disk: change each `f.path` that means the file on disk to `f.disk_path`, and
  `f.size` to `f.byte_size`. `caitlyn_sdk_core::sync::walk` is no longer public. See
  [Keep a folder in step](/guides/load-documents/#keep-a-folder-in-step).
- **Members and text:** `PhaseOpening`'s `input_` is `input`, as the model names it. `send` and `save` take their text
  as `impl OptionalText` (a `&str`, `String`, `&String`, `Cow<str>`, `Box<str>` or `Option<String>`), where they took
  `impl Into<String>`: pass an `Option<&str>` as `opt.map(String::from)`, and any other string type as a `String`. See
  [PhaseOpening](/sdk/types/phase-opening/) and
  [Attach documents to a message](/guides/ask-an-agent/#attach-documents-to-a-message).
- **A conversation's message scope:** `MessageScope`, what `conversation.message(id)` returns, is now
  `ConversationMessageScope`. The calls are unchanged: change only a parameter, field or `use` that names the type.
  See [List messages](/sdk/list-messages/).
