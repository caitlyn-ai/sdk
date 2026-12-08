---
type: fix
scope: typescript
breaking: true
summary: TypeScript's client takes `tracerProvider` and `tracing` at the top level, as the other SDKs take their tracing options
---

- **`telemetry: { tracerProvider }` is now `tracerProvider`, and `telemetry: { enabled: false }` is now
  `tracing: false`:** the other SDKs take the tracer provider as a client option of its own, and in the CLI
  "telemetry" means the usage data sent to Caitlyn. Change `new Caitlyn({ …, telemetry: { tracerProvider } })` to
  `new Caitlyn({ …, tracerProvider })`, and `telemetry: { enabled: false }` to `tracing: false`. See
  [Telemetry](/telemetry/).
