---
type: fix
scope: python
breaking: true
summary: Python's client takes `request_timeout` for its API calls and needs a `workspace` and `auth`, as the other SDKs do
---

- **`timeout=` is now `request_timeout=`:** the client's `timeout` was how long each API call waits, while a wait's
  `wait(timeout=)` is how long the whole wait may take. Change `Caitlyn(…, timeout=30)` to
  `Caitlyn(…, request_timeout=30)` (and the same on `AsyncCaitlyn`). `wait(timeout=)` and `planned(timeout=)` are
  unchanged. See [The request timeout](/retries/#the-request-timeout).
- **`workspace` and `auth` are required:** a client is for one workspace and signs in to it, as in TypeScript, Go and
  Rust. `Caitlyn(endpoint=…)` alone, or a client with no `workspace` or no `auth` (left out, or passed as `None`),
  now raises `TypeError`. Pass both, and keep
  `endpoint=` only to send requests somewhere else, such as a proxy: `Caitlyn(workspace="your-company.caitlyn.ai",
  auth=Token(os.environ["CAITLYN_TOKEN"]), endpoint="http://localhost:3000/api")`. See
  [The workspace](/getting-started/#the-workspace).
