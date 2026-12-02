---
type: feat
breaking: true
summary: a version's archive and restore are archive() and restore(), and TypeScript sends attachments alone with send({ attachments })
---

- **Archive and restore a version:** `versions(version).archive()` and `restore()` in TypeScript and Python,
  `Version(name).Archive(ctx)` and `Restore(ctx)` in Go, `version(name).archive()` and `restore()` in Rust, and
  `caitlyn agents versions archive` and `restore` in the CLI. Before this release, `main` named them
  `archiveAgent` and `restoreAgent` (`archive_agent`, `ArchiveAgent`, `archive-agent`): change those calls. See
  [Archive a version](/guides/change-an-agent-safely/#archive-a-version).
- **Attachments alone in TypeScript:** `send({ attachments })` sends a message with no text, without `undefined`
  first. `send(text, { attachments })` is unchanged. See
  [Attach documents to a message](/guides/ask-an-agent/#attach-documents-to-a-message).
- **An error's own members are only their type in TypeScript:** a member such as `unattendedRunTriggers` that is
  null or not its kind (an array, an object, or the scalar's type) is `undefined`, as in the other SDKs, and stays in
  the body as received. See [The fields](/errors/#the-fields).
