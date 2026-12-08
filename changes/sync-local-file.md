---
type: feat
breaking: true
summary: a synced file is a `LocalFile` in every SDK, and Rust's `LocalFile.path` is the document's path, as in TypeScript and Go
---

- **Rust's `LocalFile.path` is where the document goes:** the file `sync` passes to `external_id`, `source_url` and
  `metadata` now has `path`, the document's path in the knowledge base (`/policies/hr/leave-policy.pdf`), as
  TypeScript's and Go's `LocalFile.path` is. Where it is on disk moved to `disk_path`, and `size` is `byte_size`, as
  the model and TypeScript say. Change `f.path` to `f.disk_path` and `f.size` to `f.byte_size`. `path` is now a
  `String`, which Rust's file functions still accept, so code that opens or reads `f.path` (`std::fs::read(&f.path)`,
  `UploadFile::from_path(&f.path)`) still compiles but looks for the knowledge-base path on disk and fails when it
  runs: look for `.path` in your `sync` callbacks and change each use that means the file on disk. The folder-walking
  function `caitlyn_sdk_core::sync::walk`, which `sync` uses, is no longer public. See
  [Keep a folder in step](/guides/load-documents/#keep-a-folder-in-step).
- **Python's `SyncFile` is `LocalFile`:** the file `sync` takes in a list, and passes to `key`, `source_url` and
  `metadata`, is called `LocalFile`, as in the other SDKs. Change `from caitlyn import SyncFile` to
  `from caitlyn import LocalFile`. Its members are unchanged: `relative_path` and `file`. See
  [Keep a folder in step](/guides/load-documents/#keep-a-folder-in-step).
- **What still differs:** beside `relative_path` and `path`, TypeScript's `LocalFile` has `name`, `byteSize`,
  `contentType` and `sha256`; Go's has `File`; Rust's has `disk_path` and `byte_size`. Python's has only
  `relative_path` and `file`, with no `path` yet. See [Keep a folder in step](/guides/load-documents/#keep-a-folder-in-step).
