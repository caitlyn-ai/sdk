//! The Unattended runs guide's code, one region each, with the region names every language's examples share:
//! start-run, run-results, watch-run, reopen-run, cancel-run, replay-run, list-runs, schedule-trigger and
//! webhook-trigger. scripts/test-rust.sh runs clippy over them.
use caitlyn_sdk::{
    Attachment, Client, Error, TriggerSchedule, TriggerWebhook, UnattendedRun,
    UnattendedRunTrigger,
};
use std::time::Duration;

/// Starts a run of the agent's live version, with a document, and waits for it to end.
pub async fn start_run(
    client: &Client,
    agent_id: &str,
    contract_id: &str,
) -> Result<UnattendedRun, Error> {
    // #region start-run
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
    // #endregion
    Ok(done)
}

/// The documents a run wrote, and where to download each.
pub async fn run_results(client: &Client, run_id: &str) -> Result<(), Error> {
    let run = client.unattended_run(run_id);
    // #region run-results
    let mut artefacts = run.artefacts().list().items();
    while let Some(artefact) = artefacts.next().await {
        let artefact = artefact?;
        let download = run.artefact(artefact.id.clone()).download().await?;
        println!(
            "{} {} {}",
            artefact.file_name, download.url, download.expires_at
        ); // works until expires_at
    }
    // #endregion
    Ok(())
}

/// The answer as it is written, as a conversation's is.
pub async fn watch_run(client: &Client, run_id: &str) -> Result<(), Error> {
    // #region watch-run
    let mut text = client.unattended_run(run_id).watch().send().await?.text();
    while let Some(t) = text.next().await {
        print!("{}", t?);
    }
    // #endregion
    Ok(())
}

/// With only the run's ID (a webhook handler, a restarted job).
pub async fn reopen_run(client: &Client, run_id: &str) -> Result<UnattendedRun, Error> {
    // #region reopen-run
    let run = client
        .unattended_run(run_id)
        .wait()
        .timeout(Duration::from_secs(30 * 60))
        .await?;
    println!("{} {:?}", run.status.as_str(), run.failure);
    // #endregion
    Ok(run)
}

/// Stops a run at its next step.
pub async fn cancel_run(client: &Client, run_id: &str) -> Result<UnattendedRun, Error> {
    // #region cancel-run
    let cancelled = client.unattended_run(run_id).cancel().await?.wait().await?; // the run, ended cancelled
                                                                                 // #endregion
    Ok(cancelled)
}

/// Runs a run again: a new run, with the same message and documents.
pub async fn replay_run(client: &Client, run_id: &str) -> Result<UnattendedRun, Error> {
    // #region replay-run
    // The original run's version, unless you name one with .version(…)
    let again = client.unattended_run(run_id).replay().await?;
    let done = again.wait().await?;
    // #endregion
    Ok(done)
}

/// The runs of one agent that failed in the last day.
pub async fn list_runs(client: &Client, agent_id: &str) -> Result<(), Error> {
    // #region list-runs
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
    // #endregion
    Ok(())
}

/// A run every weekday at 7 am, Auckland time.
pub async fn schedule_trigger(
    client: &Client,
    agent_id: &str,
) -> Result<UnattendedRunTrigger, Error> {
    // #region schedule-trigger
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
    // #endregion
    Ok(trigger.into_created())
}

/// A run each time your own system sends a signed webhook.
pub async fn webhook_trigger(
    client: &Client,
    agent_id: &str,
) -> Result<UnattendedRunTrigger, Error> {
    // #region webhook-trigger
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
    // #endregion
    Ok(trigger.into_created())
}
