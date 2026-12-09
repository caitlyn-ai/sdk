---
type: feat
replaces: model-5-177-1
summary: the workspace and its organisation have calls of their own, in every SDK and the CLI
---

- **Read the workspace and change its settings:** `workspace.get()` reads the workspace the client calls: its
  hostnames, its place in the organisation, the instance it runs on, its time zone and default agent, and, for a
  caller who can change the workspace, its settings. `workspace.update(…)` changes those settings, with an
  `If-Match`. It is `caitlyn.workspace` in TypeScript and Python, `client.Workspace` in Go and `client.workspace()` in
  Rust, and `caitlyn workspace get` and `caitlyn workspace update` in the CLI. See
  [Get the workspace](/sdk/get-workspace/) and [Update the workspace](/sdk/update-workspace/).
- **Its organisation:** `organisation.get()` reads the organisation the workspace belongs to, from any of its
  workspaces: its name and its primary workspace. It is `caitlyn.organisation` in TypeScript and Python,
  `client.Organisation` in Go and `client.organisation()` in Rust, and `caitlyn organisation get` in the CLI. See
  [Get the organisation](/sdk/get-organisation/).
