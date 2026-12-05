#!/usr/bin/env bash
# Publishes the docs kit (docs/kit, @custom-d/caitlyn-docs-kit) to this project's package registry, unless the registry
# already has its version (docs-kit:publish, on main). The job's own token publishes to its own project; it is written to
# a throwaway npm config, never to the repository.
#
# Another site installs it with, in its .npmrc:
#   @custom-d:registry=https://git.customd.com/api/v4/projects/<this project's id>/packages/npm/
# and, in CI, an _authToken line with its own CI_JOB_TOKEN (this project lets that project's jobs read its packages).
set -euo pipefail
cd "$(dirname "$0")/../docs/kit"
: "${CI_API_V4_URL:?run in CI}" "${CI_PROJECT_ID:?run in CI}" "${CI_JOB_TOKEN:?run in CI}"
name=$(node -p "require('./package.json').name")
version=$(node -p "require('./package.json').version")
registry="${CI_API_V4_URL}/projects/${CI_PROJECT_ID}/packages/npm/"
config=$(mktemp)
trap 'rm -f "$config"' EXIT
printf '@custom-d:registry=%s\n%s:_authToken=%s\n' "$registry" "${registry#https:}" "$CI_JOB_TOKEN" > "$config"
if npm view "$name@$version" version --userconfig "$config" > /dev/null 2>&1; then
  echo "docs-kit: $name@$version is already in the package registry; bump docs/kit/package.json's version to publish a change."
  exit 0
fi
npm publish --userconfig "$config"
echo "docs-kit: published $name@$version"
