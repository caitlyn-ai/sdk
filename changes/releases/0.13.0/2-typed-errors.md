---
type: feat
replaces: error-members, archive-restore-names, model-5-166-0
summary: every SDK gives an error's extra details as typed fields, such as the triggers that keep a version from being deleted
---

- **Typed error members in Go and Rust:** when an error has details beyond the problem-details fields, Go and Rust now
  read them from the problem body as typed fields, as TypeScript and Python already did. In Go they are fields of the
  error's struct, beside the embedded `*APIError`; in Rust the error's variant holds a struct named after the error,
  which derefs to `ApiError`, so code that reads `e.status` or `e.code` keeps working. See
  [The fields](/errors/#the-fields).
- **The triggers that keep a version from being deleted:** a 409 `VERSION_IN_USE` from deleting a version that
  unattended run triggers use lists them: `unattendedRunTriggers` in TypeScript, `unattended_run_triggers` in Python and
  Rust (`Error::Conflict(e)`), `ConflictError.UnattendedRunTriggers` in Go. See [The fields](/errors/#the-fields).
- **Only their own type:** a member that is null or not its documented type is `undefined` in TypeScript and `None` in
  Python, and stays in the body as received (`raw` in Python). Python reads a member that is a list of structures as a
  list of models, not of dictionaries. See [The fields](/errors/#the-fields).
