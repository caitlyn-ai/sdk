---
type: fix
scope: cli
commit: c8348af
summary: chat, events tail and the watch commands stay readable on a terminal whatever output is configured
---

- **Chat on a terminal is a conversation:** `caitlyn chat` renders the answer, and opens a conversation when given no
  message, whatever output your configuration or `CAITLYN_OUTPUT` sets; so do `events tail` and the `watch`
  commands. `--output` on the command itself, piped output, CI and AI agents get the events as data, as before. See
  [Conversations and streams](/cli/#conversations-and-streams).
