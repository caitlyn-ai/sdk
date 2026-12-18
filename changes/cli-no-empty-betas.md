---
type: fix
scope: cli
entry: none
summary: the CLI's command manifest no longer carries the server's list of permissions, which nothing in the CLI binary read, so a change to a permission that is not used in any command no longer publishes a beta
---
