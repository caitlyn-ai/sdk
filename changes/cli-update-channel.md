---
type: fix
scope: cli
summary: caitlyn update follows the channel the CLI was installed from, and says when there is no stable release yet
---

- **The install's channel:** with no `--channel` and no `update_channel` set, `caitlyn update` and the update notice use
  the channel the install script installed from, and a beta build uses beta, so a beta install keeps updating from beta
  instead of reading the stable channel. `update_channel` can also be set with `CAITLYN_CHANNEL`, the variable the
  install script reads, as well as `CAITLYN_UPDATE_CHANNEL`. Usage data, when you have turned it on, reports the same
  channel. Beta is the newest of the betas and stable. See [Updates](/cli/install/#updates).
- **No stable release yet:** when the stable channel has no release, `caitlyn update` says so and suggests
  `caitlyn update --channel beta`, instead of a failed fetch. See [Updates](/cli/install/#updates).
