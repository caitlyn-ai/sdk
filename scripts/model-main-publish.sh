#!/usr/bin/env bash
# model:main's last step (scripts/model-main.sh): commits the tested tree to main, tags it with the beta, and pushes
# both, or neither. release:beta (scripts/release-beta.sh) publishes its beta through it too.
#
#   scripts/model-main-publish.sh <version> <base> <push-url> <branch>
#   scripts/model-main-publish.sh - <base> <push-url> <branch>
#
# <version> is the beta (0.12.0-beta.1), <base> the commit of <branch> the job started from, and <push-url> the
# repository it pushes to. `-` in place of a version commits a model change that changes no package as
# `docs(model): …`, with no tag: a release happens only when a package changes (scripts/package-inputs.mjs). With
# DOCUMENTATION_ONLY=yes (scripts/model-main.sh), the model changed only in its documentation and the packages only in
# their doc comments: the commit is docs(model) too, with no tag, and its `Release: none` trailer keeps every release
# from counting it (scripts/package-inputs.mjs noRelease). scripts/model-main-publish.test.mjs runs it against a local
# bare repository.
#
# The beta's commit and tag say they came from an app commit (APP_COMMIT) unless the caller says otherwise:
# BETA_SUBJECT, BETA_BODY and BETA_TAG_MESSAGE are the commit's subject and body and the tag's message, and RETRY_NOTE
# ends the message when main moved (release:beta's: it tags what main had, not an app model).
#
# What it commits is what the suites tested. It stages the generated code, the model and every file
# scripts/version.mjs stamps (`node scripts/version.mjs files`, so a file added there is committed with no change
# here), and refuses to commit while any other tracked file differs from <base>: such a file was tested but would
# not be committed. The first model:main run committed without conformance/rust/Cargo.lock, examples/rust/Cargo.lock
# and cli/internal/spec/commands.json, so its tag named 0.11.0 in them and failed release:version.
#
# Main must not have moved. The suites ran on <base>, so a commit on a newer main would be a tree nobody tested, and
# a merge would be one too. When main has moved it stops, pushing nothing, and the job is retried: a retry starts
# from the newest main and regenerates (or finds nothing to do when that main already has the model). The check
# narrows the window; `git push --atomic` closes it. A main that moves between the check and the push makes the push
# non-fast-forward, and the atomic push then refuses the tag too, so no path leaves the tag without main. The first
# run pushed without --atomic: the tag landed and main was refused.
set -euo pipefail
version="${1:?usage: model-main-publish.sh <version> <base> <push-url> <branch>}"
base="${2:?usage: model-main-publish.sh <version> <base> <push-url> <branch>}"
push_url="${3:?usage: model-main-publish.sh <version> <base> <push-url> <branch>}"
branch="${4:?usage: model-main-publish.sh <version> <base> <push-url> <branch>}"
cd "$(dirname "$0")/.."

[ "$(git rev-parse HEAD)" = "$(git rev-parse "$base")" ] || {
  echo "HEAD is $(git rev-parse --short HEAD), not ${base:0:12}: the job's checkout has moved. Nothing was committed or pushed." >&2
  exit 1
}

# One path a line, none with a space, split into words below
stamped="$(node scripts/version.mjs files)"
if [ "$version" = - ]; then node scripts/version.mjs check; else node scripts/version.mjs check "$version"; fi
# shellcheck disable=SC2086
git add -A -- model typescript python go rust conformance/cases codegen cli/internal/spec $stamped
unstaged="$(git diff --name-only)"
if [ -n "$unstaged" ]; then
  echo "These tracked files changed during the job but are not part of what model:main commits, so the commit would" >&2
  echo "not be the tree the suites tested. Nothing was committed or pushed. Add them to scripts/model-main-publish.sh" >&2
  echo "if they belong in the commit, or stop the step that changes them:" >&2
  while IFS= read -r file; do echo "  $file" >&2; done <<<"$unstaged"
  exit 1
fi

if [ "$version" = - ] && [ "${DOCUMENTATION_ONLY:-}" = yes ]; then
  git commit -q -m "docs(model): the model of app commit ${APP_COMMIT:0:12}, which changes only documentation" \
    -m "Pulled by the model:main job (pipeline ${CI_PIPELINE_ID:-local}); every suite passed. Only the model's documentation changed (smithy.api#documentation and #examples, scripts/model-diff.mjs documentationOnly), so the packages differ from main only in their doc comments: there is no beta, the docs read the new model, and the next release ships the comments with whatever else it has." \
    -m "Release: none (only the model's documentation changed)"
  refs=("HEAD:refs/heads/${branch}")
elif [ "$version" = - ]; then
  git commit -q -m "docs(model): the model of app commit ${APP_COMMIT:0:12}, which changes no package" \
    -m "Pulled by the model:main job (pipeline ${CI_PIPELINE_ID:-local}); every suite passed. No package's inputs changed (scripts/package-inputs.mjs), so there is no beta: the docs read the new model."
  refs=("HEAD:refs/heads/${branch}")
else
  # STABLE_RELEASE=none (scripts/model-main.sh): the beta changes only experimental operations, which the stable
  # channel leaves out, and, for the stable channel, at most documentation (STABLE_RELEASE_REASON=documentation), so
  # scripts/release-analyzer.mjs doesn't count this commit for a stable release
  trailers="Beta: v${version}"
  reason="only experimental operations changed, which a stable release leaves out"
  [ "${STABLE_RELEASE_REASON:-}" != documentation ] || reason="for the stable channel, only documentation changed"
  [ "${STABLE_RELEASE:-}" != none ] || trailers="${trailers}
Stable-Release: none (${reason})"
  app="${APP_COMMIT:-}"
  subject="feat(model): regenerate the SDKs from app commit ${app:0:12}"
  body="Built from the app's model by the model:main job (pipeline ${CI_PIPELINE_ID:-local}); every suite passed."
  tag_message="Beta ${version}, from app commit ${APP_COMMIT:-}"
  git commit -q -m "${BETA_SUBJECT:-$subject}" -m "${BETA_BODY:-$body}" -m "$trailers"
  git tag -a "v${version}" -m "${BETA_TAG_MESSAGE:-$tag_message}" HEAD
  refs=("HEAD:refs/heads/${branch}" "refs/tags/v${version}")
fi
what="${branch} $(git rev-parse --short HEAD)"; [ "$version" = - ] || what="${what} and v${version}"

remote="$(git ls-remote "$push_url" "refs/heads/${branch}" | cut -f1)"
if [ "$remote" != "$(git rev-parse "$base")" ]; then
  echo "${branch} moved while this job ran: it was ${base:0:12} and is now ${remote:0:12}. The suites tested a tree on" >&2
  retry="Retry this job: it starts again from the newest ${branch}, and does nothing if that already has the model of app commit ${APP_COMMIT:-}."
  echo "${base:0:12}, so nothing was pushed: no commit and no tag. ${RETRY_NOTE:-$retry}" >&2
  exit 1
fi

# Both refs, or neither: a ref the server refuses (main moved after the check above) refuses the tag with it
if ! git push --atomic -q "$push_url" "${refs[@]}"; then
  echo "The push was refused, so nothing changed: not ${what} (an atomic push). If ${branch} moved after the" >&2
  echo "check, retry this job: it starts again from the newest ${branch}." >&2
  exit 1
fi
echo "Pushed ${what}."
