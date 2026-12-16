---
description: "Run a Caitlyn agent with nobody watching, from a job, a webhook or a schedule: start a run, follow it, read what it produced, and cancel or replay it."
pageType: guide
sinceVersion: 5000163000000
resources:
  - agent
  - version
  - unattended-run
integrations: []
operations:
  - CreateUnattendedRun
  - GetUnattendedRun
  - WatchUnattendedRun
  - ListUnattendedRuns
  - ListUnattendedRunArtefacts
  - GetUnattendedRunArtefactDownload
  - CancelUnattendedRun
  - ReplayUnattendedRun
  - CreateUnattendedRunTrigger
  - SendUnattendedRunTriggerDelivery
productLinks:
  - https://docs.caitlyn.ai/agents/unattended-review-agents/ Let an agent run on its own
  - https://docs.caitlyn.ai/agents/unattended-runs/ Check what unattended runs did
  - https://docs.caitlyn.ai/policies/about-policies/ How policy sets check work against your rules
---

# Run an agent unattended

Give an agent a task and its documents, and let it work through its workflow with nobody watching: from a job, a
webhook handler or a schedule. You get the run back as data when it ends: its status, the agent's last message and
any documents it wrote.

In short: start a run on a version of the agent, wait for it to end, and read its result.

<!-- example: examples/typescript/unattended-runs.ts#start-run -->
```ts tab="TypeScript"
const run = await caitlyn.agents(agentId).live.unattendedRuns.create(
  {
    message: 'Review the attached contract against our procurement policy.',
    attachments: ['./supplier-contract.pdf'],
    title: 'Supplier contract review',
  },
  // The same key twice starts one run: a retried webhook or scheduler cannot start a second
  { idempotencyKey: `contract-${contractId}` },
);
const done = await run.wait({ timeoutMs: 30 * 60_000 }); // the run as it ended, whatever its status
if (done.status !== 'succeeded') throw new Error(`${done.failure?.code}: ${done.failure?.detail}`);
console.log(done.result?.text); // the agent's last message, with its citations
```
<!-- example: examples/python/unattended_runs.py#start-run -->
```python tab="Python"
run = caitlyn.agents(agent_id).live.unattended_runs.create(
    "Review the attached contract against our procurement policy.",
    attachments=["./supplier-contract.pdf"],
    title="Supplier contract review",
    # The same key twice starts one run: a retried webhook or scheduler cannot start a second
    idempotency_key=f"contract-{contract_id}",
)
done = run.wait(timeout=1800)  # the run as it ended, whatever its status
if done.status != "succeeded":
    raise RuntimeError(f"{done.failure.code}: {done.failure.detail}" if done.failure else done.status)
print(done.result.text if done.result else "")  # the agent's last message, with its citations
```
<!-- example: examples/go/unattended/unattended.go#start-run -->
```go tab="Go"
run, err := client.Agent(agentID).Live().UnattendedRuns.Create(ctx, &caitlyn.CreateUnattendedRunInput{
	Message:     "Review the attached contract against our procurement policy.",
	Attachments: []caitlyn.File{caitlyn.Path("./supplier-contract.pdf")},
	Title:       caitlyn.Ptr("Supplier contract review"),
}, caitlyn.WithIdempotencyKey("contract-"+contractID)) // the same key twice starts one run
if err != nil {
	return nil, err
}
done, err := run.Wait(ctx, caitlyn.WithTimeout(30*time.Minute)) // the run as it ended, whatever its status
if err != nil {
	return nil, err
}
if done.Status != caitlyn.UnattendedRunStatusSucceeded {
	return nil, fmt.Errorf("the run ended %s: %+v", done.Status, done.Failure)
}
fmt.Println(done.Result.Text) // the agent's last message, with its citations
```
<!-- example: examples/rust/src/unattended.rs#start-run -->
```rust tab="Rust"
let run = client
    .agent(agent_id)
    .live()
    .unattended_runs()
    .create("Review the attached contract against our procurement policy.")
    .attachments([Attachment::file("./supplier-contract.pdf")])
    .title("Supplier contract review")
    // The same key twice starts one run: a retried webhook or scheduler cannot start a second
    .idempotency_key(format!("contract-{contract_id}"))
    .await?;
// The run as it ended, whatever its status
let done = run.wait().timeout(Duration::from_secs(30 * 60)).await?;
match &done.result {
    Some(answer) if done.status.as_str() == "succeeded" => println!("{}", answer.text), // with its citations
    _ => eprintln!("the run ended {}: {:?}", done.status.as_str(), done.failure),
}
```

The steps below take this apart: what a run is, how it ends, following it, cancelling and running it again, finding
runs, and starting runs on a schedule or from a webhook.

<!-- not-available -->

## What an unattended run is

A run is one task for one version of an agent: `live`, `draft` or a version name, as a conversation is. It starts
with one message, the run's context and its documents, and the agent works through its workflow on its own.

- **Nobody answers its questions.** Only the workflow's unattended phases run. If the workflow reaches a phase that
  needs a person, the run ends `failed` with `needs_person`, naming the phase. Put what the agent would ask for in
  the run's `context` instead.
- **It acts as its version's role.** A run has the permissions and document access of the version's `runAs` role,
  not yours. A version with no `runAs` cannot run unattended (`RUN_AS_REQUIRED`), nor can one whose workflow has no
  unattended phase (`NO_UNATTENDED_PHASE`).
- **Starting it is safe to repeat.** Pass your own `Idempotency-Key`, such as the contract's or the delivery's ID:
  the same key gives the same run, so a retried job cannot start a second one. The SDKs retry the start with it.
- **It outlives your connection.** The start answers at once with the run, `pending`. The run carries on whether or
  not you watch it, and you can come back to it with its ID.

## How a run ends

`wait()` follows the run until it ends and returns it, whatever its status. It raises nothing for a run that failed:
a run's failure is data on the run, in `failure`, not an error.

| Status | Means |
| --- | --- |
| `pending` | Accepted; the workflow has not started its first phase. |
| `running` | The workflow is working through its phases. |
| `succeeded` | The workflow finished. `result` is the agent's last message, with its citations. |
| `failed` | It stopped short. `failure.code` says why, and `failure.phase` where. |
| `cancelled` | Someone cancelled it. |
| `interrupted` | The server running it went away. Run it again. |
| `untracked` | An older run with no recorded state. |

| `failure.code` | Means |
| --- | --- |
| `agent_aborted` | The agent stopped the run itself, and `detail` gives its reason. |
| `needs_person` | The workflow reached a phase that needs a person. |
| `step_limit_reached` | A phase ran out of steps before it finished. |
| `content_blocked` | A guardrail blocked the content. |
| `output_too_long` | The answer was longer than the agent may write. |
| `internal` | Something went wrong on our side: quote `detail`'s request ID to support. |

## Read what it produced

A run that wrote documents, such as a report, lists them as its artefacts. Each download gives an address for the
file and when that address stops working; your code fetches the bytes from it.

<!-- example: examples/typescript/unattended-runs.ts#run-results -->
```ts tab="TypeScript"
for await (const artefact of run.artefacts.list()) {
  const { url, expiresAt } = await run.artefacts(artefact.id).download();
  console.log(artefact.fileName, url, expiresAt); // the address works until expiresAt
}
```
<!-- example: examples/python/unattended_runs.py#run-results -->
```python tab="Python"
for artefact in run.artefacts.list():
    download = run.artefacts(artefact.id).download()
    print(artefact.file_name, download.url, download.expires_at)  # the address works until expires_at
```
<!-- example: examples/go/unattended/unattended.go#run-results -->
```go tab="Go"
for artefact, err := range run.Artefacts.List(ctx, nil) {
	if err != nil {
		return err
	}
	download, err := run.Artefact(artefact.ID).Download(ctx)
	if err != nil {
		return err
	}
	fmt.Println(artefact.FileName, download.URL, download.ExpiresAt) // the address works until ExpiresAt
}
```
<!-- example: examples/rust/src/unattended.rs#run-results -->
```rust tab="Rust"
let mut artefacts = run.artefacts().list().items();
while let Some(artefact) = artefacts.next().await {
    let artefact = artefact?;
    let download = run.artefact(artefact.id.clone()).download().await?;
    println!(
        "{} {} {}",
        artefact.file_name, download.url, download.expires_at
    ); // works until expires_at
}
```

The run's transcript is `messages`, the documents it started with are `attachments`, and any policy reviews it made
are `policyReviews`: a Policy Review phase in the agent's workflow checks the run's documents against a policy set,
and each review records what it found against that set's rules.

## Follow it as it works

A run's watch streams the same events as a conversation's answer: the phases, the tools and the text as it is
written. It starts with a snapshot of the run, carries on after a dropped connection without repeating anything, and
ends when the run does.

<!-- example: examples/typescript/unattended-runs.ts#watch-run -->
```ts tab="TypeScript"
for await (const text of caitlyn.unattendedRuns(runId).watch().text()) process.stdout.write(text);
```
<!-- example: examples/python/unattended_runs.py#watch-run -->
```python tab="Python"
with caitlyn.unattended_runs(run_id).watch() as stream:
    for text in stream.text():
        print(text, end="")
```
<!-- example: examples/go/unattended/unattended.go#watch-run -->
```go tab="Go"
stream, err := client.UnattendedRun(runID).Watch(ctx, nil)
if err != nil {
	return err
}
defer stream.Close()
for text, err := range caitlyn.Text(stream) {
	if err != nil {
		return err
	}
	fmt.Print(text)
}
```
<!-- example: examples/rust/src/unattended.rs#watch-run -->
```rust tab="Rust"
let mut text = client.unattended_run(run_id).watch().send().await?.text();
while let Some(t) = text.next().await {
    print!("{}", t?);
}
```

With only the run's ID, from a webhook handler or a job that restarted, reopen it and wait:

<!-- example: examples/typescript/unattended-runs.ts#reopen-run -->
```ts tab="TypeScript"
const run = await caitlyn.unattendedRuns(runId).wait({ timeoutMs: 30 * 60_000 });
console.log(run.status, run.result?.text ?? run.failure?.code);
```
<!-- example: examples/python/unattended_runs.py#reopen-run -->
```python tab="Python"
run = caitlyn.unattended_runs(run_id).wait(timeout=1800)
print(run.status, run.result.text if run.result else run.failure)
```
<!-- example: examples/go/unattended/unattended.go#reopen-run -->
```go tab="Go"
run, err := client.UnattendedRun(runID).Wait(ctx, caitlyn.WithTimeout(30*time.Minute))
if err != nil {
	return nil, err
}
fmt.Println(run.Status, run.Failure)
```
<!-- example: examples/rust/src/unattended.rs#reopen-run -->
```rust tab="Rust"
let run = client
    .unattended_run(run_id)
    .wait()
    .timeout(Duration::from_secs(30 * 60))
    .await?;
println!("{} {:?}", run.status.as_str(), run.failure);
```

## Cancel it, or run it again

Cancelling stops the run at its next step, and it ends `cancelled`. A run that is still going cannot be deleted
(`CONFLICT`): cancel it first.

<!-- example: examples/typescript/unattended-runs.ts#cancel-run -->
```ts tab="TypeScript"
const cancelled = await caitlyn.unattendedRuns(runId).cancel().wait(); // the run, ended cancelled
```
<!-- example: examples/python/unattended_runs.py#cancel-run -->
```python tab="Python"
cancelled = caitlyn.unattended_runs(run_id).cancel().wait()  # the run, ended cancelled
```
<!-- example: examples/go/unattended/unattended.go#cancel-run -->
```go tab="Go"
started, err := client.UnattendedRun(runID).Cancel(ctx)
if err != nil {
	return nil, err
}
cancelled, err := started.Wait(ctx) // the run, ended cancelled
```
<!-- example: examples/rust/src/unattended.rs#cancel-run -->
```rust tab="Rust"
let cancelled = client.unattended_run(run_id).cancel().await?.wait().await?; // the run, ended cancelled
```

Running it again starts a new run with the same message, context and documents. It uses the original run's version,
unless you name another.

<!-- example: examples/typescript/unattended-runs.ts#replay-run -->
```ts tab="TypeScript"
const again = await caitlyn.unattendedRuns(runId).replay(); // the original run's version, unless you name one
const done = await again.wait();
```
<!-- example: examples/python/unattended_runs.py#replay-run -->
```python tab="Python"
again = caitlyn.unattended_runs(run_id).replay()  # the original run's version, unless you name one
done = again.wait()
```
<!-- example: examples/go/unattended/unattended.go#replay-run -->
```go tab="Go"
again, err := client.UnattendedRun(runID).Replay(ctx, nil) // the original run's version, unless you name one
if err != nil {
	return nil, err
}
done, err := again.Wait(ctx)
```
<!-- example: examples/rust/src/unattended.rs#replay-run -->
```rust tab="Rust"
// The original run's version, unless you name one with .version(…)
let again = client.unattended_run(run_id).replay().await?;
let done = again.wait().await?;
```

## Find runs

List runs across agents, filtered by agent, status, trigger and when they started. `earliestStartedAt` includes the
time you give; `latestStartedAt` excludes it.

<!-- example: examples/typescript/unattended-runs.ts#list-runs -->
```ts tab="TypeScript"
const midnight = new Date(new Date().setHours(0, 0, 0, 0));
for await (const run of caitlyn.unattendedRuns.list({ agentId, status: 'failed', earliestStartedAt: midnight })) {
  console.log(run.id, run.startedAt, run.failure?.code, run.failure?.detail);
}
```
<!-- example: examples/python/unattended_runs.py#list-runs -->
```python tab="Python"
midnight = datetime.now().astimezone().replace(hour=0, minute=0, second=0, microsecond=0)
for run in caitlyn.unattended_runs.list(agent_id=agent_id, status="failed", earliest_started_at=midnight):
    print(run.id, run.started_at, run.failure.code if run.failure else None)
```
<!-- example: examples/go/unattended/unattended.go#list-runs -->
```go tab="Go"
now := time.Now()
midnight := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
failed := caitlyn.UnattendedRunStatusFailed
for run, err := range client.UnattendedRuns.List(ctx, &caitlyn.ListUnattendedRunsInput{AgentID: &agentID, Status: &failed, EarliestStartedAt: &midnight}) {
	if err != nil {
		return err
	}
	fmt.Println(run.ID, run.StartedAt, run.Failure)
}
```
<!-- example: examples/rust/src/unattended.rs#list-runs -->
```rust tab="Rust"
let since = chrono::Utc::now() - chrono::Duration::days(1);
let mut runs = client
    .unattended_runs()
    .list()
    .agent_id(agent_id)
    .status("failed")
    .earliest_started_at(since)
    .items();
while let Some(run) = runs.next().await {
    let run = run?;
    println!("{} {} {:?}", run.id, run.started_at, run.failure);
}
```

## Start runs on a schedule

A trigger starts a run of one agent version by itself, with the message, context and documents you give it. A
schedule trigger fires on an EventBridge Scheduler `cron(…)` or `rate(…)` expression, in the time zone you name.
Each run it starts names the trigger in `startedBy`.

<!-- example: examples/typescript/unattended-runs.ts#schedule-trigger -->
```ts tab="TypeScript"
const trigger = await caitlyn.agents(agentId).live.unattendedRunTriggers.create({
  title: 'Overnight contract review',
  message: 'Review the supplier contracts that arrived overnight.',
  schedule: { expression: 'cron(0 7 ? * MON-FRI *)', timeZone: 'Pacific/Auckland' },
});
console.log(trigger.created.nextFiringAt);
```
<!-- example: examples/python/unattended_runs.py#schedule-trigger -->
```python tab="Python"
trigger = caitlyn.agents(agent_id).live.unattended_run_triggers.create(
    title="Overnight contract review",
    message="Review the supplier contracts that arrived overnight.",
    schedule={"expression": "cron(0 7 ? * MON-FRI *)", "timeZone": "Pacific/Auckland"},
)
print(trigger.created.next_firing_at)
```
<!-- example: examples/go/unattended/unattended.go#schedule-trigger -->
```go tab="Go"
trigger, err := client.Agent(agentID).Live().UnattendedRunTriggers.Create(ctx, &caitlyn.CreateUnattendedRunTriggerInput{
	Title:    "Overnight contract review",
	Message:  "Review the supplier contracts that arrived overnight.",
	Schedule: &caitlyn.TriggerSchedule{Expression: "cron(0 7 ? * MON-FRI *)", TimeZone: caitlyn.Ptr("Pacific/Auckland")},
})
if err != nil {
	return nil, err
}
fmt.Println(trigger.Created.NextFiringAt)
```
<!-- example: examples/rust/src/unattended.rs#schedule-trigger -->
```rust tab="Rust"
let trigger = client
    .agent(agent_id)
    .live()
    .unattended_run_triggers()
    .create(
        "Overnight contract review",
        "Review the supplier contracts that arrived overnight.",
    )
    .schedule(TriggerSchedule {
        expression: "cron(0 7 ? * MON-FRI *)".into(),
        time_zone: Some("Pacific/Auckland".into()),
        ..Default::default()
    })
    .await?;
println!("{:?}", trigger.created().next_firing_at);
```

## Start runs from a webhook

A webhook trigger starts a run each time your own system sends it a signed delivery. Creating it answers with the
address to send to and a signing secret, once: keep the secret where the sending system can read it.

<!-- example: examples/typescript/unattended-runs.ts#webhook-trigger -->
```ts tab="TypeScript"
const trigger = await caitlyn.agents(agentId).live.unattendedRunTriggers.create({
  title: 'New contract review',
  message: 'Review the contract in the delivery against our procurement policy.',
  webhook: { maxDeliveriesPerMinute: 30 },
});
// The signing secret is in this response only: keep it where your sending system can read it
console.log(trigger.created.webhook?.url, trigger.created.webhook?.secret);
```
<!-- example: examples/python/unattended_runs.py#webhook-trigger -->
```python tab="Python"
trigger = caitlyn.agents(agent_id).live.unattended_run_triggers.create(
    title="New contract review",
    message="Review the contract in the delivery against our procurement policy.",
    webhook={"maxDeliveriesPerMinute": 30},
)
# The signing secret is in this response only: keep it where your sending system can read it
if trigger.created.webhook:
    print(trigger.created.webhook.url, trigger.created.webhook.secret)
```
<!-- example: examples/go/unattended/unattended.go#webhook-trigger -->
```go tab="Go"
trigger, err := client.Agent(agentID).Live().UnattendedRunTriggers.Create(ctx, &caitlyn.CreateUnattendedRunTriggerInput{
	Title:   "New contract review",
	Message: "Review the contract in the delivery against our procurement policy.",
	Webhook: &caitlyn.TriggerWebhook{MaxDeliveriesPerMinute: caitlyn.Ptr[int32](30)},
})
if err != nil {
	return nil, err
}
// The signing secret is in this response only: keep it where your sending system can read it
if w := trigger.Created.Webhook; w != nil {
	fmt.Println(w.URL, *w.Secret)
}
```
<!-- example: examples/rust/src/unattended.rs#webhook-trigger -->
```rust tab="Rust"
let trigger = client
    .agent(agent_id)
    .live()
    .unattended_run_triggers()
    .create(
        "New contract review",
        "Review the contract in the delivery against our procurement policy.",
    )
    .webhook(TriggerWebhook {
        max_deliveries_per_minute: Some(30),
        ..Default::default()
    })
    .await?;
// The signing secret is in this response only: keep it where your sending system can read it
if let Some(webhook) = &trigger.created().webhook {
    println!("{} {:?}", webhook.url, webhook.secret);
}
```

The SDKs have no method for sending a delivery: your sending system makes the request, signed as
[Standard Webhooks](https://www.standardwebhooks.com/) describes, with the `webhook-id`, `webhook-timestamp` and
`webhook-signature` headers. Any Standard Webhooks library signs it. Its JSON body, at most 16 KB, becomes a
`webhook` item of the run's context. For example, in Node with the `standardwebhooks` package:

```ts
import { Webhook } from 'standardwebhooks';

const body = JSON.stringify({ documentId: 'contract-42', path: '/contracts/acme.pdf' });
const id = `delivery-${crypto.randomUUID()}`; // the same id sent again returns the run it started
const timestamp = new Date();
const signature = new Webhook(process.env.TRIGGER_SECRET!).sign(id, timestamp, body);
await fetch(triggerUrl, {
  method: 'POST',
  headers: { 'content-type': 'application/json', 'webhook-id': id, 'webhook-timestamp': String(Math.floor(timestamp.getTime() / 1000)), 'webhook-signature': signature },
  body,
});
```

A delivery whose signature does not match, or whose timestamp is more than five minutes from now, is refused with
401. A disabled trigger refuses deliveries with 409, and one over its `maxDeliveriesPerMinute` with 429 and
`Retry-After`. See [Deliver a webhook to a trigger](/api/send-unattended-run-trigger-delivery/) for the request.
