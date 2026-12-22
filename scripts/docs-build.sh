#!/usr/bin/env bash
# Builds the developer docs into build/docs (scripts/docs-build.mjs): installs the site's pinned packages
# (docs/site/package-lock.json), prepares the model, fetches the latest published model, then builds. Nothing after
# that fetch needs the network.
set -euo pipefail
cd "$(dirname "$0")/.."
(cd docs/site && npm ci --no-audit --no-fund --silent)
# The beta channel's model, whatever VERSION is: the docs document every public operation, and say which are
# experimental, in the SDK betas only (scripts/model-channel.mjs)
SDK_CHANNEL=beta node scripts/prepare-model.mjs > /dev/null
# Which operations workspaces serve, and since which release, comes from the latest published model, not the snapshot
# (scripts/docs-model.mjs, publishedModel). If it can't be read, the docs fall back to the snapshot's own @since.
rm -f build/published-model.json
if scripts/model-latest.sh build/published-model.json; then
  echo "Availability: from the latest published model ($(node --input-type=module -e "const { publishedModel } = await import('./scripts/docs-model.mjs'); console.log(publishedModel().since.size)") operations served)."
else
  echo "warning: could not read the latest published model, so availability comes from the snapshot's own @since (model/model.lock.json: $(node -p "require('./model/model.lock.json').version ?? 'unpublished'")). Pages may say an operation is not available when a release already serves it." >&2
fi
# The CLI's channel pointers, and in CI the release tags and the history down to the last stable release (a build that publishes stops when it
# can't read them)
scripts/docs-build-inputs.sh
# The docs kit's tests (docs/kit), then the site's: heading ids, language tabs, and the API reference (which reads the
# prepared model)
(cd docs/kit && npm test --silent)
node --test scripts/docs-footer-changed.test.mjs scripts/docs-footer-current.test.mjs scripts/docs-reference.test.mjs
(cd docs/site && npm test --silent)
node scripts/docs-build.mjs
