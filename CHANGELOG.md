# [0.14.0](https://github.com/caitlyn-ai/sdk/compare/v0.13.0...v0.14.0) (2026-12-18)


### Features

* **go:** Go's Send sets any SendMessage member it has no option for, such as the answers to an agent's questions ([b25b77d](https://github.com/caitlyn-ai/sdk/commit/b25b77d8a28182fdaffeedf1688a7d856063bf28))
  * **Any member of the message:** `caitlyn.WithMessageInput(func(in *caitlyn.SendMessageInput) { … })` is given the request once `Send` has filled in the message, context and attachments, and can set any other member before it is sent. When the API adds a member to SendMessage, Go callers can send it straight away. See [SendMessage](https://build.caitlyn.ai/api/send-message/).
* **go:** Go's Send answers an agent's questions directly with WithInputAnswers ([ecf1005](https://github.com/caitlyn-ai/sdk/commit/ecf10059baa1d1edc77b127125ef1042e2e61d0a))
  * **Answer in one option:** `conversation.Send(ctx, "", caitlyn.WithInputAnswers(caitlyn.InputAnswer{…}))` answers the questions an agent or a connector asked, each by its `InputID`, and the stream carries on from the answers. It replaces setting `InputAnswers` through `WithMessageInput`, which still sets any other member. See [SendMessage](https://build.caitlyn.ai/api/send-message/).


### Bug Fixes

* **cli:** caitlyn organisation cost-settings says what the group covers ([b2989bc](https://github.com/caitlyn-ai/sdk/commit/b2989bcd25247249253053846d941257ce15738b))
  * **A group that says what it holds:** `caitlyn organisation cost-settings --help`, and its reference page, open with "How the organisation sees what its AI use costs, and the monthly plan that use is measured against". See [caitlyn organisation cost-settings](https://build.caitlyn.ai/cli/reference/organisation/cost-settings/).
* **cli:** caitlyn conversations messages tool-calls says what the group covers ([7253eb5](https://github.com/caitlyn-ai/sdk/commit/7253eb568b5853c331366a6f141e452a03e11fff))
  * **A group that says what it holds:** `caitlyn conversations messages tool-calls --help`, and its reference page, open with "The tool calls an answer made, each with its whole result". See [caitlyn conversations messages tool-calls](https://build.caitlyn.ai/cli/reference/conversations/messages/tool-calls/).
* **cli:** wait and watch commands say what they work on, and command groups say what they cover ([ab60628](https://github.com/caitlyn-ai/sdk/commit/ab606282c6a73425ded44d55460561f33546615b))
  * **What a wait waits on:** the `wait` commands of knowledge bases, documents, folders, ingestion batches and unattended runs now say what they wait on, such as "Wait until nothing is running on the document", in their help, the docs and the CLI's machine-readable description. See [knowledge-bases documents wait](https://build.caitlyn.ai/cli/reference/knowledge-bases/documents/wait/).
  * **What a watch watches:** `kb documents watch`, `kb folders watch` and `kb ingestion batches watch` say they watch a document, a folder or an ingestion batch, where each said "Watch a knowledge base", and their help opens "Watches one document in a knowledge base" (or folder, or ingestion batch). `kb watch`'s help opens "Watches a whole knowledge base". See [knowledge-bases documents watch](https://build.caitlyn.ai/cli/reference/knowledge-bases/documents/watch/).
  * **What a group covers:** the command groups that said only "Work with workspace", "Work with unattended runs" and the like now say what they are for, such as "The workspace you're signed in to, and its settings". See [unattended-runs](https://build.caitlyn.ai/cli/reference/unattended-runs/).


### New operations

* [Get the next version name](https://build.caitlyn.ai/sdk/get-next-version-name/) (`GetNextVersionName`)
* [Get the organisation's cost settings](https://build.caitlyn.ai/sdk/get-organisation-cost-settings/) (`GetOrganisationCostSettings`)
* [Get a tool call](https://build.caitlyn.ai/sdk/get-tool-call/) (`GetToolCall`)
* [Update the organisation's cost settings](https://build.caitlyn.ai/sdk/update-organisation-cost-settings/) (`UpdateOrganisationCostSettings`)


### Changed operations and types

* [`ConversationEvent`](https://build.caitlyn.ai/sdk/types/conversation-event/): adds `inputAnswered` ([`InputAnswered`](https://build.caitlyn.ai/sdk/types/input-answered/)).
* [`Message`](https://build.caitlyn.ai/sdk/types/message/): adds `inputRequests` (`InputRequestList`) and `toolCalls` (`MessageToolCallList`).
* [`PhaseField`](https://build.caitlyn.ai/sdk/types/phase-field/): adds `remembersAnswer` (`Boolean`).
* [`ReplaceDraftVersion`](https://build.caitlyn.ai/sdk/replace-draft-version/) and [`UpdateDraftVersion`](https://build.caitlyn.ai/sdk/update-draft-version/): each can now return [`ConflictError`](https://build.caitlyn.ai/errors/#error-codes) (409).
* [`SaveDraftVersion`](https://build.caitlyn.ai/sdk/save-draft-version/): its request adds `from` (`AgentVersionReference`).
* [`SendMessage`](https://build.caitlyn.ai/sdk/send-message/): its request adds `inputAnswers` (`InputAnswerList`).
* [`ToolStatus`](https://build.caitlyn.ai/sdk/types/tool-status/): adds the value `interrupted`.
* [`UnattendedRun`](https://build.caitlyn.ai/sdk/types/unattended-run/): adds `cost` ([`Cost`](https://build.caitlyn.ai/sdk/types/cost/)).


### Breaking API changes

* [`UnattendedRun`](https://build.caitlyn.ai/sdk/types/unattended-run/): drops `costUsd`.

# [0.13.0](https://github.com/caitlyn-ai/sdk/compare/v0.12.0...v0.13.0) (2026-12-09)


Agents can now run unattended in every SDK and the CLI: start a run that works through its workflow on its own, wait for it or follow it, and start runs on a schedule or from a webhook. Errors carry their extra details as typed fields in every SDK, a version can be archived, restored and named by its ID, a message can carry attachments with no text, and the workspace and its organisation have calls of their own. Upgrading from 0.12.0 means some renaming: a create returns the new thing as `created`, and client options, members and one error code are renamed to match across the SDKs and the API. The breaking changes below say what to change: `created`, the API's new names, one list each for TypeScript, Python, Go and Rust, and the CLI's `auth status` output. See [Run an agent unattended](https://build.caitlyn.ai/guides/run-an-agent-unattended/) and [Handles](https://build.caitlyn.ai/sdk/sdk-types/handles/).


### Features

* run an agent unattended, and start its runs on a schedule or from a webhook, in every SDK and the CLI ([4a42be1](https://github.com/caitlyn-ai/sdk/commit/4a42be11776d3b53b44a3a035adebf9023fd3d5e))
  * **Run an agent unattended:** `unattendedRuns.create(…)` on any version of an agent starts a run that works through its workflow on its own and carries on whether or not you watch it. Starting it is safe to repeat: the SDKs send an `Idempotency-Key`, yours if you give one, and keep it when they retry. See [Run an agent unattended](https://build.caitlyn.ai/guides/run-an-agent-unattended/).
  * **Wait for its end, whatever it is:** a run's `wait()` returns the run once it has ended, `succeeded` with its result or `failed`, `cancelled` or `interrupted`, and raises nothing: a run's failure is data on the run. See [How a run ends](https://build.caitlyn.ai/guides/run-an-agent-unattended/#how-a-run-ends).
  * **Follow it as it works:** `watch()` streams the run's answer as it is written and reconnects where it left off, repeating no text. See [Follow it as it works](https://build.caitlyn.ai/guides/run-an-agent-unattended/#follow-it-as-it-works).
  * **Cancel it, or run it again:** `cancel()` stops a run and `replay()` starts it again, on its own version or another. See [Cancel it, or run it again](https://build.caitlyn.ai/guides/run-an-agent-unattended/#cancel-it-or-run-it-again).
  * **Start runs on a schedule or from a webhook:** a version's `unattendedRunTriggers` start runs for you, on a schedule or each time your own system sends the trigger a signed delivery. See [Start runs on a schedule](https://build.caitlyn.ai/guides/run-an-agent-unattended/#start-runs-on-a-schedule) and [Start runs from a webhook](https://build.caitlyn.ai/guides/run-an-agent-unattended/#start-runs-from-a-webhook).
  * **In the CLI:** `caitlyn agents versions unattended-runs create` (or `agents draft` or `agents live`) starts a run, `caitlyn unattended-runs` cancels, replays, watches and waits on one, and `caitlyn unattended-run-triggers` manages triggers. `caitlyn unattended-runs wait <run>` (or `--wait` when starting or cancelling one) follows a run until it ends and prints it. A run that failed exits 0: its failure is on the run, as the SDKs' `wait()` returns it. `caitlyn events watch --agent-ids <agent>` follows an agent's runs as they start and end. See [unattended-runs wait](https://build.caitlyn.ai/cli/reference/unattended-runs/#wait) and [events watch](https://build.caitlyn.ai/cli/reference/events/#watch).
* every SDK gives an error's extra details as typed fields, such as the triggers that keep a version from being deleted ([620cdd5](https://github.com/caitlyn-ai/sdk/commit/620cdd58eea272f1067990544b8cdee9590669f4))
  * **Typed error members in Go and Rust:** when an error has details beyond the problem-details fields, Go and Rust now read them from the problem body as typed fields, as TypeScript and Python already did. In Go they are fields of the error's struct, beside the embedded `*APIError`; in Rust the error's variant holds a struct named after the error, which derefs to `ApiError`, so code that reads `e.status` or `e.code` keeps working. See [The fields](https://build.caitlyn.ai/errors/#the-fields).
  * **The triggers that keep a version from being deleted:** a 409 `VERSION_IN_USE` from deleting a version that unattended run triggers use lists them: `unattendedRunTriggers` in TypeScript, `unattended_run_triggers` in Python and Rust (`Error::Conflict(e)`), `ConflictError.UnattendedRunTriggers` in Go. See [The fields](https://build.caitlyn.ai/errors/#the-fields).
  * **Only their own type:** a member that is null or not its documented type is `undefined` in TypeScript and `None` in Python, and stays in the body as received (`raw` in Python). Python reads a member that is a list of structures as a list of models, not of dictionaries. See [The fields](https://build.caitlyn.ai/errors/#the-fields).
* a message can carry attachments with no text, and a version can be saved without a name, in every SDK ([620cdd5](https://github.com/caitlyn-ai/sdk/commit/620cdd58eea272f1067990544b8cdee9590669f4))
  * **Send attachments alone:** a message's text is optional when it has attachments, and `send` and `save` still take their text first. Leave it out with `send({ attachments })` in TypeScript, `send(attachments=[…])` in Python, `Send(ctx, "", caitlyn.WithAttachments(…))` in Go or `send(None).attachments(…)` in Rust. See [Attach documents to a message](https://build.caitlyn.ai/guides/ask-an-agent/#attach-documents-to-a-message).
  * **Save without a name:** a version's name is optional too: `save()` with no name lets the server name it. See [Keep the draft you tested](https://build.caitlyn.ai/guides/change-an-agent-safely/#keep-the-draft-you-tested).
* a version can be archived and restored, has an ID that any call takes in place of its name, and can be deleted with its triggers ([7e0e6fe](https://github.com/caitlyn-ai/sdk/commit/7e0e6fe3dd7f2f660bd9b6b5857a31d7f355950e))
  * **Archive and restore a version:** `versions(version).archive()` and `restore()` in TypeScript and Python, `Version(name).Archive(ctx)` and `Restore(ctx)` in Go, `version(name).archive()` and `restore()` in Rust, and `caitlyn agents versions archive` and `restore` in the CLI. See [Archive a version](https://build.caitlyn.ai/guides/change-an-agent-safely/#archive-a-version).
  * **Versions have IDs:** every named version has a `versionId`, which any call that takes a version accepts in place of its name, and a version carried over without a name has only its ID. Live gives `liveVersionId`, and live's history `versionId` and `previousVersionId`. See [Keep the draft you tested](https://build.caitlyn.ai/guides/change-an-agent-safely/#keep-the-draft-you-tested).
  * **Delete a version with its triggers:** deleting a version that unattended run triggers use is refused with `VERSION_IN_USE`, naming them, unless you ask to delete the triggers with it (`deleteTriggers`). See [Delete a version](https://build.caitlyn.ai/guides/change-an-agent-safely/#delete-a-version).
  * **Edit a saved version, and list by status:** a version in `draft` status, saved and not yet published, can be edited with `versions(version).update(…)` (`Version(name).Update(ctx, in)` in Go, `version(name).update()` in Rust, `caitlyn agents versions update <agent>@<version>` in the CLI); a published version still never changes. Listing versions takes a `status` (`--status` in the CLI), and archived versions are listed only when it names `archived`. See [Edit a saved version](https://build.caitlyn.ai/sdk/update-agent-version/) and [Archive a version](https://build.caitlyn.ai/guides/change-an-agent-safely/#archive-a-version).
* the workspace and its organisation have calls of their own, in every SDK and the CLI ([24aeb9d](https://github.com/caitlyn-ai/sdk/commit/24aeb9d0c1018cb22c5a96c3ed2b8e182a3f97f0))
  * **Read the workspace and change its settings:** `workspace.get()` reads the workspace the client calls: its hostnames, its place in the organisation, the instance it runs on, its time zone and default agent, and, for a caller who can change the workspace, its settings. `workspace.update(…)` changes those settings, with an `If-Match`. It is `caitlyn.workspace` in TypeScript and Python, `client.Workspace` in Go and `client.workspace()` in Rust, and `caitlyn workspace get` and `caitlyn workspace update` in the CLI. See [Get the workspace](https://build.caitlyn.ai/sdk/get-workspace/) and [Update the workspace](https://build.caitlyn.ai/sdk/update-workspace/).
  * **Its organisation:** `organisation.get()` reads the organisation the workspace belongs to, from any of its workspaces: its name and its primary workspace. It is `caitlyn.organisation` in TypeScript and Python, `client.Organisation` in Go and `client.organisation()` in Rust, and `caitlyn organisation get` in the CLI. See [Get the organisation](https://build.caitlyn.ai/sdk/get-organisation/).
* what a `create` returns is the new thing's scope, with the new thing only as `created`, in every SDK ([8ed8ec9](https://github.com/caitlyn-ai/sdk/commit/8ed8ec9afa443b7171de9d282edce4180bc796f0))
  * **The new thing is `created`:** the scope a `create` returns holds what the call returned as `created`, in every SDK: the new thing itself, or the call's response where it holds the thing beside other members (a document and its operation). In 0.12.0, TypeScript merged the thing's fields onto the scope, Python added them as properties as well as `result`, and Go and Rust kept them as `Result` and `result()`. Now a new agent's name is `agent.created.name` everywhere, and a created ingestion batch's `created.start` is its start mode while `batch.start()` stays the call. See [Handles](https://build.caitlyn.ai/sdk/sdk-types/handles/).
  * **TypeScript:** read the thing's fields from `created`, which is not enumerable, like `$metadata`: after `const agent = await caitlyn.agents.create(…)`, `agent.name` becomes `agent.created.name`, and a new document's `doc.status` becomes `doc.created.document.status`. A wait chained on a `create` gives the finished thing itself, not its scope, as `(await create(…)).wait()` and every other SDK do: after `const doc = await kb.documents.create(file).wait()`, `doc.status` reads as before, `doc.documentId` becomes `doc.id`, and a call moves to the document's scope, so `doc.replace(file)` becomes `kb.documents(doc.id).replace(file)`. Because `created` is not enumerable, `JSON.stringify` and `console.log` of what a `create` returned no longer show the thing's fields: log `agent.created`. See [Handles](https://build.caitlyn.ai/sdk/sdk-types/handles/).
  * **Python:** `agent.result` (the whole new thing) becomes `agent.created`, and a field read on the scope moves to it: `agent.name` becomes `agent.created.name`, and a new document's `doc.document` becomes `doc.created.document`. See [Handles](https://build.caitlyn.ai/sdk/sdk-types/handles/).
  * **Go:** the `Result` field of a `Created…` type, such as `CreatedAgent`, becomes `Created`: `agent.Result.Name` becomes `agent.Created.Name`. See [Handles](https://build.caitlyn.ai/sdk/sdk-types/handles/).
  * **Rust:** `Created::result()` becomes `created()`, and `into_result()` becomes `into_created()`: `agent.result().name` becomes `agent.created().name`. See [Handles](https://build.caitlyn.ai/sdk/sdk-types/handles/).
* the API names counts as counts and settings for what they do, and a document version's status is its standing, in every SDK and the CLI ([24aeb9d](https://github.com/caitlyn-ai/sdk/commit/24aeb9d0c1018cb22c5a96c3ed2b8e182a3f97f0))
  * **Counts are named as counts:** an estimate's `documents`, `pages` and `documentsOfUnknownLength` are now `documentCount`, `pageCount` and `unknownLengthDocumentCount` (`document_count` and so on in Python and Rust, `DocumentCount` in Go), and a file's hints take `pageCount`, `textPageCount`, `scannedPageCount`, `graphicPageCount`, `pictureCount` and `characterCount`. A knowledge base's document counts, a job's progress, a field's outstanding work, a search engine's `dimensionCount` and media's `reservedResultCount` are named the same way, and a planned item's `restoresVersion` is `sameAsVersion`. See [What it costs](https://build.caitlyn.ai/guides/how-ingestion-works/#what-it-costs).
  * **Settings are named for what they do:** memory's `preferences` and `summaries` are `remembersPreferences` and `remembersSummaries`, citations' `userMessages` is `citesUserMessages`, `deniedDocuments` is `revealsWithheldDocuments`, and a knowledge base binding's `numberOfResults` is `resultsPerSearch`. See [Change the draft](https://build.caitlyn.ai/guides/change-an-agent-safely/#change-the-draft).
  * **A version's standing:** `matchesLive` is gone: a named version's `status` is `live` for the one live points at. A version's `name`, and live's and a history entry's `version`, are optional, as a version carried over without a name has only its ID: `*string` in Go and `Option<String>` in Rust. See [Keep the draft you tested](https://build.caitlyn.ai/guides/change-an-agent-safely/#keep-the-draft-you-tested).
  * **A document version's standing:** a document version's `status` is now its standing against the version search uses (`current`, `newer` or `older`), and its processing is `processingStatus`; a document's latest version's `status` is `processingStatus` too, and `current`, `latest` and a document's `superseded` are gone. See [Replace a document with a new version](https://build.caitlyn.ai/guides/load-documents/#replace-a-document-with-a-new-version).
  * **In the CLI:** every name above changes in the CLI too: in its flags, its output and tables, the files `--from-file` reads, and the paths `--set`, `--query` and `--jq` name. `caitlyn agents draft update` and `agents draft replace` take `--reveals-withheld-documents` where they took `--denied-documents`, the one flag renamed. A setting is set by its new name, so `--set 'memory=json:{"preferences":true}'` becomes `--set 'memory=json:{"remembersPreferences":true}'`, and a query reads the new members, so `--query "items[?matchesLive]"` becomes `--query "items[?status=='live']"`. A version's table shows `status` where it showed `matchesLive`, a document version's `processingStatus` where it showed `current`, and a knowledge base's counts as `processingCount` and `failedCount`. See [agents draft update](https://build.caitlyn.ai/cli/reference/agents/draft/update/) and [Output formats](https://build.caitlyn.ai/cli/#output-formats).
* **typescript:** the transport client, the tracing and coding-agent options and the session's hostname have the names the other SDKs give them ([327c8fc](https://github.com/caitlyn-ai/sdk/commit/327c8fce762922078e587e9d8ea06061124f99a9))
  * **`caitlyn.client` is now `caitlyn.transport`:** the transport client the standalone operation functions take, so `client` means the top-level client in every SDK. Change `getAgent(caitlyn.client, input)` to `getAgent(caitlyn.transport, input)`; `createCaitlynClient()` is unchanged. See [Make a first call](https://build.caitlyn.ai/getting-started/#make-a-first-call).
  * **Tracing options at the top level:** change `new Caitlyn({ …, telemetry: { tracerProvider } })` to `new Caitlyn({ …, tracerProvider })`, and `telemetry: { enabled: [secure] }` to `tracing: [secure]`, as the other SDKs take them; in the CLI "telemetry" means the usage data sent to Caitlyn. See [Telemetry](https://build.caitlyn.ai/telemetry/).
  * **`agent` is now `codingAgent`:** the client option names the AI coding agent driving your program, such as Claude Code, not a Caitlyn agent. Change `agent: 'claude-code'` to `codingAgent: 'claude-code'`; the user agent still ends `agent/claude-code`. See [Name your application](https://build.caitlyn.ai/getting-started/#name-your-application).
  * **`caitlyn.auth.workspace` is now `caitlyn.auth.workspaceHost`:** the sign-in session's hostname, as `workspace` is the workspace's own calls. See [The workspace](https://build.caitlyn.ai/getting-started/#the-workspace).
  * **`SERIALISATION_FAILED`:** the code for a request that cannot be serialised was spelt `SERIALIZATION_FAILED`. Change comparisons to `ErrorCode.SERIALISATION_FAILED`. See [Errors the SDK raises itself](https://build.caitlyn.ai/errors/#errors-the-sdk-raises-itself).
  * **Nothing to change, but new:** `caitlyn.serverVersion` is the `Caitlyn-Api-Version` the server last reported, as in the other SDKs, and `WaitTimeoutError` is exported, so test `err instanceof WaitTimeoutError` rather than `err.name === 'TimeoutError'`. See [Versions and older servers](https://build.caitlyn.ai/getting-started/#versions-and-older-servers) and [Errors the SDK raises itself](https://build.caitlyn.ai/errors/#errors-the-sdk-raises-itself).
* **python:** the request timeout, the session, ETags, `fields`, asynchronous pages, the messages scope types and `LocalFile` have the names the other SDKs give them, and a client needs a workspace and auth ([327c8fc](https://github.com/caitlyn-ai/sdk/commit/327c8fce762922078e587e9d8ea06061124f99a9))
  * **The client:** `Caitlyn(…, timeout=30)` is now `Caitlyn(…, request_timeout=30)` (and the same on `AsyncCaitlyn`), as `wait(timeout=)` is how long a whole wait may take. A client needs a `workspace` and `auth`, as in the other SDKs: a client without either, left out or passed as `None`, raises `TypeError`. Keep `endpoint=` only to send requests somewhere else, such as a proxy. `agent="claude-code"` is now `coding_agent="claude-code"`. See [The workspace](https://build.caitlyn.ai/getting-started/#the-workspace) and [The request timeout](https://build.caitlyn.ai/retries/#the-request-timeout).
  * **The server and the session:** `caitlyn.server_api_version` is now `caitlyn.server_version`, and `caitlyn.auth.workspace` is now `caitlyn.auth.workspace_host`. `caitlyn.auth.mode` is the mode's name (`"token"`, `"clientCredentials"`, `"oauth"`, `"awsIam"`, `"workloadIdentity"` or `"session"`, `None` with an `httpx.Auth` of your own), not the mode object you passed. See [Rules every credential follows](https://build.caitlyn.ai/authentication/#rules-every-credential-follows).
  * **ETags:** `response_metadata.etag` is gone: read a thing's own `etag`, filled from the `ETag` header when the body has none, so `doc.response_metadata.etag` becomes `doc.etag`. See [Conditional writes: ETags and If-Match](https://build.caitlyn.ai/errors/#conditional-writes-etags-and-if-match).
  * **`fields`, not `fields_`:** `Phase.fields_` is now `Phase.fields`, the name its input takes, and the new `UnattendedRun` and `UnattendedRunTrigger` say `fields` too. See [Phase](https://build.caitlyn.ai/sdk/types/phase/).
  * **Asynchronous pages:** a page from `AsyncCaitlyn` reads the next with `await page.next_page()`; `next_page_async()` is gone. Its pages are their own classes, `Async` and the page's name (`AsyncListDocumentsPage`, `AsyncCaitlynPage` from `caitlyn_core`), so change type hints and `isinstance` checks on them, and code that takes either client's pages to `CaitlynPage | AsyncCaitlynPage`. See [Read the next page](https://build.caitlyn.ai/pagination/#read-the-next-page).
  * **A conversation's messages scope types:** `MessagesCollection` and `MessageScope` are now `ConversationMessagesCollection` and `ConversationMessageScope`, and `AsyncMessagesCollection` and `AsyncMessageScope` are `AsyncConversationMessagesCollection` and `AsyncConversationMessageScope`. The calls are unchanged (`conversation.messages.list()`): change only type hints, imports and `isinstance` checks that name them. See [List messages](https://build.caitlyn.ai/sdk/list-messages/).
  * **`SyncFile` is `LocalFile`:** change `from caitlyn import SyncFile` to `from caitlyn import LocalFile`; its members, `relative_path` and `file`, are unchanged. See [Keep a folder in step](https://build.caitlyn.ai/guides/load-documents/#keep-a-folder-in-step).
  * **`SERIALISATION_FAILED`:** the code for a request that cannot be serialised was spelt `SERIALIZATION_FAILED`. Change comparisons to `ErrorCode.SERIALISATION_FAILED`. See [Errors the SDK raises itself](https://build.caitlyn.ai/errors/#errors-the-sdk-raises-itself).
* **go:** the coding-agent and wait options, initialisms, `SERIALISATION_FAILED`, a conversation's messages type and a version's delete and save inputs follow the other SDKs and the API ([327c8fc](https://github.com/caitlyn-ai/sdk/commit/327c8fce762922078e587e9d8ea06061124f99a9))
  * **Options:** `caitlyn.WithAgent("claude-code")` is now `caitlyn.WithCodingAgent("claude-code")`, as it names the AI coding agent driving your program, not a Caitlyn agent. See [Name your application](https://build.caitlyn.ai/getting-started/#name-your-application).
  * **A wait's options:** `caitlyn.WithTimeLimit(d)` is now `caitlyn.WithTimeout(d)` and `caitlyn.WithProgress(fn)` is now `caitlyn.WithOnProgress(fn)`, as in the other SDKs and Go's own sync and upload options. If you read `core.WaitSettings`, its fields are `Timeout` and `OnProgress`. See [Wait until it is indexed](https://build.caitlyn.ai/guides/load-documents/#wait-until-it-is-indexed).
  * **Initialisms in one case:** `ErrorCodeRbacNotGuestSafe` is `ErrorCodeRBACNotGuestSafe`, `McpServerID` (on a tool) is `MCPServerID`, and `SpeechToTextProviderAssemblyAi` is `SpeechToTextProviderAssemblyAI`, as ID, URL and HTTP already were; the values sent and received are the same. See [RBAC_NOT_GUEST_SAFE](https://build.caitlyn.ai/errors/RBAC_NOT_GUEST_SAFE/).
  * **`ErrorCodeSerialisationFailed`:** `ErrorCodeSerializationFailed` (`SERIALIZATION_FAILED`) is now `ErrorCodeSerialisationFailed` (`SERIALISATION_FAILED`), the API's own spelling. See [Errors the SDK raises itself](https://build.caitlyn.ai/errors/#errors-the-sdk-raises-itself).
  * **A conversation's messages:** the type `caitlyn.Messages` is now `caitlyn.ConversationMessages`, and `ConversationScope.Messages` is one. The calls are unchanged (`conv.Messages.List(ctx, …)`): change only a field, parameter or variable that names the type. See [List messages](https://build.caitlyn.ai/sdk/list-messages/).
  * **Versions:** `Version(name).Delete(ctx)` is now `Delete(ctx, nil)`, or `Delete(ctx, &caitlyn.DeleteAgentVersionInput{DeleteTriggers: caitlyn.Ptr(true)})` to delete the triggers with the version, and `SaveDraftVersionInput.Name` is a `*string` (`caitlyn.Ptr(name)`). See [Delete a version](https://build.caitlyn.ai/guides/change-an-agent-safely/#delete-a-version).
* **rust:** the coding-agent option, `workspace_host()`, ETags, `WaitTimeout`, conflict errors, sync's `LocalFile`, the message scope and optional text follow the other SDKs and the API ([327c8fc](https://github.com/caitlyn-ai/sdk/commit/327c8fce762922078e587e9d8ea06061124f99a9))
  * **The client:** the builder's `.agent("claude-code")` is now `.coding_agent("claude-code")`, as it names the AI coding agent driving your program, not a Caitlyn agent. The workspace's hostname is `client.workspace_host()` and `client.auth().workspace_host()`, where both were `workspace()`; `client.workspace()` is now the workspace's own calls, as `client.workspace` is in TypeScript and Python. See [The workspace](https://build.caitlyn.ai/getting-started/#the-workspace).
  * **ETags:** `response_metadata().etag` is gone: read a thing's own `etag`, filled from the `ETag` header when the body has none, so `doc.response_metadata().and_then(|m| m.etag.clone())` becomes `doc.etag`. See [Conditional writes: ETags and If-Match](https://build.caitlyn.ai/errors/#conditional-writes-etags-and-if-match).
  * **Errors:** `Error::Timeout` is now `Error::WaitTimeout`, as it is only ever a wait's limit passing; its code is still `WAIT_TIMEOUT`, and spans record its `error.type` as `WaitTimeout` (was `Timeout`), so update any trace query or dashboard that filters on it. `Error::Conflict` holds a `Box<ConflictError>`, which derefs to `ApiError`, so code that passes it on as a `Box<ApiError>` takes `e.api`. `ErrorCode::SERIALIZATION_FAILED` is now `ErrorCode::SERIALISATION_FAILED`. See [Errors the SDK raises itself](https://build.caitlyn.ai/errors/#errors-the-sdk-raises-itself) and [The fields](https://build.caitlyn.ai/errors/#the-fields).
  * **Sync's files:** the `LocalFile` that `sync` passes to `external_id`, `source_url` and `metadata` has `path`, the document's path in the knowledge base, as in TypeScript and Go. Where it is on disk is `disk_path` and its size `byte_size`. `path` is still a `String`, so `std::fs::read(&f.path)` and `UploadFile::from_path(&f.path)` compile but look for the knowledge-base path on disk: change each `f.path` that means the file on disk to `f.disk_path`, and `f.size` to `f.byte_size`. `caitlyn_sdk_core::sync::walk` is no longer public. See [Keep a folder in step](https://build.caitlyn.ai/guides/load-documents/#keep-a-folder-in-step).
  * **Members and text:** `PhaseOpening`'s `input_` is `input`, as the model names it. `send` and `save` take their text as `impl OptionalText` (a `&str`, `String`, `&String`, `Cow<str>`, `Box<str>` or `Option<String>`), where they took `impl Into<String>`: pass an `Option<&str>` as `opt.map(String::from)`, and any other string type as a `String`. See [PhaseOpening](https://build.caitlyn.ai/sdk/types/phase-opening/) and [Attach documents to a message](https://build.caitlyn.ai/guides/ask-an-agent/#attach-documents-to-a-message).
  * **A conversation's message scope:** `MessageScope`, what `conversation.message(id)` returns, is now `ConversationMessageScope`. The calls are unchanged: change only a parameter, field or `use` that names the type. See [List messages](https://build.caitlyn.ai/sdk/list-messages/).


### Bug Fixes

* **cli:** device sign-in finds the device authorisation endpoint in the workspace's OAuth metadata ([5557e40](https://github.com/caitlyn-ai/sdk/commit/5557e40735185cdb48484bb820c97fa51feb8f51))
  * **Device sign-in follows the workspace:** `caitlyn auth login --device` reads the device authorisation endpoint from the workspace's OAuth authorisation server metadata (`/.well-known/oauth-authorization-server`) instead of building its address, so it keeps working when the workspace moves it. An endpoint on any other origin is refused before anything is sent to it, and a workspace whose metadata names none is said, by name, not to offer device sign-in yet. See [auth login](https://build.caitlyn.ai/cli/reference/auth/#login).
* **cli:** --if-match takes an ETag without its quotes ([c038061](https://github.com/caitlyn-ai/sdk/commit/c038061b4b9ddf6839945a33e89b0d6a93e5bee1))
  * **ETags without their quotes:** `--if-match` quotes a bare ETag, so the value `--query etag` prints still matches when a shell strips its double quotes. A value that is already quoted, weak (`W/"…"`) or `*` is sent as given. See [Safe by default](https://build.caitlyn.ai/cli/#safe-by-default).
* **cli:** a list's columns line up across every page on a terminal, and --no-pager never asks for more ([9a7633f](https://github.com/caitlyn-ai/sdk/commit/9a7633f5a3d49be5da99d6c5bc96e4de17eecda8))
  * **Columns that stay put:** a list longer than one page, such as `caitlyn agents list`, now draws every page at the first page's column widths, so the columns no longer shift from one page to the next. A later page's value too wide for its column ends in an ellipsis; identifiers are never shortened. Piped and `text` output is unchanged. See [Output formats](https://build.caitlyn.ai/cli/#output-formats).
  * **`--no-pager` never waits:** on a terminal, `--no-pager` prints one page of a list (`--limit` sets its size), or up to `--max-items` across pages, and exits without asking for more. When there are more, its last line says these are the first and how to fetch the rest with `--all` or `--cursor`. See [Output formats](https://build.caitlyn.ai/cli/#output-formats).
* **cli:** caitlyn update follows the channel the CLI was installed from, and says when there is no stable release yet ([cb77346](https://github.com/caitlyn-ai/sdk/commit/cb773464b5c34698a32a705f4ae3e8bec3b11fad))
  * **The install's channel:** with no `--channel` and no `update_channel` set, `caitlyn update` and the update notice use the channel the install script installed from, and a beta build uses beta, so a beta install keeps updating from beta instead of reading the stable channel. `update_channel` can also be set with `CAITLYN_CHANNEL`, the variable the install script reads, as well as `CAITLYN_UPDATE_CHANNEL`. Usage data, when you have turned it on, reports the same channel. Beta is the newest of the betas and stable. See [Updates](https://build.caitlyn.ai/cli/install/#updates).
  * **No stable release yet:** when the stable channel has no release, `caitlyn update` says so and suggests `caitlyn update --channel beta`, instead of a failed fetch. See [Updates](https://build.caitlyn.ai/cli/install/#updates).
* **typescript:** the wait on a created document or folder raises the job the create started, however you call it ([99ae8f3](https://github.com/caitlyn-ai/sdk/commit/99ae8f3a661ae007f3fe3d1d069ec35409bf695d))
  * **A failed job is raised:** `(await kb.documents.create(file)).wait()` and `(await kb.folders.create(path)).wait()` now follow the job the create started, as `kb.documents.create(file).wait()` and the other SDKs do. Before, a job that had already failed when the wait began was taken for history, so the wait returned the document or folder instead of raising the job's error. See [Load documents](https://build.caitlyn.ai/guides/load-documents/#wait-until-it-is-indexed).
* **cli:** the install script runs under macOS's own sh ([71c043a](https://github.com/caitlyn-ai/sdk/commit/71c043ad966755425125397f57174a52a0e64250))
  * **Installs on a Mac again:** `curl -fsSL https://build.caitlyn.ai/releases/cli/install.sh | sh` stopped with "arch: unbound variable" after checking the signature, because macOS's `sh` read the character after a variable name as part of the name. It now installs. See [The install script](https://build.caitlyn.ai/cli/install/#the-install-script).
* **typescript:** the TypeScript SDK no longer drops a stream event that has no ID of its own ([cedf4b8](https://github.com/caitlyn-ai/sdk/commit/cedf4b870624fc6bac237f918d3ec078900b97bb))
  * **Every event without an ID is delivered:** an event sent with no ID of its own, after one that had an ID, was taken for a repeat of that event and dropped, because the stream standard reports it with the previous event's ID. On an unattended run's watch, the run's status change and its end could be lost this way, so `wait()` saw the end only after a reconnection. Now only an event whose own ID was already seen is dropped, as in the other SDKs, and an event without an ID has no `eventId`. See [Dropped connections](https://build.caitlyn.ai/streaming/#dropped-connections).
* **cli:** auth status shows every profile and the scopes each sign-in was granted, and its JSON is a list of profiles ([6c0813d](https://github.com/caitlyn-ai/sdk/commit/6c0813d2f65da13799d4944fa7c447713e10484d))
  * **`auth status -o json` is a list:** it now prints an array with an object for each profile (`profile`, `active`, `workspace`, `signedIn`, `name`, `credential`, and for the profile in use `signedInAs` and `agent`), where it printed one object. A script that read that object reads the first element, which is the profile in use, or passes `--profile` to show one alone. The exit status is still the profile in use's. See [auth status](https://build.caitlyn.ai/cli/reference/auth/#status).
  * **Every profile at once:** `caitlyn auth status` lists each profile: its workspace, who it is signed in as, its credential, the scopes its sign-in was granted, and when its access token expires. The profile in use comes first, marked, and is the one checked with the workspace; `--profile` shows one alone. See [auth status](https://build.caitlyn.ai/cli/reference/auth/#status).
  * **Granted, not asked for:** the scopes shown are the ones the workspace granted at sign-in, which the consent screen can make different from those asked for, on a row of their own; what an AI agent may do with the profile is on its own row. Signing a profile in again with `--scopes` replaces an earlier `--read-only`, and `--read-only` an earlier `--scopes`. See [auth login](https://build.caitlyn.ai/cli/reference/auth/#login).
  * **Sign out of the right profile:** when there is nothing to remove, `caitlyn auth logout` names the profiles still signed in and how to sign them out. `--all` signs out of every profile, and at a terminal with more than one profile signed in, `caitlyn auth logout` asks which. See [auth logout](https://build.caitlyn.ai/cli/reference/auth/#logout).


### New operations

* [Archive a version](https://build.caitlyn.ai/sdk/archive-agent-version/) (`ArchiveAgentVersion`)
* [Cancel an unattended run](https://build.caitlyn.ai/sdk/cancel-unattended-run/) (`CancelUnattendedRun`)
* [Start an unattended run](https://build.caitlyn.ai/sdk/create-unattended-run/) (`CreateUnattendedRun`)
* [Create an unattended run trigger](https://build.caitlyn.ai/sdk/create-unattended-run-trigger/) (`CreateUnattendedRunTrigger`)
* [Delete an unattended run](https://build.caitlyn.ai/sdk/delete-unattended-run/) (`DeleteUnattendedRun`)
* [Delete an unattended run trigger](https://build.caitlyn.ai/sdk/delete-unattended-run-trigger/) (`DeleteUnattendedRunTrigger`)
* [Get the organisation](https://build.caitlyn.ai/sdk/get-organisation/) (`GetOrganisation`)
* [Get an unattended run](https://build.caitlyn.ai/sdk/get-unattended-run/) (`GetUnattendedRun`)
* [Download an unattended run's artefact](https://build.caitlyn.ai/sdk/get-unattended-run-artefact-download/) (`GetUnattendedRunArtefactDownload`)
* [Download an unattended run's attachment](https://build.caitlyn.ai/sdk/get-unattended-run-attachment-download/) (`GetUnattendedRunAttachmentDownload`)
* [Get an unattended run trigger](https://build.caitlyn.ai/sdk/get-unattended-run-trigger/) (`GetUnattendedRunTrigger`)
* [Get the workspace](https://build.caitlyn.ai/sdk/get-workspace/) (`GetWorkspace`)
* [List an unattended run's artefacts](https://build.caitlyn.ai/sdk/list-unattended-run-artefacts/) (`ListUnattendedRunArtefacts`)
* [List an unattended run's attachments](https://build.caitlyn.ai/sdk/list-unattended-run-attachments/) (`ListUnattendedRunAttachments`)
* [List an unattended run's messages](https://build.caitlyn.ai/sdk/list-unattended-run-messages/) (`ListUnattendedRunMessages`)
* [List an unattended run's policy reviews](https://build.caitlyn.ai/sdk/list-unattended-run-policy-reviews/) (`ListUnattendedRunPolicyReviews`)
* [List unattended run triggers](https://build.caitlyn.ai/sdk/list-unattended-run-triggers/) (`ListUnattendedRunTriggers`)
* [List unattended runs](https://build.caitlyn.ai/sdk/list-unattended-runs/) (`ListUnattendedRuns`)
* [Run an unattended run again](https://build.caitlyn.ai/sdk/replay-unattended-run/) (`ReplayUnattendedRun`)
* [Restore a version](https://build.caitlyn.ai/sdk/restore-agent-version/) (`RestoreAgentVersion`)
* [Rotate an unattended run trigger](https://build.caitlyn.ai/sdk/rotate-unattended-run-trigger/) (`RotateUnattendedRunTrigger`)
* Deliver a webhook to a trigger (`SendUnattendedRunTriggerDelivery`)
* [Edit a saved version](https://build.caitlyn.ai/sdk/update-agent-version/) (`UpdateAgentVersion`)
* [Rename an unattended run](https://build.caitlyn.ai/sdk/update-unattended-run/) (`UpdateUnattendedRun`)
* [Change an unattended run trigger](https://build.caitlyn.ai/sdk/update-unattended-run-trigger/) (`UpdateUnattendedRunTrigger`)
* [Update the workspace](https://build.caitlyn.ai/sdk/update-workspace/) (`UpdateWorkspace`)
* [Watch an unattended run](https://build.caitlyn.ai/sdk/watch-unattended-run/) (`WatchUnattendedRun`)


### Changed operations and types

* Every operation: can now return [`RETIRED`](https://build.caitlyn.ai/errors/RETIRED/) (410).
* [`ActorType`](https://build.caitlyn.ai/sdk/types/actor-type/): adds the value `trigger`.
* [`Agent`](https://build.caitlyn.ai/sdk/types/agent/): adds `liveVersionId` (`AgentVersionId`).
* [`AgentConfiguration`](https://build.caitlyn.ai/sdk/types/agent-configuration/): adds `revealsWithheldDocuments` (`Boolean`) and `unattended` ([`UnattendedSettings`](https://build.caitlyn.ai/sdk/types/unattended-settings/)).
* [`AgentVersion`](https://build.caitlyn.ai/sdk/types/agent-version/): adds `archivedAt` (`DateTime`), `archivedBy` ([`Actor`](https://build.caitlyn.ai/sdk/types/actor/)), `liveVersionId` (`AgentVersionId`), `status` ([`VersionStatus`](https://build.caitlyn.ai/sdk/types/version-status/)) and `versionId` (`AgentVersionId`); `name` is now optional (was required).
* [`ArchiveAgentVersion`](https://build.caitlyn.ai/sdk/archive-agent-version/): can now return [`VERSION_NOT_PUBLISHED`](https://build.caitlyn.ai/errors/VERSION_NOT_PUBLISHED/) (409) and [`VERSION_NOT_ARCHIVABLE`](https://build.caitlyn.ai/errors/VERSION_NOT_ARCHIVABLE/) (400).
* [`Citation`](https://build.caitlyn.ai/sdk/types/citation/): adds `message` ([`CitedMessage`](https://build.caitlyn.ai/sdk/types/cited-message/)).
* [`CitationSettings`](https://build.caitlyn.ai/sdk/types/citation-settings/): adds `citesUserMessages` (`Boolean`).
* [`ClearableDraftField`](https://build.caitlyn.ai/sdk/types/clearable-draft-field/): adds the values `unattended`, `unattended.emails`, `unattended.notice`, `unattended.progress` and `unattended.recipients`.
* [`ConflictError`](https://build.caitlyn.ai/errors/#error-codes): adds `unattendedRunTriggers` (`VersionTriggerList`).
* [`Conversation`](https://build.caitlyn.ai/sdk/types/conversation/): adds `latestWork` ([`AgentWork`](https://build.caitlyn.ai/sdk/types/agent-work/)).
* [`CreateConversation`](https://build.caitlyn.ai/sdk/create-conversation/) and [`GetAgentVersion`](https://build.caitlyn.ai/sdk/get-agent-version/): each can now return [`NO_LIVE_VERSION`](https://build.caitlyn.ai/errors/NO_LIVE_VERSION/) (404).
* [`CreateUnattendedRun`](https://build.caitlyn.ai/sdk/create-unattended-run/) and [`CreateUnattendedRunTrigger`](https://build.caitlyn.ai/sdk/create-unattended-run-trigger/): each can now return [`NO_LIVE_VERSION`](https://build.caitlyn.ai/errors/NO_LIVE_VERSION/) (404), [`RUN_AS_REQUIRED`](https://build.caitlyn.ai/errors/RUN_AS_REQUIRED/) (403) and [`NO_UNATTENDED_PHASE`](https://build.caitlyn.ai/errors/NO_UNATTENDED_PHASE/) (422).
* [`DeleteAgentVersion`](https://build.caitlyn.ai/sdk/delete-agent-version/): can now return [`VERSION_PUBLISHED`](https://build.caitlyn.ai/errors/VERSION_PUBLISHED/) (409); its request adds `deleteTriggers` (`Boolean`).
* [`DeleteUnattendedRun`](https://build.caitlyn.ai/sdk/delete-unattended-run/): can now return [`RUN_STILL_WRITING`](https://build.caitlyn.ai/errors/RUN_STILL_WRITING/) (409).
* [`DocumentCounts`](https://build.caitlyn.ai/sdk/types/document-counts/): adds `outOfDateCount` (`Long`).
* [`DocumentMatch`](https://build.caitlyn.ai/sdk/types/document-match/): adds `sameAsVersion` (`Integer`).
* Each response adds `pageCount` (`Long`) and `unknownLengthDocumentCount` (`Long`), in 5 operations: [`EstimateDocumentVersion`](https://build.caitlyn.ai/sdk/estimate-document-version/), [`EstimateFillInFields`](https://build.caitlyn.ai/sdk/estimate-fill-in-fields/), [`EstimateIngestion`](https://build.caitlyn.ai/sdk/estimate-ingestion/), [`EstimateLayoutAwareSearch`](https://build.caitlyn.ai/sdk/estimate-layout-aware-search/) and [`EstimateReprocessDocuments`](https://build.caitlyn.ai/sdk/estimate-reprocess-documents/).
* [`HistoryEntry`](https://build.caitlyn.ai/sdk/types/history-entry/): adds `previousVersionId` (`AgentVersionId`); `version` is now optional (was required).
* [`IngestionHints`](https://build.caitlyn.ai/sdk/types/ingestion-hints/): adds `characterCount` (`Long`), `graphicPageCount` (`Long`), `pageCount` (`Long`), `pictureCount` (`Long`), `scannedPageCount` (`Long`) and `textPageCount` (`Long`).
* [`KnowledgeBaseBinding`](https://build.caitlyn.ai/sdk/types/knowledge-base-binding/): adds `resultsPerSearch` (`Integer`).
* [`ListAgentVersions`](https://build.caitlyn.ai/sdk/list-agent-versions/): its request adds `status` (`VersionStatusList`).
* [`LiveState`](https://build.caitlyn.ai/sdk/types/live-state/): `version` is now optional (was required).
* [`MediaEmbedSettings`](https://build.caitlyn.ai/sdk/types/media-embed-settings/): adds `reservedResultCount` (`Integer`).
* [`MemorySettings`](https://build.caitlyn.ai/sdk/types/memory-settings/): adds `remembersPreferences` (`Boolean`) and `remembersSummaries` (`Boolean`).
* [`OperationProgress`](https://build.caitlyn.ai/sdk/types/operation-progress/): adds `failedCount` (`Long`).
* [`PhaseFieldType`](https://build.caitlyn.ai/sdk/types/phase-field-type/): adds the values `boolean`, `date` and `number`.
* [`ProgressUnit`](https://build.caitlyn.ai/sdk/types/progress-unit/): adds the values `phases` and `policy_sections`.
* [`PublishAgentVersion`](https://build.caitlyn.ai/sdk/publish-agent-version/): can now return [`VERSION_ARCHIVED`](https://build.caitlyn.ai/errors/VERSION_ARCHIVED/) (409) and [`VERSION_TOO_LARGE`](https://build.caitlyn.ai/errors/VERSION_TOO_LARGE/) (422).
* [`ReplaceDraftVersion`](https://build.caitlyn.ai/sdk/replace-draft-version/) and [`UpdateDraftVersion`](https://build.caitlyn.ai/sdk/update-draft-version/): each request adds `revealsWithheldDocuments` (`Boolean`) and `unattended` ([`UnattendedSettings`](https://build.caitlyn.ai/sdk/types/unattended-settings/)).
* [`RestoreAgentVersion`](https://build.caitlyn.ai/sdk/restore-agent-version/): can now return [`VERSION_NOT_ARCHIVABLE`](https://build.caitlyn.ai/errors/VERSION_NOT_ARCHIVABLE/) (400).
* [`SaveDraftVersion`](https://build.caitlyn.ai/sdk/save-draft-version/): can now return [`VERSION_TOO_LARGE`](https://build.caitlyn.ai/errors/VERSION_TOO_LARGE/) (422); its request's `name` is now optional (was required).
* [`SendMessage`](https://build.caitlyn.ai/sdk/send-message/): its request's `message` is now optional (was required).
* `SendUnattendedRunTriggerDelivery`: can now return [`TRIGGER_CANNOT_START`](https://build.caitlyn.ai/errors/TRIGGER_CANNOT_START/) (409), [`RUN_AS_REQUIRED`](https://build.caitlyn.ai/errors/RUN_AS_REQUIRED/) (403), [`FIELD_VALUE_INVALID`](https://build.caitlyn.ai/errors/FIELD_VALUE_INVALID/) (422) and [`NO_UNATTENDED_PHASE`](https://build.caitlyn.ai/errors/NO_UNATTENDED_PHASE/) (422).
* [`UpdateAgentVersion`](https://build.caitlyn.ai/sdk/update-agent-version/): can now return [`VERSION_PUBLISHED`](https://build.caitlyn.ai/errors/VERSION_PUBLISHED/) (409).
* [`UpdateUnattendedRunTrigger`](https://build.caitlyn.ai/sdk/update-unattended-run-trigger/): can now return [`TRIGGER_CANNOT_START`](https://build.caitlyn.ai/errors/TRIGGER_CANNOT_START/) (409), [`FIELD_VALUE_INVALID`](https://build.caitlyn.ai/errors/FIELD_VALUE_INVALID/) (422) and [`NO_UNATTENDED_PHASE`](https://build.caitlyn.ai/errors/NO_UNATTENDED_PHASE/) (422).
* [`UpdateWorkspace`](https://build.caitlyn.ai/sdk/update-workspace/): can now return [`FIELD_READ_ONLY`](https://build.caitlyn.ai/errors/FIELD_READ_ONLY/) (400) and [`ORIGIN_NOT_VALID`](https://build.caitlyn.ai/errors/ORIGIN_NOT_VALID/) (400).
* [`UploadPurpose`](https://build.caitlyn.ai/sdk/types/upload-purpose/): adds `unattendedRun` ([`UnattendedRunUploadPurpose`](https://build.caitlyn.ai/sdk/types/unattended-run-upload-purpose/)).
* Operations that return [`ValidationError`](https://build.caitlyn.ai/errors/#error-codes): can now return [`AGENT_NOT_FOUND`](https://build.caitlyn.ai/errors/AGENT_NOT_FOUND/) (400) and [`AGENT_VERSION_NOT_FOUND`](https://build.caitlyn.ai/errors/AGENT_VERSION_NOT_FOUND/) (400).
* [`WatchWorkspaceEvents`](https://build.caitlyn.ai/sdk/watch-workspace-events/): its request adds `agentIds` (`AgentIdList`).
* [`WorkspaceEvent`](https://build.caitlyn.ai/sdk/types/workspace-event/): adds `unattendedRunProgressChanged` ([`UnattendedRunProgressChangedEvent`](https://build.caitlyn.ai/sdk/types/unattended-run-progress-changed-event/)) and `unattendedRunStatusChanged` ([`UnattendedRunStatusChangedEvent`](https://build.caitlyn.ai/sdk/types/unattended-run-status-changed-event/)).


### Breaking API changes

* [`AgentConfiguration`](https://build.caitlyn.ai/sdk/types/agent-configuration/): drops `deniedDocuments`.
* [`AgentVersion`](https://build.caitlyn.ai/sdk/types/agent-version/): drops `matchesLive`; `basedOn` is now `AgentVersionReference` (was `AgentVersionName`).
* [`CitationSettings`](https://build.caitlyn.ai/sdk/types/citation-settings/): drops `userMessages`.
* [`CompareAgentVersions`](https://build.caitlyn.ai/sdk/compare-agent-versions/): its request's `version` is now `AgentVersionReference` (was `AgentVersionName`) and `withVersion` is now `AgentVersionReference` (was `AgentVersionName`).
* [`Conversation`](https://build.caitlyn.ai/sdk/types/conversation/), [`ConversationCreated`](https://build.caitlyn.ai/sdk/types/conversation-created/) and [`ToolSearchSettings`](https://build.caitlyn.ai/sdk/types/tool-search-settings/): each `version` is now `AgentVersionReference` (was `AgentVersionName`).
* [`CreateConversation`](https://build.caitlyn.ai/sdk/create-conversation/), [`DeleteAgentVersion`](https://build.caitlyn.ai/sdk/delete-agent-version/) and [`GetAgentVersion`](https://build.caitlyn.ai/sdk/get-agent-version/): each request's `version` is now `AgentVersionReference` (was `AgentVersionName`).
* [`Document`](https://build.caitlyn.ai/sdk/types/document/): drops `superseded`.
* [`DocumentCounts`](https://build.caitlyn.ai/sdk/types/document-counts/): adds the required `failedCount` (`Long`) and the required `processingCount` (`Long`); drops `failed`, `outOfDate` and `processing`.
* [`DocumentMatch`](https://build.caitlyn.ai/sdk/types/document-match/): drops `restoresVersion`.
* [`DocumentVersion`](https://build.caitlyn.ai/sdk/types/document-version/): adds the required `processingStatus` ([`DocumentStatus`](https://build.caitlyn.ai/sdk/types/document-status/)); drops `current` and `latest`; `status` is now [`DocumentVersionStatus`](https://build.caitlyn.ai/sdk/types/document-version-status/) (was `DocumentStatus`).
* Each response adds the required `documentCount` (`Long`); drops `documents`, `documentsOfUnknownLength` and `pages`, in 5 operations: [`EstimateDocumentVersion`](https://build.caitlyn.ai/sdk/estimate-document-version/), [`EstimateFillInFields`](https://build.caitlyn.ai/sdk/estimate-fill-in-fields/), [`EstimateIngestion`](https://build.caitlyn.ai/sdk/estimate-ingestion/), [`EstimateLayoutAwareSearch`](https://build.caitlyn.ai/sdk/estimate-layout-aware-search/) and [`EstimateReprocessDocuments`](https://build.caitlyn.ai/sdk/estimate-reprocess-documents/).
* [`FieldWork`](https://build.caitlyn.ai/sdk/types/field-work/): adds the required `documentCount` (`Long`), the required `unembeddedCount` (`Long`), the required `unfilledCount` (`Long`) and the required `unindexedCount` (`Long`); drops `documents`, `embed`, `index` and `values`.
* [`HistoryEntry`](https://build.caitlyn.ai/sdk/types/history-entry/) and [`LiveState`](https://build.caitlyn.ai/sdk/types/live-state/): each adds the required `versionId` (`AgentVersionId`).
* [`IngestionHints`](https://build.caitlyn.ai/sdk/types/ingestion-hints/): drops `characters`, `graphicPages`, `pages`, `pictures`, `scannedPages` and `textPages`.
* [`KnowledgeBaseBinding`](https://build.caitlyn.ai/sdk/types/knowledge-base-binding/): drops `numberOfResults`.
* [`KnowledgeBaseEngine`](https://build.caitlyn.ai/sdk/types/knowledge-base-engine/): adds the required `dimensionCount` (`Integer`); drops `dimensions`.
* [`LatestVersion`](https://build.caitlyn.ai/sdk/types/latest-version/): adds the required `processingStatus` ([`DocumentStatus`](https://build.caitlyn.ai/sdk/types/document-status/)); drops `status`.
* [`LiveAvatarSettings`](https://build.caitlyn.ai/sdk/types/live-avatar-settings/): `answerVersion` is now `AgentVersionReference` (was `AgentVersionName`).
* [`MediaEmbedSettings`](https://build.caitlyn.ai/sdk/types/media-embed-settings/): drops `reservedResults`.
* [`MemorySettings`](https://build.caitlyn.ai/sdk/types/memory-settings/): drops `preferences` and `summaries`.
* [`Message`](https://build.caitlyn.ai/sdk/types/message/) and [`MessageStarted`](https://build.caitlyn.ai/sdk/types/message-started/): each `agentVersion` is now `AgentVersionReference` (was `AgentVersionName`).
* [`OperationProgress`](https://build.caitlyn.ai/sdk/types/operation-progress/): drops `failed`.
* [`PublishAgentVersion`](https://build.caitlyn.ai/sdk/publish-agent-version/): its request's `expectedLive` is now `AgentVersionReference` (was `AgentVersionName`) and `version` is now `AgentVersionReference` (was `AgentVersionName`).
* [`ReplaceDraftVersion`](https://build.caitlyn.ai/sdk/replace-draft-version/) and [`UpdateDraftVersion`](https://build.caitlyn.ai/sdk/update-draft-version/): each request drops `deniedDocuments`.
* [`ResetDraftVersion`](https://build.caitlyn.ai/sdk/reset-draft-version/): its request's `from` is now `AgentVersionReference` (was `AgentVersionName`).


### BREAKING CHANGES

* what a `create` returns is the new thing's scope, with the new thing only as `created`, in every SDK
* the API names counts as counts and settings for what they do, and a document version's status is its standing, in every SDK and the CLI
* **typescript:** the transport client, the tracing and coding-agent options and the session's hostname have the names the other SDKs give them
* **python:** the request timeout, the session, ETags, `fields`, asynchronous pages, the messages scope types and `LocalFile` have the names the other SDKs give them, and a client needs a workspace and auth
* **go:** the coding-agent and wait options, initialisms, `SERIALISATION_FAILED`, a conversation's messages type and a version's delete and save inputs follow the other SDKs and the API
* **rust:** the coding-agent option, `workspace_host()`, ETags, `WaitTimeout`, conflict errors, sync's `LocalFile`, the message scope and optional text follow the other SDKs and the API
* **cli:** auth status shows every profile and the scopes each sign-in was granted, and its JSON is a list of profiles

# [0.12.0](https://github.com/caitlyn-ai/sdk/compare/v0.11.0...v0.12.0) (2026-11-29)


### Features

* **cli:** caitlyn ai setup sets up your project's AI coding tools to work with Caitlyn, and sign-in offers it ([af8012f](https://github.com/caitlyn-ai/sdk/commit/af8012f93e12aecda97decbbc2f0baaad6750734))
  * **One command for your AI tools:** `caitlyn ai setup` finds the AI coding tools your project uses (Claude Code, Cursor, Codex, GitHub Copilot, Gemini CLI) and gives each the Caitlyn CLI's instructions, Claude Code its skill, and each the workspace's MCP server. See [Set up your AI tools](https://build.caitlyn.ai/cli/ai-agents/#set-up-your-ai-tools).
  * **Nothing written without you:** it shows every file it would create or change, with the full diff if you ask, and writes only once you agree. An AI tool running it gets the plan as JSON and needs `--yes`. No credentials go into any file. See [Set up your AI tools](https://build.caitlyn.ai/cli/ai-agents/#set-up-your-ai-tools).
  * **Kept up to date, and undone:** `caitlyn ai status` says what is set up and whether it is out of date, `caitlyn ai setup --check` fails a CI job when it is, and `caitlyn ai remove` takes it all out again, leaving your own content as it was. See [Set up your AI tools](https://build.caitlyn.ai/cli/ai-agents/#set-up-your-ai-tools).
  * **Offered at sign-in:** `caitlyn auth login` asks once, when you're in a project with AI tools that isn't set up yet. See [Set up your AI tools](https://build.caitlyn.ai/cli/ai-agents/#set-up-your-ai-tools).
  * **`help agents --write` shows its change:** it prints a diff of what it wrote, and `--dry-run` shows it without writing. See [Tell your agent about the CLI](https://build.caitlyn.ai/cli/ai-agents/#tell-your-agent-about-the-cli).
  * **Errors you can read at a terminal:** a person at a terminal now gets errors as a message, with the nearest commands and what to run next, even when JSON is the configured output. Scripts, CI and AI agents still get the JSON, and `--error-format` or `CAITLYN_ERROR_FORMAT` chooses either. See [When something fails](https://build.caitlyn.ai/cli/#when-something-fails).
  * **Help after any command:** `caitlyn ai help`, `caitlyn agents draft help` and `caitlyn help ai setup` show the same help as `--help`, for every command group, and a mistyped command now suggests the nearest ones. See [Finding your way](https://build.caitlyn.ai/cli/#finding-your-way).
* a beta of every SDK as soon as the API changes, and a clear error for an operation the server does not have ([5d6a86b](https://github.com/caitlyn-ai/sdk/commit/5d6a86bbd7899e53d8226c93a4ddf13e65936698))
  * **Betas between releases:** each change to the API is published as a beta, `<next>b<n>` on PyPI and `<next>-beta.<n>` on npm (the `beta` dist-tag), on crates.io and as a Go tag, once every SDK's tests pass on it. Stable releases are unchanged. See [Install](https://build.caitlyn.ai/getting-started/#install).
  * **An operation the server does not have:** a server too old for an operation answers [UNKNOWN_OPERATION](https://build.caitlyn.ai/errors/UNKNOWN_OPERATION/), and every SDK raises `NotSupportedByServer` for it, naming the release the operation needs, even on a client's first call. See [Versions and older servers](https://build.caitlyn.ai/getting-started/#versions-and-older-servers).
* **cli:** the CLI says it's in preview, in its docs, caitlyn version, its help and its installers ([551a8ac](https://github.com/caitlyn-ai/sdk/commit/551a8aca7167e7030f483927eddc5149b6c2fb8c))
  * **In preview, and says so:** the CLI ships on the stable channel, with the SDKs, but its commands, flags and output may still change. Its docs, `caitlyn version` (and `stability` in `caitlyn version --json`), the top-level help and the installers say so; other commands' output and errors don't. See [The Caitlyn CLI](https://build.caitlyn.ai/cli/).
* **cli:** usage data for Caitlyn, when you turn it on, is sent the way Caitlyn's intake takes it ([d653da1](https://github.com/caitlyn-ai/sdk/commit/d653da1e4f055246285054ae1841ae314bda42a8))
  * **Sent in small batches:** each request holds at most 100 events and 64 KB. A request Caitlyn can't accept is dropped rather than sent again, and one it can't take yet waits for next time. See [How usage data for Caitlyn is sent](https://build.caitlyn.ai/cli/telemetry/#how-usage-data-for-caitlyn-is-sent).
  * **Told to stop, it stops:** if Caitlyn asks a version of the CLI to stop sending, it deletes what it queued and sends nothing more, `caitlyn telemetry status` says so, and `caitlyn telemetry on` starts it again. See [How usage data for Caitlyn is sent](https://build.caitlyn.ai/cli/telemetry/#how-usage-data-for-caitlyn-is-sent).
  * **The exact time:** each event carries the time its run started, to the millisecond, in place of the hour. See [What is sent](https://build.caitlyn.ai/cli/telemetry/#what-is-sent).
* **model:** publishing and resetting an agent's draft are safe to retry, and a grant that isn't safe for guests is refused ([a9febb9](https://github.com/caitlyn-ai/sdk/commit/a9febb905c4f3457c6b8fa4c78fa2e839d680afd))
  * **Retry-safe publishing and resets:** [`PublishAgentVersion`](https://build.caitlyn.ai/sdk/publish-agent-version/) and [`ResetDraftVersion`](https://build.caitlyn.ai/sdk/reset-draft-version/) take an idempotency key (`idempotencyKey`, sent as `Idempotency-Key`), which the SDKs send for you, so a call that times out is retried without publishing twice. Reusing a key with a different request is refused with `UnprocessableContentError` (422). See [Retries](https://build.caitlyn.ai/retries/).
  * **Guest-safe access:** [`PutAccess`](https://build.caitlyn.ai/sdk/put-access/) refuses a grant that isn't safe for a role that guests use, with [`RBAC_NOT_GUEST_SAFE`](https://build.caitlyn.ai/errors/RBAC_NOT_GUEST_SAFE/) (`UnprocessableContentError`, 422), and can now return `PermissionDeniedError` (403). See [RBAC_NOT_GUEST_SAFE](https://build.caitlyn.ai/errors/RBAC_NOT_GUEST_SAFE/).
* an application can say which CI system and which AI agent run it, in the user agent ([2968907](https://github.com/caitlyn-ai/sdk/commit/2968907d9ef9ea38ef7ad4f856dbd9033c48cfb6))
  * **Name your application:** every SDK takes an app ID, `ci` and `agent` when you create the client, and sends them at the end of its user agent (`app/release-bot#2.1.0 ci/gitlab agent/claude-code`), so your workspace can count calls from CI and from agents. TypeScript takes an app ID for the first time. See [Name your application](https://build.caitlyn.ai/getting-started/#name-your-application).
  * **Checked before anything is sent:** a `ci` or `agent` value outside 1 to 32 characters of `a-z`, `0-9` and `-` fails when the client is created. See [Name your application](https://build.caitlyn.ai/getting-started/#name-your-application).
* every SDK refuses a value outside its range before sending ([c3b60ec](https://github.com/caitlyn-ai/sdk/commit/c3b60ec052a665a5b040c0259d27b22e34237e7b))
  * **No round trip for a request that cannot succeed:** a `limit` of 500 where the most is 100, or a `temperature` of 2 in an agent's configuration, now raises before anything is sent. See [Errors the SDK raises itself](https://build.caitlyn.ai/errors/#errors-the-sdk-raises-itself).
  * **The same error as the server's:** it is the validation error a 400 raises, code `VALIDATION_FAILED`, with a field error naming the query parameter or the body value, and `status` 0. Code that already handles the server's refusal handles this one. See [VALIDATION_FAILED](https://build.caitlyn.ai/errors/VALIDATION_FAILED/).
* **cli:** the Caitlyn CLI ([df587f8](https://github.com/caitlyn-ai/sdk/commit/df587f82072e024c47edda501f13dddef1a74cb4))
  * **Every operation is a command:** `caitlyn`, a single binary released at the SDKs' version, makes each public operation a command named after its SDK call (`caitlyn kb documents get <id> --kb <kb>`), with help from the API's own documentation. See [The Caitlyn CLI](https://build.caitlyn.ai/cli/).
  * **Readable on a terminal, JSON in a pipe:** it prints a table to a terminal and JSON when piped, pages through lists, and reports a failure as the API's error with an exit code and the commands to run next. See [Output formats](https://build.caitlyn.ai/cli/#output-formats).
  * **Install it your way:** an install script, package managers, a container image or signed archives, each release verifiable. See [Installing the CLI](https://build.caitlyn.ai/cli/install/).
  * **Made for AI agents:** it knows when an agent is driving it, asks before anything that can't be undone, and can sign the agent in with a narrower token. See [AI agents and the CLI](https://build.caitlyn.ai/cli/ai-agents/).
  * **Your own traces:** it can send its traces to your own OpenTelemetry collector, and says what usage data it sends to Caitlyn and how to turn it off. See [Your own traces](https://build.caitlyn.ai/cli/telemetry/#your-own-traces).


### Bug Fixes

* a call you cancel ends cancelled in every SDK, even when its answer had already come back ([db4f870](https://github.com/caitlyn-ai/sdk/commit/db4f8705ea047009f7e19464f6d00e511dd637ee))
  * **Cancelled wins:** a call cancelled after its attempt was answered, before the SDK handed back a result, now ends with the language's own cancellation error in every SDK, rather than with that answer or error, and nothing more is sent. Before, a cancel that landed between an answer and a retry could return the answer (Go returned the 503). See [How long it waits](https://build.caitlyn.ai/retries/#how-long-it-waits).
* **cli:** chat, events tail and the watch commands stay readable on a terminal whatever output is configured ([c8348af](https://github.com/caitlyn-ai/sdk/commit/c8348af97daaaa4fc4d0468baa1563ff1f487190))
  * **Chat on a terminal is a conversation:** `caitlyn chat` renders the answer, and opens a conversation when given no message, whatever output your configuration or `CAITLYN_OUTPUT` sets; so do `events tail` and the `watch` commands. `--output` on the command itself, piped output, CI and AI agents get the events as data, as before. See [Conversations and streams](https://build.caitlyn.ai/cli/#conversations-and-streams).
* **cli:** a command that needs --yes and --confirm asks for both in one error ([c8348af](https://github.com/caitlyn-ai/sdk/commit/c8348af97daaaa4fc4d0468baa1563ff1f487190))
  * **Every missing confirmation at once:** in CI or an agent's session, a command that needs `--yes` and `--confirm <id>` says so in one error, and its next step gives both, so one retry is enough. See [Exit codes](https://build.caitlyn.ai/cli/exit-codes/).
* **cli:** kb documents download saves the document to a file ([c8348af](https://github.com/caitlyn-ai/sdk/commit/c8348af97daaaa4fc4d0468baa1563ff1f487190))
  * **Saving a document:** `caitlyn kb documents download` saves the document's bytes, to its own name in the current folder or to `--out <file>` (`-O`), never overwriting a file without `--force`. `--out -` writes them to stdout, but not to a terminal unless they're text, and `--url-only` prints the address as before. `-o` is still the output format, and a file name given to it says to use `--out`. See [knowledge-bases documents download](https://build.caitlyn.ai/cli/reference/knowledge-bases/documents/#download).
* **cli:** agents draft publish says to give --name when the workspace needs one ([c8348af](https://github.com/caitlyn-ai/sdk/commit/c8348af97daaaa4fc4d0468baa1563ff1f487190))
  * **Naming a published draft:** when the workspace refuses to publish a draft without a name, the error says to give `--name`, with the command to run. See [agents draft publish](https://build.caitlyn.ai/cli/reference/agents/draft/#publish).
* **cli:** --generate-input no longer needs the flags it is meant to show ([c8348af](https://github.com/caitlyn-ai/sdk/commit/c8348af97daaaa4fc4d0468baa1563ff1f487190))
  * **Input skeletons:** `--generate-input` prints a command's input skeleton without its required flags or `--if-match`: finding them out is what it's for. See [knowledge-bases documents update](https://build.caitlyn.ai/cli/reference/knowledge-bases/documents/#update).
* **cli:** knowledge-bases create --wait waits for the knowledge base it created ([c8348af](https://github.com/caitlyn-ai/sdk/commit/c8348af97daaaa4fc4d0468baa1563ff1f487190))
  * **Waiting on a new knowledge base:** `caitlyn knowledge-bases create --wait` follows the knowledge base it just created until it's ready, rather than stopping because no knowledge base was named. See [knowledge-bases create](https://build.caitlyn.ai/cli/reference/knowledge-bases/#create).
* **cli:** kb sync --estimate works when pricing is unavailable ([c8348af](https://github.com/caitlyn-ai/sdk/commit/c8348af97daaaa4fc4d0468baa1563ff1f487190))
  * **Estimates without a price:** `caitlyn kb sync --estimate` prints the plan and how much it would upload when pricing is unavailable, says the price is unavailable, and exits 0. See [kb sync](https://build.caitlyn.ai/cli/reference/knowledge-bases/#sync).
* **cli:** the docs index for AI tools is llms.txt alone, and caitlyn commands --json no longer links llms-full.txt ([48e5e57](https://github.com/caitlyn-ai/sdk/commit/48e5e57410379dcf9a0386197a34340f7decbc91))
  * **One index, in the llms.txt format:** the developer docs publish `llms.txt` and the CLI's own `/cli/llms.txt`, each linking every page at its Markdown copy. The one-file versions, `llms-full.txt`, are gone: they aren't part of the format. `caitlyn commands --json` no longer has `docs.llmsFull`. See [AI agents and the CLI](https://build.caitlyn.ai/cli/ai-agents/).
* **model:** a call to a Caitlyn server older than 5.149.0 is refused before it is sent ([658869d](https://github.com/caitlyn-ai/sdk/commit/658869db123e0a1dc1630c59997e8bfd0ab66886))
  * **An older server is refused before sending:** against a server older than 5.149.0, the release that launched v3, a call raises `NotSupportedByServer` without sending it, where it was sent and refused by the server. See [Versions and older servers](https://build.caitlyn.ai/getting-started/#versions-and-older-servers).

# [0.11.0](https://github.com/caitlyn-ai/sdk/compare/v0.10.1...v0.11.0) (2026-11-20)


### Features

* one page of any list, and its pages, in every SDK ([0c580a7](https://github.com/caitlyn-ai/sdk/commit/0c580a75b2f25df25aa76b38a9b15f8097ff8d4d))
  * **One page at a time:** `list(…).page()` makes one request from the input's `cursor` and returns its `items`, `nextCursor` and `hasNextPage`, so a table can show a page without reading the ones before it. See [Read one page](https://build.caitlyn.ai/pagination/#read-one-page).
  * **The next page:** `page.nextPage()` reads the page after it with the same input, and on the last page gives nothing without a request. See [Read the next page](https://build.caitlyn.ai/pagination/#read-the-next-page).
  * **Every page:** `list(…).pages()` yields every page from the cursor, and iterating the list still yields every item, so existing loops are unchanged. See [Iterate the pages](https://build.caitlyn.ai/pagination/#iterate-the-pages).
  * **TypeScript keeps the cursor:** a TypeScript list is now `Paginated`, which no longer throws `nextCursor` away. See [Carry on from a cursor](https://build.caitlyn.ai/pagination/#carry-on-from-a-cursor).


## [0.10.1](https://github.com/caitlyn-ai/sdk/compare/v0.10.0...v0.10.1) (2026-11-18)


### Bug Fixes

* timeouts, upload windows and uploads S3 accepts ([c3b5ebd](https://github.com/caitlyn-ai/sdk/commit/c3b5ebdd0d0dafa44880c2887af80c5afbaeb92a))
  * **Timeouts:** a stalled upload fails after 60 seconds without progress, and an unanswered call after 120 seconds, each retried first, instead of waiting for ever. See [Retries](https://build.caitlyn.ai/retries/#what-is-retried).
  * **Uploads S3 accepts:** batch uploads in TypeScript, Go and Rust are accepted by S3 whatever fields the upload policy carries, as Python's always were. See [Build a batch yourself](https://build.caitlyn.ai/guides/how-ingestion-works/#build-a-batch-yourself).
  * **Your own upload window:** `uploadWindowSeconds` on a new batch sets how long its uploads have, down to a minute, and the SDK renews the policy halfway through each one. See [Create an ingestion batch](https://build.caitlyn.ai/sdk/create-ingestion-batch/).
  * **Cancel one item:** a batch's item can be cancelled on its own, leaving the rest of the batch to carry on. See [Cancelled items](https://build.caitlyn.ai/guides/how-ingestion-works/#cancelled-items).


### New operations

* [Cancel a batch item](https://build.caitlyn.ai/sdk/cancel-ingestion-batch-item/) (`CancelIngestionBatchItem`)


### Changed operations and types

* Each request's `ifMatch` is now `EntityTagCondition` (was `EntityTag`), in 14 operations: [`CreateDocumentVersion`](https://build.caitlyn.ai/sdk/create-document-version/), [`PutAccess`](https://build.caitlyn.ai/sdk/put-access/), [`ReplaceDraftVersion`](https://build.caitlyn.ai/sdk/replace-draft-version/), [`ResetDraftVersion`](https://build.caitlyn.ai/sdk/reset-draft-version/), [`SaveDraftVersion`](https://build.caitlyn.ai/sdk/save-draft-version/), [`StartIngestionBatch`](https://build.caitlyn.ai/sdk/start-ingestion-batch/), [`UpdateAgent`](https://build.caitlyn.ai/sdk/update-agent/), [`UpdateDocument`](https://build.caitlyn.ai/sdk/update-document/), [`UpdateDraftVersion`](https://build.caitlyn.ai/sdk/update-draft-version/), [`UpdateField`](https://build.caitlyn.ai/sdk/update-field/), [`UpdateFolder`](https://build.caitlyn.ai/sdk/update-folder/), [`UpdateIngestionBatch`](https://build.caitlyn.ai/sdk/update-ingestion-batch/), [`UpdateIngestionBatchItem`](https://build.caitlyn.ai/sdk/update-ingestion-batch-item/) and [`UpdateKnowledgeBase`](https://build.caitlyn.ai/sdk/update-knowledge-base/).
* [`CreateIngestionBatch`](https://build.caitlyn.ai/sdk/create-ingestion-batch/): its request adds `uploadWindowSeconds` (`Integer`).
* [`CreateUpload`](https://build.caitlyn.ai/sdk/create-upload/): its request adds `expiresInSeconds` (`Integer`).
* [`IngestionBatch`](https://build.caitlyn.ai/sdk/types/ingestion-batch/): adds `uploadWindowSeconds` (`Integer`).


# [0.10.0](https://github.com/caitlyn-ai/sdk/compare/v0.9.0...v0.10.0) (2026-11-17)


### Features

* aligned error codes and safer batch uploads ([314e0dd](https://github.com/caitlyn-ai/sdk/commit/314e0ddc0d287e44ea77ce5eaa0a8aaed4218859))
  * **Public readers:** a folder or document can be opened to anyone, guests and anonymous visitors of a public agent included, with the new `public` readers setting. See [Readers](https://build.caitlyn.ai/sdk/types/readers/).
  * **One code per failure:** every error code has a named constant in each SDK, and any failure during a call, an unreadable file or an undecodable response included, reaches you as a Caitlyn error with a code, the language's own error kept as its cause. See [Errors the SDK raises itself](https://build.caitlyn.ai/errors/#errors-the-sdk-raises-itself).
  * **Renamed codes:** `INGESTION_FILE_MISSING` (Rust) and `SYNC_FILE_UNKNOWN` (Python) are now `INGESTION_ITEM_HAS_NO_FILE`, and a failed job with no code of its own is `JOB_FAILED`. See [Error codes](https://build.caitlyn.ai/errors/#error-codes).
  * **Versions not numbered:** deleting a document version by its number before its versions are numbered gives its own conflict code. See [VERSIONS_NOT_NUMBERED](https://build.caitlyn.ai/errors/VERSIONS_NOT_NUMBERED/).
  * **Long uploads finish:** a batch renews its upload policy while any upload is still in flight, and its watch, wait and sync read the batch again after its upload deadline, so a large last file is never failed as expired although it arrives. See [What happens to a batch](https://build.caitlyn.ai/guides/how-ingestion-works/#what-happens-to-a-batch).
  * **Enum values to come:** in TypeScript an enum's type accepts values this SDK version does not know yet, so a `switch` that relied on being exhaustive needs a default case. See [Errors](https://build.caitlyn.ai/errors/#handling-errors).


### Changed operations and types

* [`DeleteDocumentVersion`](https://build.caitlyn.ai/sdk/delete-document-version/): can now return [`VERSIONS_NOT_NUMBERED`](https://build.caitlyn.ai/errors/VERSIONS_NOT_NUMBERED/) (409).
* [`IngestionBatch`](https://build.caitlyn.ai/sdk/types/ingestion-batch/): adds `uploadsExpireAt` (`DateTime`).
* [`ReadersKind`](https://build.caitlyn.ai/sdk/types/readers-kind/): adds the value `public`.


### Breaking API changes

* [`IngestionBatchStatus`](https://build.caitlyn.ai/sdk/types/ingestion-batch-status/): drops the value `expired`.


# [0.9.0](https://github.com/caitlyn-ai/sdk/compare/v0.8.2...v0.9.0) (2026-11-17)


### Features

* SDK 0.9.0: callable scopes, one type per thing, watch and wait, sync and batch upload, and the developer docs ([92e92e5](https://github.com/caitlyn-ai/sdk/commit/92e92e567a38736d5ec757f5a56526a4b35401bd))
  * **Callable scopes:** `kb.documents(id)` names a document without sending anything, and every call on it is at hand. See [Groups and operations](https://build.caitlyn.ai/sdk/#groups-and-operations).
  * **One type per thing:** a document is a `Document` wherever a call returns one, with no separate summary or output type. See [Document](https://build.caitlyn.ai/sdk/types/document/).
  * **Watch and wait:** a document, folder, batch or job has `watch()` for its events and `wait()` for its end. See [Wait for a document](https://build.caitlyn.ai/sdk/helpers/document-wait/) and [Streaming](https://build.caitlyn.ai/streaming/).
  * **Sync and batch upload:** `kb.ingestion.sync` keeps a folder in step, and a batch you build yourself has `upload.estimate` and `upload`. See [How ingestion works](https://build.caitlyn.ai/guides/how-ingestion-works/).
  * **The developer docs:** guides, the SDK and API references, and this changelog. See [Getting started](https://build.caitlyn.ai/getting-started/).


### BREAKING CHANGES

* SDK 0.9.0: callable scopes, one type per thing, watch and wait, sync and batch upload, and the developer docs

## [0.8.2](https://github.com/caitlyn-ai/sdk/compare/v0.8.1...v0.8.2) (2026-11-16)


### Bug Fixes

* **docs:** code in a table never breaks mid-word, and a table too wide for a phone scrolls ([f2bfd62](https://github.com/caitlyn-ai/sdk/commit/f2bfd62956ac75deb72950096003b53703816bf5))

## [0.8.1](https://github.com/caitlyn-ai/sdk/compare/v0.8.0...v0.8.1) (2026-11-15)


### Bug Fixes

* a stream connection open a minute or more restarts the STREAM_LOST count, so a quiet watch outlives the hourly end ([8d40be5](https://github.com/caitlyn-ai/sdk/commit/8d40be5c75fb15f4c957345fbcdc008c444ee07d))

# [0.8.0](https://github.com/caitlyn-ai/sdk/compare/v0.7.0...v0.8.0) (2026-11-15)


### Features

* the SDKs call every operation the v3 server implements, and deliver stream.reset ([156ad34](https://github.com/caitlyn-ai/sdk/commit/156ad341901ff7014f92e09ce5638fd0dd510764))


### BREAKING CHANGES

* the SDKs call every operation the v3 server implements, and deliver stream.reset

# [0.7.0](https://github.com/caitlyn-ai/sdk/compare/v0.6.0...v0.7.0) (2026-11-13)


### Bug Fixes

* **typescript:** CaitlynError declares the fields every Caitlyn error carries ([29ab90e](https://github.com/caitlyn-ai/sdk/commit/29ab90e661817f175b20c207d11c75b5cc423b0d))


### Features

* **auth:** one refresh per refresh token, across clients sharing a store; a workspace URL is its hostname ([11a4464](https://github.com/caitlyn-ai/sdk/commit/11a44640cd999e18071737bca90796edac5a377f))


### BREAKING CHANGES

* **auth:** one refresh per refresh token, across clients sharing a store; a workspace URL is its hostname

# [0.6.0](https://github.com/caitlyn-ai/sdk/compare/v0.5.0...v0.6.0) (2026-11-13)


### Bug Fixes

* **python:** ValidationError.errors is a list of FieldError models ([173e08a](https://github.com/caitlyn-ai/sdk/commit/173e08ad9d3f0b932a111d127cc4d54a780890dc))


### BREAKING CHANGES

* **python:** ValidationError.errors is a list of FieldError models

# [0.5.0](https://github.com/caitlyn-ai/sdk/compare/v0.4.0...v0.5.0) (2026-11-13)


### Features

* **typescript:** the Node build sends requests with Node's built-in fetch ([d7153f2](https://github.com/caitlyn-ai/sdk/commit/d7153f216320ce180e22eb60b7b9abb33fd1bfb7))


### BREAKING CHANGES

* **typescript:** the Node build sends requests with Node's built-in fetch

# [0.4.0](https://github.com/caitlyn-ai/sdk/compare/v0.3.0...v0.4.0) (2026-11-13)


### Features

* **retry:** a client-side retry budget in every SDK ([d8b7bad](https://github.com/caitlyn-ai/sdk/commit/d8b7bad3f22784ef4fb2997bbecd828defc1d0d1))

# [0.3.0](https://github.com/caitlyn-ai/sdk/compare/v0.2.0...v0.3.0) (2026-11-12)


### Features

* **typescript:** every build runs on sdk-core's own runtime, without AWS retries, event streams or endpoint rules ([4a3075a](https://github.com/caitlyn-ai/sdk/commit/4a3075aa4a2986aa38d92edcf0b68a2fbf747f83))
