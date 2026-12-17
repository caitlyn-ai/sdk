package spec

import "os"

// StaleEntriesEnv, set to "fail", makes the tests fail on a stale naming.yaml entry (one that names something the
// model doesn't have) rather than report it: `scripts/test-cli.sh --stale`, which the cli:stale-entries job runs.
const StaleEntriesEnv = "CAITLYN_CLI_STALE_ENTRIES"

// Reporter is the part of testing.TB that ReportStale uses.
type Reporter interface {
	Helper()
	Logf(format string, args ...any)
	Errorf(format string, args ...any)
}

// ReportStale reports a stale naming.yaml entry: a failure under StaleEntriesEnv=fail, otherwise a log line. A stale
// entry never fails an ordinary test run, so neither an entry added before the model has what it names nor a model
// that drops what an entry names blocks model:main (CONTRIBUTING.md, "When model:main fails on the CLI's tests").
func ReportStale(t Reporter, format string, args ...any) {
	t.Helper()
	if os.Getenv(StaleEntriesEnv) == "fail" {
		t.Errorf("stale naming.yaml entry: "+format, args...)
		return
	}
	t.Logf("stale naming.yaml entry (fails only under scripts/test-cli.sh --stale): "+format, args...)
}
