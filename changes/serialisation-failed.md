---
type: feat
breaking: true
summary: the error code for a request that cannot be serialised is `SERIALISATION_FAILED`
---

- **`SERIALISATION_FAILED`:** the code the SDKs raise when a request cannot be serialised was spelt
  `SERIALIZATION_FAILED`, the only code not in the API's own spelling. Its constant is now
  `ErrorCode.SERIALISATION_FAILED` in TypeScript and Python, `ErrorCodeSerialisationFailed` in Go and
  `ErrorCode::SERIALISATION_FAILED` in Rust. Change code that compares an error's `code` with the old string or
  constant. See [Errors the SDK raises itself](/errors/#errors-the-sdk-raises-itself).
