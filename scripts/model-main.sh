#!/usr/bin/env bash
# The model:main job: the app's main pipeline triggers it after a merge that changes the app's Smithy model, with
# APP_COMMIT set to that app commit. It builds the model from that commit, regenerates every SDK from it, runs the
# TypeScript, Python, Go and Rust suites and the CLI's tests (at once) and the conformance check, and only when all of
# them pass commits the new snapshot and generated code straight to main and tags that commit with a beta version,
# v<next>-beta.<n>.
#
# A beta only when a package changed (scripts/package-inputs.mjs): after generating, it compares what each package
# is built from with main.
#   - A package differs: the beta, as above. Unless the model changed only in its documentation:
#   - A package differs, but only because the model's documentation did (scripts/model-diff.mjs documentationOnly:
#     the models are the same once smithy.api#documentation and #examples are taken off, keeping what a generator
#     reads from them, such as an upload purpose, and once each side's @since("next") is stamped with its lock's
#     stampNext), so the packages differ only in their doc comments and help text: the snapshot and the regenerated
#     code are committed with no tag, as docs(model), once the suites pass, so the docs read it. Its `Release: none`
#     trailer keeps the next stable release from counting it (scripts/release-analyzer.mjs), which ships the comments
#     with whatever else it has. No release.
#   - No package differs, but the model does (model/ apart from its lock, such as a trait only the docs read, or a
#     change to a permission that is not used in any command, which the CLI's manifest leaves out: codegen/cli's
#     CommandManifest): the snapshot is committed with no tag, as docs(model), once the suites pass, so the docs read
#     it. No release, so no beta is published.
#   - Neither differs (the app's model is main's, and only the lock's record of where it came from would change):
#     nothing is committed, and the job passes. The lock already describes that model, and a commit would be noise.
#
# It builds the beta channel, every public operation, experimental ones too (scripts/model-channel.mjs), whatever
# VERSION is: main holds the stable channel's output after a release. When the beta changes only what the stable
# channel leaves out (an experimental operation's), or, for the stable channel, only documentation (scripts/
# model-channel.mjs stable-change), the commit says so with a `Stable-Release: none` trailer, and
# scripts/release-analyzer.mjs doesn't count it: the stable release changes only once the operation is promoted.
#
# The model belongs to the app; this job is the only way a model change reaches the SDK's main. A change to the
# SDK's own code (generator, runtimes, docs) goes through a merge request as usual.
#
# The beta tag publishes Python (PyPI) and Rust (crates.io) from the GitHub mirror, and tags Go (go/v<version>), with
# no one involved. It stages npm under the `beta` dist-tag, for a maintainer to approve on npmjs.com (CONTRIBUTING.md,
# "Betas"). A stable release is the manual `release` job on a main pipeline.
#
# <next> is the minor version after the last stable tag; <n> counts that version's beta tags. Needs
# GITLAB_TOKEN (the release job's project access token: Maintainer, write_repository and api), which may push to
# main and create the protected v* tags, and a way to read the app's repository: APP_READ_USER and APP_READ_TOKEN, or
# a job token the app project allows.
set -euo pipefail
: "${APP_COMMIT:?APP_COMMIT is not set: the app commit whose model to build}"
: "${GITLAB_TOKEN:?GITLAB_TOKEN is not set}" "${CI_SERVER_HOST:?}" "${CI_PROJECT_PATH:?}" "${CI_DEFAULT_BRANCH:?}"
root="$(cd "$(dirname "$0")/.." && pwd)"
export SDK_CHANNEL=beta
cd "$root"
# The app's repository is internal, and a pipeline started with the app's trigger token runs as this project's bot,
# which cannot be a member of the app, so its job token cannot read it. APP_READ_USER and APP_READ_TOKEN (masked and
# protected project variables) are a read_repository deploy token on the app; without them the job token is used.
if [ -n "${APP_READ_TOKEN:-}" ]; then
  app_auth="${APP_READ_USER:?APP_READ_USER is not set: the username of the deploy token}:${APP_READ_TOKEN}"
else
  app_auth="gitlab-ci-token:${CI_JOB_TOKEN:-}"
fi
app_repo="${APP_REPO:-https://${app_auth}@${CI_SERVER_HOST}/custom-d/caitlyn/platform/caitlyn.git}"
# PUSH_URL: another repository to fetch from and push to (scripts/model-main.test.mjs uses a local one)
push_url="${PUSH_URL:-https://oauth2:${GITLAB_TOKEN}@${CI_SERVER_HOST}/${CI_PROJECT_PATH}.git}"

# Start from the newest main: the job runs one at a time (resource_group), but main may have moved since it started.
# It may move again while the suites run; scripts/model-main-publish.sh then pushes nothing.
# Main's newest commit only: the job reads main's tree and pushes one commit on it, and the release tags' names come
# from ls-remote below. No tags and no history are fetched (CI clones 20 deep on purpose; scripts/git-history.mjs).
git fetch -q --no-tags --depth=1 "$push_url" "$CI_DEFAULT_BRANCH"
git checkout -q -B "$CI_DEFAULT_BRANCH" FETCH_HEAD
base="$(git rev-parse HEAD)"

# The app's model at APP_COMMIT, built with the app's own build script (the toolchain image has Java and Smithy).
app="$(mktemp -d)"
trap 'rm -rf "$app"' EXIT
git -C "$app" init -q
git -C "$app" remote add origin "$app_repo"
git -C "$app" sparse-checkout set --no-cone /smithy/ /package.json
git -C "$app" fetch -q --depth 1 origin "$APP_COMMIT"
git -C "$app" checkout -q FETCH_HEAD
# The commit itself, lower-case hex, whatever named it (a branch, an upper-case sha, when started by hand): the commit
# subjects carry it, and scripts/package-inputs.mjs matches the documentation-only one by it
APP_COMMIT="$(git -C "$app" rev-parse HEAD)"
(cd "$app" && bash smithy/scripts/build.sh)

scripts/model-pull.sh --prerelease "$app/smithy"
# Generated at main's version (VERSION), so what differs from main is what the model changed
scripts/generate.sh
# The CLI's description of itself for the docs (docs/cli/tree.json), which names the commands the model gives it
scripts/cli-tree.sh
changed="$(node scripts/package-inputs.mjs changed "$base")"
mkdir -p build/model-main
git show "${base}:model/model.json" > build/model-main/base-model.json
git show "${base}:model/model.lock.json" > build/model-main/base-model.lock.json
# Only the model's documentation changed: the packages differ from main only in their doc comments. Only an exact
# `yes` skips the beta: any other answer cuts one, as before this check existed.
docs_only=no
[ -z "$changed" ] || docs_only="$(node scripts/model-diff.mjs documentation-only build/model-main/base-model.json model/model.json \
  build/model-main/base-model.lock.json model/model.lock.json)"
# This job generates the beta channel. After a stable release, main holds the stable channel's code (VERSION is a
# release), which leaves out experimental operations: with one in the model, the packages differ from main by that
# operation's code too, not only doc comments, so it is a beta, as before. With no experimental operation the two
# channels' code is the same byte for byte (scripts/model-channel.mjs), and a model that differs only in documentation
# has the same operations on both sides, so this one check decides it. Only `experimental` exiting 1 (none) counts as
# none.
if [ "$docs_only" = yes ] && [ "$(SDK_CHANNEL='' node scripts/model-channel.mjs channel)" != beta ]; then
  experimental=0
  node scripts/model-channel.mjs experimental model/model.json > /dev/null || experimental=$?
  if [ "$experimental" != 1 ]; then
    docs_only=no
    echo "Only the model's documentation changed, but main holds the stable channel's code (VERSION $(cat VERSION)) and"
    echo "the model has an experimental operation, which this job generates: the packages differ by more than doc comments."
  fi
fi
if [ -n "$changed" ] && [ "$docs_only" != yes ]; then
  # From the release tags' names (scripts/next-beta.sh, which release:beta shares)
  version="$(scripts/next-beta.sh "$push_url" | sed -n 1p)"
  echo "Beta ${version}, from app commit ${APP_COMMIT}. The packages it changes:"
  while IFS= read -r line; do echo "  $line"; done <<<"$changed"
  # Does the stable channel change too? The same stable model gives the same stable output from these generators; one
  # that differs only in documentation gives stable packages that differ only in doc comments, which make no release
  # of their own (as a docs(model) commit's don't).
  stable="$(node scripts/model-channel.mjs stable-change build/model-main/base-model.json \
    build/model-main/base-model.lock.json model/model.json model/model.lock.json)"
  if [ "$stable" = same ]; then
    export STABLE_RELEASE=none
    echo "It changes only the beta channel (experimental operations): the commit says Stable-Release: none, and the"
    echo "next stable release doesn't count it."
  elif [ "$stable" = documentation ]; then
    export STABLE_RELEASE=none STABLE_RELEASE_REASON=documentation
    echo "For the stable channel it changes only documentation (the rest is experimental operations, or code main's"
    echo "stable channel lacks): the commit says Stable-Release: none, and the next stable release doesn't count it."
  fi
  node scripts/version.mjs release "$version"
elif [ -n "$changed" ] && [ "$docs_only" = yes ]; then
  version=-
  export DOCUMENTATION_ONLY=yes
  echo "App commit ${APP_COMMIT} changes only the model's documentation, so these packages differ from main only in"
  echo "their doc comments:"
  while IFS= read -r line; do echo "  $line"; done <<<"$changed"
  echo "It is committed as docs(model), with no beta, and says Release: none, so no stable release counts it."
elif ! git diff --quiet -- model ':(exclude)model/model.lock.json' || [ -n "$(git ls-files --others --exclude-standard -- model)" ]; then
  version=-
  echo "App commit ${APP_COMMIT} changes the model but no package: it is committed as docs(model), with no beta."
else
  echo "App commit ${APP_COMMIT}'s model changes no package and nothing in model/ apart from the lock's record of"
  echo "where it came from: main already has it. Nothing to commit or tag."
  exit 0
fi

# Every error code in the model has its text, which the docs build and the release notes need: checked before the
# suites, so a model that would break them on main is never committed (scripts/error-code-texts.mjs)
node scripts/error-code-texts.mjs
node scripts/prepare-model.mjs
# Every page the docs generate from this model gets a meta description the docs build takes, 110 to 160 characters: a
# summary of a few words gives one too short, which would fail docs:build and docs:publish on main. It names each such
# operation or type, its summary and its length, for the summary to be lengthened in the app's model
# (scripts/model-descriptions.mjs; it reads prepare-model's build/model/model.json and the regenerated docs/cli/tree.json)
node scripts/model-descriptions.mjs
# The suites, at once, each with its own log (scripts/model-main-suites.sh), then the conformance check
scripts/model-main-suites.sh
node scripts/check-conformance.mjs
git config user.name "Caitlyn SDK bot"
git config user.email "sdk-bot@noreply.${CI_SERVER_HOST}"
# Commits what the suites tested and pushes main and the tag atomically, only if main is still at $base
scripts/model-main-publish.sh "$version" "$base" "$push_url" "$CI_DEFAULT_BRANCH"
[ "$version" = - ] || node scripts/go-tag.mjs "$version"
