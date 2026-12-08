---
type: feat
scope: rust
breaking: true
summary: Rust's `PhaseOpening` member is `input`, as the model names it
---

- **`input`, not `input_`:** the Rust SDK renamed the model's `PhaseOpening.input` to `input_`, because the
  generated code used `input` for a name of its own. It no longer renames a member for that. Change
  `opening.input_` to `opening.input`. See [PhaseOpening](/sdk/types/phase-opening/).
