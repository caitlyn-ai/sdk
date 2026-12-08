---
type: fix
breaking: true
summary: a wait's timeout and progress options and its timeout error have one name in every SDK
---

- **Go: `WithTimeLimit` is now `WithTimeout`, and `WithProgress` is now `WithOnProgress`:** the names the other SDKs
  use (`timeoutMs`, `timeout`, `.timeout()`; `onProgress`, `on_progress`, `.on_progress()`), and the one Go's own sync
  and batch upload options already use for progress. Change `Wait(ctx, caitlyn.WithTimeLimit(d))` to
  `Wait(ctx, caitlyn.WithTimeout(d))` and `caitlyn.WithProgress(fn)` to `caitlyn.WithOnProgress(fn)`. If you
  read `core.WaitSettings` yourself, its fields are now `Timeout` and `OnProgress` (were `TimeLimit` and `Progress`).
  See [Wait until it is indexed](/guides/load-documents/#wait-until-it-is-indexed).
- **Rust: `Error::Timeout` is now `Error::WaitTimeout`:** it is only ever a wait's limit passing (a request that
  times out is `Error::Connection`). Change `Error::Timeout` to `Error::WaitTimeout` in your `match` arms. Its code is
  still `WAIT_TIMEOUT`, and spans now record its `error.type` as `WaitTimeout` (was `Timeout`), so update any trace
  query or dashboard that filters on it. See [Errors the SDK raises itself](/errors/#errors-the-sdk-raises-itself).
- **TypeScript: `WaitTimeoutError` is exported:** `import { WaitTimeoutError } from '@caitlyn-ai/sdk'` and test
  `err instanceof WaitTimeoutError`, rather than `err.name === 'TimeoutError'`. Nothing to change. See
  [Errors the SDK raises itself](/errors/#errors-the-sdk-raises-itself).
