---
type: fix
scope: cli
commit: c8348af
summary: agents draft publish says to give --name when the workspace needs one
---

- **Naming a published draft:** when the workspace refuses to publish a draft without a name, the error says to give
  `--name`, with the command to run. See [agents draft publish](/cli/reference/agents/draft/#publish).
