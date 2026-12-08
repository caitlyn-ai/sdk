---
type: fix
breaking: true
summary: the client option naming the AI coding agent driving your program is `codingAgent` in every SDK, so it is never mistaken for a Caitlyn agent
---

- **`agent` is now `codingAgent`:** the option names the AI coding agent driving your program, such as Claude Code,
  not a Caitlyn agent, and a Caitlyn agent ID passed to it was refused. Rename it: TypeScript `agent: 'claude-code'`
  becomes `codingAgent: 'claude-code'`, Python `agent="claude-code"` becomes `coding_agent="claude-code"`, Go
  `caitlyn.WithAgent("claude-code")` becomes `caitlyn.WithCodingAgent("claude-code")`, and Rust's builder
  `.agent("claude-code")` becomes `.coding_agent("claude-code")`. The user agent still ends `agent/claude-code`. See
  [Name your application](/getting-started/#name-your-application).
