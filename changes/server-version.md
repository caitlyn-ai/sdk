---
type: fix
breaking: true
summary: the server's version is `serverVersion` in every SDK: Python's `server_api_version` is `server_version`, and TypeScript gains `caitlyn.serverVersion`
---

- **Python: `server_api_version` is now `server_version`:** change `caitlyn.server_api_version` to
  `caitlyn.server_version`, the name Go (`client.ServerVersion()`) and Rust (`client.server_version()`) already use.
  See [Versions and older servers](/getting-started/#versions-and-older-servers).
- **TypeScript: `caitlyn.serverVersion`:** the `Caitlyn-Api-Version` the server last reported, `undefined` before
  the first response, as in the other SDKs. Nothing to change. See
  [Versions and older servers](/getting-started/#versions-and-older-servers).
