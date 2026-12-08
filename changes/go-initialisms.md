---
type: feat
scope: go
breaking: true
summary: Go writes RBAC, MCP and AI in one case, as it does ID, URL and HTTP
---

- **Initialisms in one case:** `ErrorCodeRbacNotGuestSafe` is `ErrorCodeRBACNotGuestSafe`, `McpServerID` (on a
  tool) is `MCPServerID`, and `SpeechToTextProviderAssemblyAi` is `SpeechToTextProviderAssemblyAI`. Change those
  names; the values sent and received are the same. AWS, IAM, LLM, PDF, ACL, CPU, DNS, TLS, UI and XML are written
  the same way from now on. See [RBAC_NOT_GUEST_SAFE](/errors/RBAC_NOT_GUEST_SAFE/).
