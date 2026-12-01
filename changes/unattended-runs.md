---
type: feat
scope: model
commit: 4a42be11776d3b53b44a3a035adebf9023fd3d5e
summary: run an agent unattended, and start its runs on a schedule or from a webhook, in every SDK
---

- **Run an agent unattended:** `unattendedRuns.create(…)` on any version of an agent starts a run that works through
  its workflow on its own and carries on whether or not you watch it. Starting it is safe to repeat: the SDKs send an
  `Idempotency-Key`, yours if you give one, and keep it when they retry. See
  [Run an agent unattended](/guides/run-an-agent-unattended/).
- **Wait for its end, whatever it is:** a run's `wait()` returns the run once it has ended, `succeeded` with its
  result or `failed`, `cancelled` or `interrupted`, and raises nothing: a run's failure is data on the run. See
  [How a run ends](/guides/run-an-agent-unattended/#how-a-run-ends).
- **Follow it as it works:** `watch()` streams the run's answer as it is written and reconnects where it left off,
  repeating no text. See [Follow it as it works](/guides/run-an-agent-unattended/#follow-it-as-it-works).
- **Cancel it, or run it again:** `cancel()` stops a run and `replay()` starts it again, on its own version or
  another. See [Cancel it, or run it again](/guides/run-an-agent-unattended/#cancel-it-or-run-it-again).
- **Start runs on a schedule or from a webhook:** a version's `unattendedRunTriggers` start runs for you, on a
  schedule or each time your own system sends the trigger a signed delivery. See
  [Start runs on a schedule](/guides/run-an-agent-unattended/#start-runs-on-a-schedule) and
  [Start runs from a webhook](/guides/run-an-agent-unattended/#start-runs-from-a-webhook).
