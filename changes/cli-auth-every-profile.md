---
type: fix
scope: cli
summary: auth status shows every profile and the scopes each sign-in was granted, and auth logout says which profiles are still signed in
---

- **Every profile at once:** `caitlyn auth status` lists each profile: its workspace, who it is signed in as, its
  credential, the scopes its sign-in was granted, and when its access token expires. The profile in use comes first,
  marked, and is the one checked with the workspace; `--profile` shows one alone. `-o json` now prints an array with
  an object for each profile (`profile`, `active`, `workspace`, `signedIn`, `name`, `credential`, and for the profile
  in use `signedInAs` and `agent`), so a script reading the old single object reads the first element, or passes
  `--profile`. The exit status is still the profile in use's. See [auth status](/cli/reference/auth/#status).
- **Granted, not asked for:** the scopes shown are the ones the workspace granted at sign-in, which the consent
  screen can make different from those asked for, on a row of their own; what an AI agent may do with the profile is
  on its own row. Signing a profile in again with `--scopes` replaces an earlier `--read-only`, and `--read-only` an
  earlier `--scopes`. See [auth login](/cli/reference/auth/#login).
- **Sign out of the right profile:** when there is nothing to remove, `caitlyn auth logout` names the profiles still
  signed in and how to sign them out. `--all` signs out of every profile, and at a terminal with more than one
  profile signed in, `caitlyn auth logout` asks which. See [auth logout](/cli/reference/auth/#logout).
