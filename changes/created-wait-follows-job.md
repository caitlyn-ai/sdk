---
type: fix
scope: typescript
summary: the wait on a created document or folder raises the job the create started, however you call it
---

- **A failed job is raised:** `(await kb.documents.create(file)).wait()` and `(await kb.folders.create(path)).wait()`
  now follow the job the create started, as `kb.documents.create(file).wait()` and the other SDKs do. Before, a job
  that had already failed when the wait began was taken for history, so the wait returned the document or folder
  instead of raising the job's error. See [Load documents](/guides/load-documents/#wait-until-it-is-indexed).
