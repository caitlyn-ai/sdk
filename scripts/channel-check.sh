#!/usr/bin/env bash
# Runs the generators for both channels (scripts/model-channel.mjs) and checks what each writes, in a copy of this
# checkout under build/channel-check (the checkout itself is left as it is). In the toolchain image: the CI job
# generate:channels, or locally `scripts/docker.sh scripts/channel-check.sh`.
#   1. The committed model, which has no experimental operation: the stable channel's generated code is the beta
#      channel's, byte for byte.
#   2. The fixture (scripts/model-channel-fixture.mjs): the committed model with GetExperimentalSummary, experimental.
#      The beta channel has it, and its own ExperimentalSummaryDetail, in the TypeScript, Python, Go and Rust SDKs and
#      the CLI's command manifest; the stable channel has neither, in any of them.
set -euo pipefail
cd "$(dirname "$0")/.."
src="$PWD"
copy="$src/build/channel-check"
rm -rf "$copy"
mkdir -p "$copy"
fail() { echo "channel-check: $*" >&2; exit 1; }
# The checkout's files as they are (tracked and new, never what .gitignore leaves out), without build/ or the CI
# caches under .cache/. One tar reads the whole list (-T): xargs would split a long list across several tars, whose
# concatenated archives the reading tar stops at the first end of, killing the rest with SIGPIPE.
git ls-files -z --cached --others --exclude-standard | grep -zv '^\(build\|\.cache\)/' > "$copy.files" || fail "git ls-files found no files to copy"
# (|| true: a failing tar must reach the check below, which says which, rather than end the script with set -e)
{ tar -cf - --null -T "$copy.files" | tar -xf - -C "$copy"; status=("${PIPESTATUS[@]}"); } || true
[ "${status[0]}" = 0 ] && [ "${status[1]}" = 0 ] || fail "copying the checkout into $copy failed: tar -c exit ${status[0]}, tar -x exit ${status[1]}"
rm -f "$copy.files"
cd "$copy"
mkdir -p build
generated="$(node scripts/model-channel.mjs generated)"
snapshot() {
  rm -rf "$1"
  mkdir -p "$1"
  # shellcheck disable=SC2086
  tar -cf - $generated | tar -xf - -C "$1"
}
gen() { SDK_CHANNEL="$1" scripts/generate.sh > "build/generate-$1-$2.log" 2>&1 || { cat "build/generate-$1-$2.log"; fail "generate.sh failed for the $1 channel ($2)"; }; }

echo "1. The committed model on both channels"
gen beta committed
snapshot build/beta
gen stable committed
snapshot build/stable
diff -r build/beta build/stable > build/channels.diff || { head -40 build/channels.diff; fail "with no experimental operation, the stable channel's generated code differs from the beta channel's"; }
echo "   the same, byte for byte"

echo "2. The fixture, with one experimental operation"
node scripts/model-channel-fixture.mjs model > /dev/null
# Where each generator writes the operation: TypeScript's command, Python's and Go's and Rust's method, the CLI's
# manifest entry, and the detail structure only it uses
check() {
  local want="$1" where
  for where in \
    "typescript/packages/sdk/src:GetExperimentalSummaryCommand" \
    "typescript/packages/sdk/src:ExperimentalSummaryDetail" \
    "python/caitlyn:experimental_summary" \
    "python/caitlyn:ExperimentalSummaryDetail" \
    "go:ExperimentalSummary" \
    "rust/caitlyn-sdk/src:experimental_summary" \
    "rust/caitlyn-sdk/src:ExperimentalSummaryDetail" \
    "cli/internal/spec/commands.json:GetExperimentalSummary"; do
    local path="${where%%:*}" term="${where#*:}"
    if grep -rqF "$term" "$path"; then
      [ "$want" = present ] || fail "the stable channel's $path has $term"
    else
      [ "$want" = absent ] || fail "the beta channel's $path has no $term"
    fi
  done
}
gen beta fixture
check present
echo "   beta: in every SDK and the CLI"
gen stable fixture
check absent
echo "   stable: in none of them"
echo "channel-check: both channels as they should be"
