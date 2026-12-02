---
type: fix
scope: cli
summary: device sign-in finds the device authorisation endpoint in the workspace's OAuth metadata
---

- **Device sign-in follows the workspace:** `caitlyn auth login --device` reads the device authorisation endpoint
  from the workspace's OAuth authorisation server metadata (`/.well-known/oauth-authorization-server`) instead of
  building its address, so it keeps working when the workspace moves it. An endpoint on any other origin is refused
  before anything is sent to it, and a workspace whose metadata names none is said, by name, not to offer device
  sign-in yet. See [auth login](/cli/reference/auth/#login).
