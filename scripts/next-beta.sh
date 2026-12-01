#!/usr/bin/env bash
# The next beta, from the release tags at <push-url> (their names only, from ls-remote: nothing is fetched). Prints two
# lines: the beta's version, <next>-beta.<n>, and the tag it follows.
#
#   scripts/next-beta.sh <push-url>
#
# <next> is the minor version after the last stable tag, and <n> one more than the betas of <next> so far, whichever
# job made them: model:main (scripts/model-main.sh) for an app model change, release:beta (scripts/release-beta.sh) for
# what merged to main. The tag it follows is the newest of those betas, or the last stable tag when there is none yet.
set -euo pipefail
push_url="${1:?usage: next-beta.sh <push-url>}"
tags="$(git ls-remote --tags --refs "$push_url" 'v*' | sed 's#.*refs/tags/##')"
stable="$({ grep -E '^v[0-9]+\.[0-9]+\.[0-9]+$' <<<"$tags" || true; } | sort -V | tail -1 | sed 's/^v//')"
[ -n "$stable" ] || { echo "next-beta: ${push_url%%@*}… has no stable release tag (vX.Y.Z) to count from" >&2; exit 1; }
next="$(node -p "const [a, b] = '${stable}'.split('.').map(Number); \`\${a}.\${b + 1}.0\`")"
betas="$({ grep -E "^v${next//./\\.}-beta\.[0-9]+$" <<<"$tags" || true; } | sort -V)"
count="$(grep -c . <<<"$betas" || true)"
echo "${next}-beta.$((count + 1))"
newest="$(tail -1 <<<"$betas")"
echo "${newest:-v${stable}}"
