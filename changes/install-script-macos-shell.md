---
type: fix
scope: cli
summary: the install script runs under macOS's own sh
---

- **Installs on a Mac again:** `curl -fsSL https://build.caitlyn.ai/releases/cli/install.sh | sh` stopped with
  "arch: unbound variable" after checking the signature, because macOS's `sh` read the character after a variable
  name as part of the name. It now installs. See [The install script](/cli/install/#the-install-script).
