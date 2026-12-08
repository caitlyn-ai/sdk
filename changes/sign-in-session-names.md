---
type: fix
breaking: true
summary: the sign-in session's hostname is `workspaceHost` in every SDK, and Python's session `mode` is the mode's name
---

- **The session's `workspace` is now `workspaceHost`:** the client's hostname is `workspace_host()` in Rust and the
  workspace's calls are `workspace`, so the session's hostname takes the same name. Change TypeScript
  `caitlyn.auth.workspace` to `caitlyn.auth.workspaceHost`, Python `caitlyn.auth.workspace` to
  `caitlyn.auth.workspace_host`, and Rust `client.auth().workspace()` to `client.auth().workspace_host()`. See
  [The workspace](/getting-started/#the-workspace).
- **Python: `auth.mode` is the mode's name:** `caitlyn.auth.mode` was the sign-in mode object you passed; it is now
  its name, `"token"`, `"clientCredentials"`, `"oauth"`, `"awsIam"`, `"workloadIdentity"` or `"session"`, as in the
  other SDKs, and `None` with an `httpx.Auth` of your own. Keep the mode object you created if you need its settings.
  See [Rules every credential follows](/authentication/#rules-every-credential-follows).
