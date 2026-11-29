---
type: fix
scope: cli
commit: c8348af
summary: --generate-input no longer needs the flags it is meant to show
---

- **Input skeletons:** `--generate-input` prints a command's input skeleton without its required flags or
  `--if-match`: finding them out is what it's for. See
  [knowledge-bases documents update](/cli/reference/knowledge-bases/documents/#update).
