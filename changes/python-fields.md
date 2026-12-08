---
type: feat
scope: python
breaking: true
summary: Python reads a phase's, an unattended run's and a trigger's `fields` as `fields`, the name it takes them by
---

- **`fields`, not `fields_`:** `Phase`, `UnattendedRun` and `UnattendedRunTrigger` called the model's `fields`
  member `fields_`, though their inputs take `fields=`. Change `run.fields_` to `run.fields` on what `get()` and
  `list()` return; on the scope `create` returns, it is `run.created.fields`. The other SDKs already say `fields`
  (`Fields` in Go). See [UnattendedRun](/sdk/types/unattended-run/).
