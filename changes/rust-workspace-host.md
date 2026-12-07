---
type: fix
scope: rust
breaking: true
summary: the Rust client's workspace hostname is `workspace_host()`, so `workspace()` can be the workspace's calls, as in the other SDKs
---

- **The hostname is `workspace_host()`:** `Client::workspace()` returned the workspace hostname in Rust alone. It is
  now `Client::workspace_host()` (or `client.auth().workspace()`, as before). Change `client.workspace()` calls that
  read the hostname to `client.workspace_host()`. The name `workspace()` is kept for the workspace's own calls, which
  TypeScript and Python reach as `client.workspace` and Go as `c.Workspace`. See
  [The workspace](/getting-started/#the-workspace).
