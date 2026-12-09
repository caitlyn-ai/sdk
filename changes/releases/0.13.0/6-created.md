---
type: feat
breaking: true
replaces: created-accessor
summary: what a `create` returns is the new thing's scope, with the new thing only as `created`, in every SDK
---

- **The new thing is `created`:** the scope a `create` returns holds what the call returned as `created`, in every
  SDK: the new thing itself, or the call's response where it holds the thing beside other members (a document and
  its operation). In 0.12.0, TypeScript merged the thing's fields onto the scope, Python added them as properties as
  well as `result`, and Go and Rust kept them as `Result` and `result()`. Now a new agent's name is
  `agent.created.name` everywhere, and a created ingestion batch's `created.start` is its start mode while
  `batch.start()` stays the call. See [Handles](/sdk/sdk-types/handles/).
- **TypeScript:** read the thing's fields from `created`, which is not enumerable, like `$metadata`: after
  `const agent = await caitlyn.agents.create(…)`, `agent.name` becomes `agent.created.name`, and a new document's
  `doc.status` becomes `doc.created.document.status`. A wait chained on a `create` gives the finished thing itself,
  not its scope, as `(await create(…)).wait()` and every other SDK do: after
  `const doc = await kb.documents.create(file).wait()`, `doc.status` reads as before, `doc.documentId` becomes
  `doc.id`, and a call moves to the document's scope, so `doc.replace(file)` becomes
  `kb.documents(doc.id).replace(file)`. Because `created` is not enumerable, `JSON.stringify` and `console.log` of
  what a `create` returned no longer show the thing's fields: log `agent.created`. See
  [Handles](/sdk/sdk-types/handles/).
- **Python:** `agent.result` (the whole new thing) becomes `agent.created`, and a field read on the scope moves to it:
  `agent.name` becomes `agent.created.name`, and a new document's `doc.document` becomes `doc.created.document`. See
  [Handles](/sdk/sdk-types/handles/).
- **Go:** the `Result` field of a `Created…` type, such as `CreatedAgent`, becomes `Created`: `agent.Result.Name`
  becomes `agent.Created.Name`. See [Handles](/sdk/sdk-types/handles/).
- **Rust:** `Created::result()` becomes `created()`, and `into_result()` becomes `into_created()`:
  `agent.result().name` becomes `agent.created().name`. See [Handles](/sdk/sdk-types/handles/).
