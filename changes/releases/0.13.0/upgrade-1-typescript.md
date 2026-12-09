---
type: feat
scope: typescript
breaking: true
replaces: typescript-transport, typescript-tracing-options, coding-agent-option, sign-in-session-names, serialisation-failed, server-version, wait-option-names
summary: the transport client, the tracing and coding-agent options and the session's hostname have the names the other SDKs give them
---

- **`caitlyn.client` is now `caitlyn.transport`:** the transport client the standalone operation functions take, so
  `client` means the top-level client in every SDK. Change `getAgent(caitlyn.client, input)` to
  `getAgent(caitlyn.transport, input)`; `createCaitlynClient()` is unchanged. See
  [Make a first call](/getting-started/#make-a-first-call).
- **Tracing options at the top level:** change `new Caitlyn({ …, telemetry: { tracerProvider } })` to
  `new Caitlyn({ …, tracerProvider })`, and `telemetry: { enabled: false }` to `tracing: false`, as the other SDKs
  take them; in the CLI "telemetry" means the usage data sent to Caitlyn. See [Telemetry](/telemetry/).
- **`agent` is now `codingAgent`:** the client option names the AI coding agent driving your program, such as Claude
  Code, not a Caitlyn agent. Change `agent: 'claude-code'` to `codingAgent: 'claude-code'`; the user agent still ends
  `agent/claude-code`. See [Name your application](/getting-started/#name-your-application).
- **`caitlyn.auth.workspace` is now `caitlyn.auth.workspaceHost`:** the sign-in session's hostname, as `workspace` is
  the workspace's own calls. See [The workspace](/getting-started/#the-workspace).
- **`SERIALISATION_FAILED`:** the code for a request that cannot be serialised was spelt `SERIALIZATION_FAILED`.
  Change comparisons to `ErrorCode.SERIALISATION_FAILED`. See
  [Errors the SDK raises itself](/errors/#errors-the-sdk-raises-itself).
- **Nothing to change, but new:** `caitlyn.serverVersion` is the `Caitlyn-Api-Version` the server last reported,
  as in the other SDKs, and `WaitTimeoutError` is exported, so test `err instanceof WaitTimeoutError` rather than
  `err.name === 'TimeoutError'`. See [Versions and older servers](/getting-started/#versions-and-older-servers) and
  [Errors the SDK raises itself](/errors/#errors-the-sdk-raises-itself).
