---
type: fix
scope: cli
replaces: cli-unattended-run-wait
summary: --if-match takes an ETag without its quotes
---

- **ETags without their quotes:** `--if-match` quotes a bare ETag, so the value `--query etag` prints still matches
  when a shell strips its double quotes. A value that is already quoted, weak (`W/"…"`) or `*` is sent as given. See
  [Safe by default](/cli/#safe-by-default).
