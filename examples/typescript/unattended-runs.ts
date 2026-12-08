// The Unattended runs guide's code, one region each, with the region names every language's examples share:
// start-run, run-results, watch-run, reopen-run, cancel-run, replay-run, list-runs, schedule-trigger and
// webhook-trigger. scripts/test-typescript.sh type-checks this file against the SDK.
import type { Caitlyn } from '@caitlyn-ai/sdk';

/** Starts a run of the agent's live version, with a document, and waits for it to end. */
export async function startRun(caitlyn: Caitlyn, agentId: string, contractId: string) {
  // #region start-run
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
  // #endregion
  return run;
}

/** The documents a run wrote, and where to download each. */
export async function runResults(caitlyn: Caitlyn, runId: string) {
  const run = caitlyn.unattendedRuns(runId);
  // #region run-results
  for await (const artefact of run.artefacts.list()) {
    const { url, expiresAt } = await run.artefacts(artefact.id).download();
    console.log(artefact.fileName, url, expiresAt); // the address works until expiresAt
  }
  // #endregion
}

/** The answer as it is written, as a conversation's is. */
export async function watchRun(caitlyn: Caitlyn, runId: string) {
  // #region watch-run
  for await (const text of caitlyn.unattendedRuns(runId).watch().text()) process.stdout.write(text);
  // #endregion
}

/** With only the run's ID (a webhook handler, a reloaded page). */
export async function reopenRun(caitlyn: Caitlyn, runId: string) {
  // #region reopen-run
  const run = await caitlyn.unattendedRuns(runId).wait({ timeoutMs: 30 * 60_000 });
  console.log(run.status, run.result?.text ?? run.failure?.code);
  // #endregion
  return run;
}

/** Stops a run at its next step. */
export async function cancelRun(caitlyn: Caitlyn, runId: string) {
  // #region cancel-run
  const cancelled = await caitlyn.unattendedRuns(runId).cancel().wait(); // the run, ended cancelled
  // #endregion
  return cancelled;
}

/** Runs a run again: a new run, with the same message and documents. */
export async function replayRun(caitlyn: Caitlyn, runId: string) {
  // #region replay-run
  const again = await caitlyn.unattendedRuns(runId).replay(); // the original run's version, unless you name one
  const done = await again.wait();
  // #endregion
  return done;
}

/** The runs of one agent that failed since midnight. */
export async function listRuns(caitlyn: Caitlyn, agentId: string) {
  // #region list-runs
  const midnight = new Date(new Date().setHours(0, 0, 0, 0));
  for await (const run of caitlyn.unattendedRuns.list({ agentId, status: 'failed', earliestStartedAt: midnight })) {
    console.log(run.id, run.startedAt, run.failure?.code, run.failure?.detail);
  }
  // #endregion
}

/** A run every weekday at 7 am, Auckland time. */
export async function scheduleTrigger(caitlyn: Caitlyn, agentId: string) {
  // #region schedule-trigger
  const trigger = await caitlyn.agents(agentId).live.unattendedRunTriggers.create({
    title: 'Overnight contract review',
    message: 'Review the supplier contracts that arrived overnight.',
    schedule: { expression: 'cron(0 7 ? * MON-FRI *)', timeZone: 'Pacific/Auckland' },
  });
  console.log(trigger.created.nextFiringAt);
  // #endregion
  return trigger;
}

/** A run each time your own system sends a signed webhook. */
export async function webhookTrigger(caitlyn: Caitlyn, agentId: string) {
  // #region webhook-trigger
  const trigger = await caitlyn.agents(agentId).live.unattendedRunTriggers.create({
    title: 'New contract review',
    message: 'Review the contract in the delivery against our procurement policy.',
    webhook: { maxDeliveriesPerMinute: 30 },
  });
  // The signing secret is in this response only: keep it where your sending system can read it
  console.log(trigger.created.webhook?.url, trigger.created.webhook?.secret);
  // #endregion
  return trigger;
}
