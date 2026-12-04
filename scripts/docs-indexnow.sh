#!/usr/bin/env sh
# Sends the IndexNow request docs:build wrote (scripts/docs-build.mjs, build/docs/indexnow.json): the live site's new
# and changed pages. No file means nothing changed. Never fails the job: a refused or lost request leaves the pages to
# the sitemap, which every crawler reads anyway.
#
#   scripts/docs-indexnow.sh build/docs/indexnow.json
set -u
body="${1:?Usage: docs-indexnow.sh <request file>}"
if [ ! -f "$body" ]; then
  echo "docs-indexnow: no new or changed pages"
  exit 0
fi
# 200 accepted, 202 accepted while the key is checked; anything else is logged
status=$(curl -sS -o /dev/null -w '%{http_code}' --max-time 30 -X POST -H 'Content-Type: application/json; charset=utf-8' --data-binary "@$body" https://api.indexnow.org/indexnow) || status="no answer"
case "$status" in
  200|202) echo "docs-indexnow: IndexNow accepted the list (HTTP $status)" ;;
  *) echo "docs-indexnow: warning: IndexNow did not accept the list (HTTP $status); the sitemap still lists every page" ;;
esac
exit 0
