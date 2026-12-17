#!/usr/bin/env bash
# The stamp-version job, for a stable release: stamps <version> into VERSION and every file that carries it
# (scripts/version.mjs release), and, when the model has an experimental operation, regenerates the stable channel
# (scripts/model-channel.mjs: the same model without the experimental operations and the shapes only they use) and
# runs the four language suites and the conformance check on it. The release commit (.releaserc.yml) carries what it
# wrote: the stamped files, the regenerated code (GENERATED), and build/stable-removed.txt, the generated files the
# stable channel no longer has, which scripts/release-stage.mjs deletes (an artifact can't carry a deletion).
#
# With no experimental operation the stable output is the beta output byte for byte (scripts/model-channel.test.mjs),
# so there is nothing to regenerate or test again: main's tree, which every suite passed, is the release.
#
#   scripts/stamp-stable.sh <version>    such as 0.12.0
set -euo pipefail
version="${1:?usage: scripts/stamp-stable.sh <version>}"
cd "$(dirname "$0")/.."
node scripts/version.mjs release "$version"
mkdir -p build
: > build/stable-removed.txt
if ! ops="$(node scripts/model-channel.mjs experimental)"; then
  echo "The model has no experimental operation: the stable output is main's, so nothing is regenerated."
  exit 0
fi
echo "Experimental, so left out of ${version}:"
while IFS= read -r op; do echo "  ${op#*#}"; done <<<"$ops"
# One path a line, none with a space, split into words below
generated="$(node scripts/model-channel.mjs generated)"
# VERSION now names a release, so every step below builds the stable channel
scripts/generate.sh
scripts/cli-tree.sh
node scripts/prepare-model.mjs
# The four language suites only, not the CLI's tests: those name operations (their own tests and hand-written commands
# such as apply), which a stable channel without the experimental ones may lack, and a release mustn't block on that.
# cli:test on main covers the CLI
scripts/model-main-suites.sh typescript python go rust
node scripts/check-conformance.mjs
# shellcheck disable=SC2086
git ls-files --deleted -- $generated > build/stable-removed.txt
echo "The stable channel regenerated and tested: $(wc -l < build/stable-removed.txt | tr -d ' ') generated file(s) removed (build/stable-removed.txt)."
