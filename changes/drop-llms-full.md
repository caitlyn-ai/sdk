---
type: fix
scope: cli
summary: the docs index for AI tools is llms.txt alone, and caitlyn commands --json no longer links llms-full.txt
---

- **One index, in the llms.txt format:** the developer docs publish `llms.txt` and the CLI's own `/cli/llms.txt`, each
  linking every page at its Markdown copy. The one-file versions, `llms-full.txt`, are gone: they aren't part of the
  format. `caitlyn commands --json` no longer has `docs.llmsFull`. See [AI agents and the CLI](/cli/ai-agents/).
