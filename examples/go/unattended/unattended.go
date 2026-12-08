// Package unattended holds the Unattended runs guide's code, one region each, with the region names every language's
// examples share: start-run, run-results, watch-run, reopen-run, cancel-run, replay-run, list-runs, schedule-trigger
// and webhook-trigger. scripts/test-go.sh builds and vets it against the SDK.
package unattended

import (
	"context"
	"fmt"
	"time"

	caitlyn "github.com/caitlyn-ai/sdk/go"
)

// StartRun starts a run of the agent's live version, with a document, and waits for it to end.
func StartRun(ctx context.Context, client *caitlyn.Client, agentID, contractID string) (*caitlyn.UnattendedRun, error) {
	// #region start-run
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
	// #endregion
	return done, nil
}

// RunResults lists the documents a run wrote, and where to download each.
func RunResults(ctx context.Context, client *caitlyn.Client, runID string) error {
	run := client.UnattendedRun(runID)
	// #region run-results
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
	// #endregion
	return nil
}

// WatchRun prints the answer as it is written, as a conversation's is.
func WatchRun(ctx context.Context, client *caitlyn.Client, runID string) error {
	// #region watch-run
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
	// #endregion
	return nil
}

// ReopenRun waits for a run with only its ID (a webhook handler, a restarted job).
func ReopenRun(ctx context.Context, client *caitlyn.Client, runID string) (*caitlyn.UnattendedRun, error) {
	// #region reopen-run
	run, err := client.UnattendedRun(runID).Wait(ctx, caitlyn.WithTimeout(30*time.Minute))
	if err != nil {
		return nil, err
	}
	fmt.Println(run.Status, run.Failure)
	// #endregion
	return run, nil
}

// CancelRun stops a run at its next step.
func CancelRun(ctx context.Context, client *caitlyn.Client, runID string) (*caitlyn.UnattendedRun, error) {
	// #region cancel-run
	started, err := client.UnattendedRun(runID).Cancel(ctx)
	if err != nil {
		return nil, err
	}
	cancelled, err := started.Wait(ctx) // the run, ended cancelled
	// #endregion
	return cancelled, err
}

// ReplayRun runs a run again: a new run, with the same message and documents.
func ReplayRun(ctx context.Context, client *caitlyn.Client, runID string) (*caitlyn.UnattendedRun, error) {
	// #region replay-run
	again, err := client.UnattendedRun(runID).Replay(ctx, nil) // the original run's version, unless you name one
	if err != nil {
		return nil, err
	}
	done, err := again.Wait(ctx)
	// #endregion
	return done, err
}

// ListRuns prints the runs of one agent that failed since midnight.
func ListRuns(ctx context.Context, client *caitlyn.Client, agentID string) error {
	// #region list-runs
	now := time.Now()
	midnight := time.Date(now.Year(), now.Month(), now.Day(), 0, 0, 0, 0, now.Location())
	failed := caitlyn.UnattendedRunStatusFailed
	for run, err := range client.UnattendedRuns.List(ctx, &caitlyn.ListUnattendedRunsInput{AgentID: &agentID, Status: &failed, EarliestStartedAt: &midnight}) {
		if err != nil {
			return err
		}
		fmt.Println(run.ID, run.StartedAt, run.Failure)
	}
	// #endregion
	return nil
}

// ScheduleTrigger starts a run every weekday at 7 am, Auckland time.
func ScheduleTrigger(ctx context.Context, client *caitlyn.Client, agentID string) (*caitlyn.UnattendedRunTrigger, error) {
	// #region schedule-trigger
	trigger, err := client.Agent(agentID).Live().UnattendedRunTriggers.Create(ctx, &caitlyn.CreateUnattendedRunTriggerInput{
		Title:    "Overnight contract review",
		Message:  "Review the supplier contracts that arrived overnight.",
		Schedule: &caitlyn.TriggerSchedule{Expression: "cron(0 7 ? * MON-FRI *)", TimeZone: caitlyn.Ptr("Pacific/Auckland")},
	})
	if err != nil {
		return nil, err
	}
	fmt.Println(trigger.Created.NextFiringAt)
	// #endregion
	return trigger.Created, nil
}

// WebhookTrigger starts a run each time your own system sends a signed webhook.
func WebhookTrigger(ctx context.Context, client *caitlyn.Client, agentID string) (*caitlyn.UnattendedRunTrigger, error) {
	// #region webhook-trigger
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
	// #endregion
	return trigger.Created, nil
}
