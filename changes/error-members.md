---
type: feat
summary: every SDK now gives an error's extra details as typed fields (for example, `ConflictError.unattendedRunTriggers`)
---

- **Typed error members in Go and Rust:** when an error shape models members beyond the problem-details fields,
  the Go and Rust SDKs now generate them as typed fields read from the problem body, as TypeScript and Python
  already do. In Go they are fields of the error's struct, beside the embedded `*APIError`. In Rust the error's
  variant holds a struct named after the error, which derefs to `ApiError`, so existing code that reads `e.status`
  or `e.code` keeps working. See [The fields](/errors/#the-fields).
- **Python reads them as their types:** a member that is a list of structures is now a list of models, not of
  dictionaries. A value that is not the documented type is `None`, and stays in `raw`. See
  [The fields](/errors/#the-fields).
