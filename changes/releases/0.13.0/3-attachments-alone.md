---
type: feat
replaces: model-5-166-0, archive-restore-names
summary: a message can carry attachments with no text, and a version can be saved without a name, in every SDK
---

- **Send attachments alone:** a message's text is optional when it has attachments, and `send` and `save` still take
  their text first. Leave it out with `send({ attachments })` in TypeScript, `send(attachments=[…])` in Python,
  `Send(ctx, "", caitlyn.WithAttachments(…))` in Go or `send(None).attachments(…)` in Rust. See
  [Attach documents to a message](/guides/ask-an-agent/#attach-documents-to-a-message).
- **Save without a name:** a version's name is optional too: `save()` with no name lets the server name it. See
  [Keep the draft you tested](/guides/change-an-agent-safely/#keep-the-draft-you-tested).
