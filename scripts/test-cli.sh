#!/usr/bin/env bash
# The CLI's tests (cli/), as model:main runs them beside the four language suites (scripts/model-main-suites.sh), so
# a model the CLI can't take never reaches main: a command group or wait with no help of its own in cli/naming.yaml
# (TestGroupsSayWhatTheyCover, TestWaitAndWatchLinesSayWhatTheyWorkOn), a docs snapshot that no longer matches.
# Without the race detector, which cli:test adds: a model changes the CLI's data, not its concurrency, and the race
# detector doubles the run.
#
# A naming.yaml entry that names something the model doesn't have (yet, or any more) is stale: the CLI ignores it and
# these tests only log it, so neither side blocks the other (CONTRIBUTING.md, "When model:main fails on the CLI's
# tests"). With --stale, the two packages whose tests check naming.yaml (internal/spec and internal/commands/describe)
# run, and a stale entry fails them: the cli:stale-entries job, which is allowed to fail, so a stale entry shows as a
# warning on every pipeline until it is taken out. The full run builds two packages at a time (-p 2), as the Go
# suite does beside it, so the five suites share the runner's cores.
#
#   scripts/test-cli.sh            every CLI test
#   scripts/test-cli.sh --stale    fail on a stale naming.yaml entry
set -euo pipefail
cd "$(dirname "$0")/../cli"
if [ "${1:-}" = --stale ]; then
  CAITLYN_CLI_STALE_ENTRIES=fail go test -count=1 ./internal/spec/ ./internal/commands/describe/
else
  go test -p 2 -count=1 ./...
fi
