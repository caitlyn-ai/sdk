---
type: feat
scope: python
breaking: true
replaces: python-client-options, coding-agent-option, server-version, sign-in-session-names, response-metadata-etag, python-fields, python-async-next-page, sync-local-file, serialisation-failed
summary: the request timeout, the session, ETags, `fields`, asynchronous pages, the messages scope types and `LocalFile` have the names the other SDKs give them, and a client needs a workspace and auth
---

- **The client:** `Caitlyn(…, timeout=30)` is now `Caitlyn(…, request_timeout=30)` (and the same on `AsyncCaitlyn`),
  as `wait(timeout=)` is how long a whole wait may take. A client needs a `workspace` and `auth`, as in the other
  SDKs: a client without either, left out or passed as `None`, raises `TypeError`. Keep `endpoint=` only to send
  requests somewhere else, such as a proxy. `agent="claude-code"` is now `coding_agent="claude-code"`. See
  [The workspace](/getting-started/#the-workspace) and [The request timeout](/retries/#the-request-timeout).
- **The server and the session:** `caitlyn.server_api_version` is now `caitlyn.server_version`, and
  `caitlyn.auth.workspace` is now `caitlyn.auth.workspace_host`. `caitlyn.auth.mode` is the mode's name (`"token"`,
  `"clientCredentials"`, `"oauth"`, `"awsIam"`, `"workloadIdentity"` or `"session"`, `None` with an `httpx.Auth` of
  your own), not the mode object you passed. See
  [Rules every credential follows](/authentication/#rules-every-credential-follows).
- **ETags:** `response_metadata.etag` is gone: read a thing's own `etag`, filled from the `ETag` header when the body
  has none, so `doc.response_metadata.etag` becomes `doc.etag`. See
  [Conditional writes: ETags and If-Match](/errors/#conditional-writes-etags-and-if-match).
- **`fields`, not `fields_`:** `Phase.fields_` is now `Phase.fields`, the name its input takes, and the new
  `UnattendedRun` and `UnattendedRunTrigger` say `fields` too. See [Phase](/sdk/types/phase/).
- **Asynchronous pages:** a page from `AsyncCaitlyn` reads the next with `await page.next_page()`;
  `next_page_async()` is gone. Its pages are their own classes, `Async` and the page's name
  (`AsyncListDocumentsPage`, `AsyncCaitlynPage` from `caitlyn_core`), so change type hints and `isinstance` checks on
  them, and code that takes either client's pages to `CaitlynPage | AsyncCaitlynPage`. See
  [Read the next page](/pagination/#read-the-next-page).
- **A conversation's messages scope types:** `MessagesCollection` and `MessageScope` are now
  `ConversationMessagesCollection` and `ConversationMessageScope`, and `AsyncMessagesCollection` and
  `AsyncMessageScope` are `AsyncConversationMessagesCollection` and `AsyncConversationMessageScope`. The calls are
  unchanged (`conversation.messages.list()`): change only type hints, imports and `isinstance` checks that name them.
  See [List messages](/sdk/list-messages/).
- **`SyncFile` is `LocalFile`:** change `from caitlyn import SyncFile` to `from caitlyn import LocalFile`; its
  members, `relative_path` and `file`, are unchanged. See
  [Keep a folder in step](/guides/load-documents/#keep-a-folder-in-step).
- **`SERIALISATION_FAILED`:** the code for a request that cannot be serialised was spelt `SERIALIZATION_FAILED`.
  Change comparisons to `ErrorCode.SERIALISATION_FAILED`. See
  [Errors the SDK raises itself](/errors/#errors-the-sdk-raises-itself).
