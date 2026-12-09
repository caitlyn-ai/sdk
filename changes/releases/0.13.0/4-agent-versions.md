---
type: feat
replaces: archive-restore-names, model-5-177-1, model-5-166-0
unbreaks: archive-restore-names
summary: a version can be archived and restored, has an ID that any call takes in place of its name, and can be deleted with its triggers
---

- **Archive and restore a version:** `versions(version).archive()` and `restore()` in TypeScript and Python,
  `Version(name).Archive(ctx)` and `Restore(ctx)` in Go, `version(name).archive()` and `restore()` in Rust, and
  `caitlyn agents versions archive` and `restore` in the CLI. See
  [Archive a version](/guides/change-an-agent-safely/#archive-a-version).
- **Versions have IDs:** every named version has a `versionId`, which any call that takes a version accepts in place of
  its name, and a version carried over without a name has only its ID. Live gives `liveVersionId`, and live's history
  `versionId` and `previousVersionId`. See
  [Keep the draft you tested](/guides/change-an-agent-safely/#keep-the-draft-you-tested).
- **Delete a version with its triggers:** deleting a version that unattended run triggers use is refused with
  `VERSION_IN_USE`, naming them, unless you ask to delete the triggers with it (`deleteTriggers`). See
  [Delete a version](/guides/change-an-agent-safely/#delete-a-version).
- **Edit a saved version, and list by status:** a version in `draft` status, saved and not yet published, can be
  edited with `versions(version).update(…)` (`Version(name).Update(ctx, in)` in Go, `version(name).update()` in Rust,
  `caitlyn agents versions update <agent>@<version>` in the CLI); a published version still never changes. Listing
  versions takes a `status` (`--status` in the CLI), and archived versions are listed only when it names `archived`.
  See [Edit a saved version](/sdk/update-agent-version/) and
  [Archive a version](/guides/change-an-agent-safely/#archive-a-version).
