---
type: fix
scope: typescript
breaking: true
summary: TypeScript's transport client is `caitlyn.transport`, so `client` means the top-level client in every SDK
---

- **`caitlyn.client` is now `caitlyn.transport`:** the transport client the standalone operation functions take was
  `caitlyn.client`, while in Go and Rust `Client` is the top-level client itself. Change `caitlyn.client` to
  `caitlyn.transport`, for example `getAgent(caitlyn.transport, input)` and `caitlyn.transport.config`.
  `createCaitlynClient()` is unchanged. See [Make a first call](/getting-started/#make-a-first-call).
