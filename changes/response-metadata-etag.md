---
type: fix
breaking: true
summary: Python's and Rust's response metadata no longer carry an ETag: a thing's ETag is its `etag` field, as in TypeScript and Go
---

- **Read the ETag from the thing:** `response_metadata.etag` (Python) and `response_metadata().etag` (Rust) are
  gone. Every thing that has an ETag carries it as its own `etag` field, filled from the `ETag` header when the body
  has none, so change `doc.response_metadata.etag` to `doc.etag` (Python) and
  `doc.response_metadata().and_then(|m| m.etag.clone())` to `doc.etag` (Rust). See
  [Conditional writes: ETags and If-Match](/errors/#conditional-writes-etags-and-if-match).
