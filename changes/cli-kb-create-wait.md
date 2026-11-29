---
type: fix
scope: cli
commit: c8348af
summary: knowledge-bases create --wait waits for the knowledge base it created
---

- **Waiting on a new knowledge base:** `caitlyn knowledge-bases create --wait` follows the knowledge base it just
  created until it's ready, rather than stopping because no knowledge base was named. See
  [knowledge-bases create](/cli/reference/knowledge-bases/#create).
