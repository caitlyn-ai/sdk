---
type: fix
scope: cli
summary: wait and watch commands say what they work on, and command groups say what they cover
---

- **What a wait waits on:** the `wait` commands of knowledge bases, documents, folders, ingestion batches and
  unattended runs now say what they wait on, such as "Wait until nothing is running on the document", in their help,
  the docs and the CLI's machine-readable description. See
  [knowledge-bases documents wait](/cli/reference/knowledge-bases/documents/wait/).
- **What a watch watches:** `kb documents watch`, `kb folders watch` and `kb ingestion batches watch` say they watch
  a document, a folder or an ingestion batch, where each said "Watch a knowledge base", and their help opens "Watches
  one document in a knowledge base" (or folder, or ingestion batch). `kb watch`'s help opens "Watches a whole
  knowledge base". See
  [knowledge-bases documents watch](/cli/reference/knowledge-bases/documents/watch/).
- **What a group covers:** the command groups that said only "Work with workspace", "Work with unattended runs" and
  the like now say what they are for, such as "The workspace you're signed in to, and its settings". See
  [unattended-runs](/cli/reference/unattended-runs/).
