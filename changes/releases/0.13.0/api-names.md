---
type: feat
breaking: true
replaces: model-5-177-1
summary: the API names counts as counts and settings for what they do, and a document version's status is its standing, in every SDK and the CLI
---

- **Counts are named as counts:** an estimate's `documents`, `pages` and `documentsOfUnknownLength` are now
  `documentCount`, `pageCount` and `unknownLengthDocumentCount`
  (`document_count` and so on in Python and Rust, `DocumentCount` in Go), and a file's hints take `pageCount`,
  `textPageCount`, `scannedPageCount`, `graphicPageCount`, `pictureCount` and `characterCount`. A knowledge base's
  document counts, a job's progress, a field's outstanding work, a search engine's `dimensionCount` and media's
  `reservedResultCount` are named the same way, and a planned item's `restoresVersion` is `sameAsVersion`. See
  [What it costs](/guides/how-ingestion-works/#what-it-costs).
- **Settings are named for what they do:** memory's `preferences` and `summaries` are `remembersPreferences` and
  `remembersSummaries`, citations' `userMessages` is `citesUserMessages`, `deniedDocuments` is
  `revealsWithheldDocuments`, and a knowledge base binding's `numberOfResults` is `resultsPerSearch`. See
  [Change the draft](/guides/change-an-agent-safely/#change-the-draft).
- **A version's standing:** `matchesLive` is gone: a named version's `status` is `live` for the one live points at. A
  version's `name`, and live's and a history entry's `version`, are optional, as a version carried over without a name
  has only its ID: `*string` in Go and `Option<String>` in Rust. See
  [Keep the draft you tested](/guides/change-an-agent-safely/#keep-the-draft-you-tested).
- **A document version's standing:** a document version's `status` is now its standing against the version search uses
  (`current`, `newer` or `older`), and its processing is `processingStatus`; a document's latest version's `status` is
  `processingStatus` too, and `current`, `latest` and a document's `superseded` are gone. See
  [Replace a document with a new version](/guides/load-documents/#replace-a-document-with-a-new-version).
- **In the CLI:** every name above changes in the CLI too: in its flags, its output and tables, the files `--from-file`
  reads, and the paths `--set`, `--query` and `--jq` name. `caitlyn agents draft update` and `agents draft replace` take
  `--reveals-withheld-documents` where they took `--denied-documents`, the one flag renamed. A setting is set by its new
  name, so `--set 'memory=json:{"preferences":true}'` becomes `--set 'memory=json:{"remembersPreferences":true}'`, and a
  query reads the new members, so `--query "items[?matchesLive]"` becomes `--query "items[?status=='live']"`. A
  version's table shows `status` where it showed `matchesLive`, a document version's `processingStatus` where it showed
  `current`, and a knowledge base's counts as `processingCount` and `failedCount`. See
  [agents draft update](/cli/reference/agents/draft/update/) and [Output formats](/cli/#output-formats).
