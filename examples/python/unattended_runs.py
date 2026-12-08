# The Unattended runs guide's code, one region each, with the same region names in every language: start-run,
# run-results, watch-run, reopen-run, cancel-run, replay-run, list-runs, schedule-trigger and webhook-trigger.
# scripts/test-python.sh type-checks this file against the SDK (pyright --strict).
from datetime import datetime

from caitlyn import Caitlyn, UnattendedRun, UnattendedRunTrigger


def start_run(caitlyn: Caitlyn, agent_id: str, contract_id: str) -> UnattendedRun:
    # #region start-run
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
    # #endregion
    return done


def run_results(caitlyn: Caitlyn, run_id: str) -> None:
    run = caitlyn.unattended_runs(run_id)
    # #region run-results
    for artefact in run.artefacts.list():
        download = run.artefacts(artefact.id).download()
        print(artefact.file_name, download.url, download.expires_at)  # the address works until expires_at
    # #endregion


def watch_run(caitlyn: Caitlyn, run_id: str) -> None:
    # #region watch-run
    with caitlyn.unattended_runs(run_id).watch() as stream:
        for text in stream.text():
            print(text, end="")
    # #endregion


def reopen_run(caitlyn: Caitlyn, run_id: str) -> UnattendedRun:
    # #region reopen-run
    run = caitlyn.unattended_runs(run_id).wait(timeout=1800)
    print(run.status, run.result.text if run.result else run.failure)
    # #endregion
    return run


def cancel_run(caitlyn: Caitlyn, run_id: str) -> UnattendedRun:
    # #region cancel-run
    cancelled = caitlyn.unattended_runs(run_id).cancel().wait()  # the run, ended cancelled
    # #endregion
    return cancelled


def replay_run(caitlyn: Caitlyn, run_id: str) -> UnattendedRun:
    # #region replay-run
    again = caitlyn.unattended_runs(run_id).replay()  # the original run's version, unless you name one
    done = again.wait()
    # #endregion
    return done


def list_runs(caitlyn: Caitlyn, agent_id: str) -> None:
    # #region list-runs
    midnight = datetime.now().astimezone().replace(hour=0, minute=0, second=0, microsecond=0)
    for run in caitlyn.unattended_runs.list(agent_id=agent_id, status="failed", earliest_started_at=midnight):
        print(run.id, run.started_at, run.failure.code if run.failure else None)
    # #endregion


def schedule_trigger(caitlyn: Caitlyn, agent_id: str) -> UnattendedRunTrigger:
    # #region schedule-trigger
    trigger = caitlyn.agents(agent_id).live.unattended_run_triggers.create(
        title="Overnight contract review",
        message="Review the supplier contracts that arrived overnight.",
        schedule={"expression": "cron(0 7 ? * MON-FRI *)", "timeZone": "Pacific/Auckland"},
    )
    print(trigger.created.next_firing_at)
    # #endregion
    return trigger.created


def webhook_trigger(caitlyn: Caitlyn, agent_id: str) -> UnattendedRunTrigger:
    # #region webhook-trigger
    trigger = caitlyn.agents(agent_id).live.unattended_run_triggers.create(
        title="New contract review",
        message="Review the contract in the delivery against our procurement policy.",
        webhook={"maxDeliveriesPerMinute": 30},
    )
    # The signing secret is in this response only: keep it where your sending system can read it
    if trigger.created.webhook:
        print(trigger.created.webhook.url, trigger.created.webhook.secret)
    # #endregion
    return trigger.created
