---
type: fix
scope: cli
commit: c8348af
summary: a command that needs --yes and --confirm asks for both in one error
---

- **Every missing confirmation at once:** in CI or an agent's session, a command that needs `--yes` and
  `--confirm <id>` says so in one error, and its next step gives both, so one retry is enough. See
  [Exit codes](/cli/exit-codes/).
