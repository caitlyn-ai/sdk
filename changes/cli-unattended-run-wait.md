---
type: fix
scope: cli
summary: unattended-runs wait follows the run to its end, and --if-match takes an ETag without its quotes
---

- **Waiting on a run:** `caitlyn unattended-runs wait <run>` follows the run until it ends and prints it, whatever
  status it ended with, rather than saying waiting isn't supported. Starting or cancelling a run with `--wait` does
  the same. A run that failed exits 0: its failure is on the run, as the SDKs' `wait()` returns it. See
  [unattended-runs wait](/cli/reference/unattended-runs/#wait).
- **ETags without their quotes:** `--if-match` quotes a bare ETag, so the value `--query etag` prints still matches
  when a shell strips its double quotes. A value that is already quoted, weak (`W/"…"`) or `*` is sent as given. See
  [Safe by default](/cli/#safe-by-default).
