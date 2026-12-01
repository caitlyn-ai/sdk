#!/usr/bin/env bash
# The release:beta job: cuts the next beta, v<next>-beta.<n>, from main as this pipeline tested it, so a fix or a
# feature merged here reaches a beta without waiting for the app to change its model. Started by hand from a main
# pipeline, once its suites and conformance have passed.
#
# It cuts one only when something that makes a release merged since the tag before it (the newest beta of <next>, or
# the last stable release; scripts/next-beta.sh): the release notes have an entry for it (scripts/release-notes.mjs
# since-beta, the Changelog's Unreleased entry: a releasing commit that changed a package, a change file that isn't
# `entry: none`, or the model's changes), and a package's inputs differ (scripts/package-inputs.mjs). Otherwise it says
# why and exits 0, tagging nothing.
#
# The beta is published as model:main publishes one (scripts/model-main-publish.sh): a commit on main that stamps the
# beta's version into every file that carries one (scripts/version.mjs release), so main names the newest beta and
# the tag's tree passes release:version, tagged and pushed with main atomically, and only while main is still the
# commit this pipeline tested; then the Go module's tag (scripts/go-tag.mjs). The commit is `build(beta): …`, which
# makes no release of its own, never semantic-release's `chore(release): …`; CHANGELOG.md is a stable release's. The
# tag then publishes the beta as any beta tag does: PyPI, crates.io and npm's staging from the GitHub mirror, and its
# GitLab release (release:gitlab-beta).
#
# History: the CI checkout is 20 commits deep. It fetches the tag before by name and deepens main's history only as far
# as that tag (scripts/git-history.mjs), never --unshallow. Needs GITLAB_TOKEN, as model:main does, to push main and
# the protected v* tags. scripts/release-beta.test.mjs runs it against local repositories.
set -euo pipefail
: "${GITLAB_TOKEN:?GITLAB_TOKEN is not set}" "${CI_SERVER_HOST:?}" "${CI_PROJECT_PATH:?}" "${CI_DEFAULT_BRANCH:?}"
cd "$(dirname "$0")/.."
# PUSH_URL: another repository to push to (scripts/release-beta.test.mjs uses a local one)
push_url="${PUSH_URL:-https://oauth2:${GITLAB_TOKEN}@${CI_SERVER_HOST}/${CI_PROJECT_PATH}.git}"
base="$(git rev-parse HEAD)"

lines="$(scripts/next-beta.sh "$push_url")"
version="$(sed -n 1p <<<"$lines")"
from="$(sed -n 2p <<<"$lines")"
echo "The next beta is ${version}; it would follow ${from}."

# The tag before, by name, and main's history down to it: no further
connected="$(FROM="$from" node --input-type=module -e "
  import { gitHistory } from './scripts/git-history.mjs';
  console.log(gitHistory().connect(process.env.FROM, 'HEAD'));
")"
case "$connected" in
  true) ;;
  false)
    echo "${from} is not in the history of this pipeline's commit (${base:0:12}): it is older than the newest beta. Run" >&2
    echo "release:beta from a pipeline of the newest ${CI_DEFAULT_BRANCH}. Nothing was tagged." >&2
    exit 1 ;;
  *)
    echo "This checkout is shallow, and deepening it to ${from} failed, so what merged since can't be told. Nothing was" >&2
    echo "tagged; retry the job." >&2
    exit 1 ;;
esac

# What merged since: the release notes' entries, and the packages whose inputs changed
notes="$(node scripts/release-notes.mjs since-beta "${from#v}")"
changed="$(node scripts/package-inputs.mjs changed "$from")"
if [ -z "$notes" ]; then
  echo "Nothing that makes a release has merged since ${from}: no releasing commit that changed a package, and no"
  echo "change file with an entry (an \`entry: none\` one makes none). No beta to cut."
  exit 0
fi
if [ -z "$changed" ]; then
  echo "No package's inputs changed since ${from} (scripts/package-inputs.mjs), so there is nothing new to publish."
  echo "No beta to cut."
  exit 0
fi
echo "Beta ${version}, from ${CI_DEFAULT_BRANCH} at ${base:0:12}. The packages it changes:"
while IFS= read -r line; do echo "  $line"; done <<<"$changed"
echo "Its notes:"
printf '%s\n' "$notes" | sed 's/^/  /'

node scripts/version.mjs release "$version"
git config user.name "Caitlyn SDK bot"
git config user.email "sdk-bot@noreply.${CI_SERVER_HOST}"
BETA_SUBJECT="build(beta): v${version}, from ${CI_DEFAULT_BRANCH} at ${base:0:12}" \
BETA_BODY="Cut by the release:beta job (pipeline ${CI_PIPELINE_ID:-local}) from what ${CI_DEFAULT_BRANCH} had since ${from}, which that pipeline's suites tested. It stamps the beta's version; the changes are the commits before it." \
BETA_TAG_MESSAGE="Beta ${version}, from ${CI_DEFAULT_BRANCH} at ${base}" \
RETRY_NOTE="Run release:beta again from a pipeline of the newest ${CI_DEFAULT_BRANCH}, once its suites have passed." \
  scripts/model-main-publish.sh "$version" "$base" "$push_url" "$CI_DEFAULT_BRANCH"
node scripts/go-tag.mjs "$version"
