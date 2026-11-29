---
type: fix
scope: cli
commit: c8348af
summary: kb sync --estimate works when pricing is unavailable
---

- **Estimates without a price:** `caitlyn kb sync --estimate` prints the plan and how much it would upload when
  pricing is unavailable, says the price is unavailable, and exits 0. See
  [kb sync](/cli/reference/knowledge-bases/#sync).
