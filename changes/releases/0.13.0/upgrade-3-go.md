---
type: feat
scope: go
breaking: true
replaces: coding-agent-option, wait-option-names, go-initialisms, serialisation-failed, model-5-166-0
summary: the coding-agent and wait options, initialisms, `SERIALISATION_FAILED`, a conversation's messages type and a version's delete and save inputs follow the other SDKs and the API
---

- **Options:** `caitlyn.WithAgent("claude-code")` is now `caitlyn.WithCodingAgent("claude-code")`, as it names the AI
  coding agent driving your program, not a Caitlyn agent. See
  [Name your application](/getting-started/#name-your-application).
- **A wait's options:** `caitlyn.WithTimeLimit(d)` is now `caitlyn.WithTimeout(d)` and `caitlyn.WithProgress(fn)`
  is now `caitlyn.WithOnProgress(fn)`, as in the other SDKs and Go's own sync and upload options. If you read
  `core.WaitSettings`, its fields are `Timeout` and `OnProgress`. See
  [Wait until it is indexed](/guides/load-documents/#wait-until-it-is-indexed).
- **Initialisms in one case:** `ErrorCodeRbacNotGuestSafe` is `ErrorCodeRBACNotGuestSafe`, `McpServerID` (on a tool)
  is `MCPServerID`, and `SpeechToTextProviderAssemblyAi` is `SpeechToTextProviderAssemblyAI`, as ID, URL and HTTP
  already were; the values sent and received are the same. See [RBAC_NOT_GUEST_SAFE](/errors/RBAC_NOT_GUEST_SAFE/).
- **`ErrorCodeSerialisationFailed`:** `ErrorCodeSerializationFailed` (`SERIALIZATION_FAILED`) is now
  `ErrorCodeSerialisationFailed` (`SERIALISATION_FAILED`), the API's own spelling. See
  [Errors the SDK raises itself](/errors/#errors-the-sdk-raises-itself).
- **A conversation's messages:** the type `caitlyn.Messages` is now `caitlyn.ConversationMessages`, and
  `ConversationScope.Messages` is one. The calls are unchanged (`conv.Messages.List(ctx, …)`): change only a field,
  parameter or variable that names the type. See [List messages](/sdk/list-messages/).
- **Versions:** `Version(name).Delete(ctx)` is now `Delete(ctx, nil)`, or `Delete(ctx,
  &caitlyn.DeleteAgentVersionInput{DeleteTriggers: caitlyn.Ptr(true)})` to delete the triggers with the version, and
  `SaveDraftVersionInput.Name` is a `*string` (`caitlyn.Ptr(name)`). See
  [Delete a version](/guides/change-an-agent-safely/#delete-a-version).
