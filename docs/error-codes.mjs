// What each error code means and what to do about it: the hand-written part of each page in the error
// reference, https://build.caitlyn.ai/errors/{code} (the `type` of every error body). The status, the error
// class in each SDK and the operations that list the error come from the model (scripts/docs-reference.mjs).
// Every code in an error shape's @errorCodes needs an entry here, or the docs build fails.
export const ERROR_CODES = {
  VALIDATION_FAILED: {
    meaning: 'The request is malformed: a member is missing, has the wrong type or is out of range. On an update, it is also what a member that is both set and named in `clear`, or a `clear` entry that cannot be cleared, gets.',
    action: 'Read `errors` on the error: one entry per member or parameter at fault, with a JSON pointer to it, its own code and a description. Fix the request; sending it again unchanged fails the same way.',
  },
  UNKNOWN_FIELD: {
    meaning: 'The request has a member the operation does not define. v3 refuses unknown members rather than ignoring them, so a misspelt member is never silently dropped.',
    action: 'Check the member names against the operation\'s reference page. An SDK only sends members it knows, so this usually means a hand-built request, or a member newer than the server (the SDKs check that before sending; see [Versions](/getting-started/#versions-and-older-servers)).',
  },
  UNKNOWN_FILTER: {
    meaning: 'A list request has a filter or filter operator the operation does not declare. For a custom filter, that includes a field the resource does not have, or an operator the field\'s type does not take.',
    action: 'Use only the filters the operation\'s reference page lists; for a custom filter, use a field and operator its filter rules list. An unknown filter is refused rather than ignored, so a misspelt filter never silently returns everything. The SDKs check custom filters against the rules before sending, so a refusal with `status` 0 was never sent.',
  },
  INVALID_FILTER_VALUE: {
    meaning: 'A list request has a custom filter the operation accepts, but its value does not fit the field: a value the field does not allow, in the wrong form, or longer than 2,000 characters.',
    action: 'Send a value the field\'s rule allows. The operation\'s filter rules give each field\'s rule; its reference page links the operation that reads them. For a field whose `valueFormat` is `version`, send the version as text, not a number, so `5.120` keeps its digits. The SDKs check custom filters against the rules before sending, so a 400 from the server usually means a hand-built request, a value over 2,000 characters, a call made when the filter rules could not be read, or a value the rules allow that the server\'s finer check refuses, such as a date that is not a real calendar day.',
  },
  UNKNOWN_SORT: {
    meaning: 'A list request asks to sort by a field the operation cannot sort by.',
    action: 'Sort by a field the operation\'s reference page lists as sortable. Put a `-` before it for descending order.',
  },
  INVALID_CURSOR: {
    meaning: 'The `cursor` did not come from this list with these filters.',
    action: 'Pass the previous page\'s `nextCursor`, or start again without one. Keep the same filters and sort from page to page. The SDKs\' list iterators handle cursors for you ([Pagination](/pagination/)).',
  },
  UNAUTHENTICATED: {
    meaning: 'No credential was sent, or it has expired or is not valid.',
    action: 'Check the credential, and sign in again if it has expired. In the `clientCredentials`, `oauth`, `awsIam` and `workloadIdentity` sign-in modes, the SDKs get a new token and send the call once more before raising this. If you still get it, the credential itself is at fault: a revoked personal access token, a rotated client secret, or an `oauth` refresh token that was refused (sign the person in again). See [Authentication](/authentication/).',
  },
  PERMISSION_DENIED: {
    meaning: 'The caller lacks the operation\'s permission, or its kind of credential may not call it. Some operations are for people only, and some are not for guests.',
    action: 'Grant the permission, or use another credential. The operation\'s reference page lists the permission and who may call it: grant it to the person or API client, or give the API client a scope that includes it. A record the caller may not see is 404, not 403.',
  },
  NOT_AVAILABLE_TO_CREDENTIALS: {
    meaning: 'The operation issues or revokes credentials, so no token may call it: its permission belongs to no scope. A credential that could create credentials would escape its own revocation.',
    action: 'Do this in the Caitlyn app while signed in, not with a token.',
  },
  PRIMARY_WORKSPACE_REQUIRED: {
    meaning: "Only the organisation's primary workspace serves this organisation-wide operation.",
    action: "Call it on the primary workspace's hostname: create the client for that workspace and call the operation there.",
  },
  NOT_FOUND: {
    meaning: 'The record does not exist, or the caller may not see it. The two are deliberately the same, so identifiers cannot be probed. For an agent version, it is also what someone without the agent\'s version access grant gets for the draft or a saved version.',
    action: 'Check the identifier, and that the caller has access to the record (and, for the draft or a saved version, the version access grant).',
  },
  NO_LIVE_VERSION: {
    meaning: 'The agent has no live version: none has been published or chosen yet, so `live` names nothing. Every operation that asks for `live` answers this, from reading the version to starting a run, creating a trigger on it, or listing runs with `agentVersion=live`.',
    action: 'Name a version instead (`draft`, or one from `agents.versions.list`), or publish one to make it live, then try again.',
  },
  CONFLICT: {
    meaning: "The resource's current state does not allow the request. For example, the upload has already been used, or a message was sent while the answer to the previous one was still being written.",
    action: "Wait for the other work to finish, or start from a fresh state (a new upload, for example), then try again. The error's `detail` says what the conflict is.",
  },
  TRIGGER_CANNOT_START: {
    meaning: "A trigger cannot start a run now because of its run-as role, client or version, or the agent's live version; `detail` says which. It is one of these: its version names no role to run as, that role cannot start runs of the agent, its client was revoked, the version cannot run unattended, or (on `live`) the agent has no live version. A scheduled firing refused this way is skipped and reported, not retried.",
    action: "Fix what `detail` names. When the version names no role to run as, or one that cannot start its runs, set its `runAs` to a role that can (`unattended-runs.create` and the agent's read grant). Make a version that cannot run unattended able to run unattended. For a trigger on `live` with no live version, publish one. A trigger whose client was revoked must be created again. Then try again.",
  },
  RUN_STILL_WRITING: {
    meaning: 'The run was interrupted, but its server came back and is still writing to it.',
    action: 'Delete it once it stops; retry later.',
  },
  RETIRED: {
    meaning: 'The operation, or a field the request set, has passed its sunset day and no longer works. It was deprecated first; the `detail` names what was retired and what to use instead.',
    action: "Move to its replacement, which `detail` names. The operation's reference page names it too. Sending the request again fails the same way, so the SDKs never retry it.",
  },
  ALREADY_EXISTS: {
    meaning: 'A name that must be unique is already taken.',
    action: 'Choose another name, or fetch and use the record that already has it.',
  },
  IDEMPOTENCY_KEY_IN_USE: {
    meaning: 'A request with the same `Idempotency-Key` is still being processed.',
    action: 'Wait, then send the request again with the same key: once the first request has finished, the server answers with its result instead of acting twice.',
  },
  OPERATION_NOT_CANCELLABLE: {
    meaning: 'A request tried to cancel an Operation that is not a document ingestion, the only kind that can be cancelled. `detail` names its kind. An Operation is a long-running task.',
    action: 'Let it finish: this kind of Operation cannot be cancelled.',
  },
  PRECONDITION_FAILED: {
    meaning: "`If-Match` does not match the resource's current ETag: someone changed it after you read it.",
    action: 'Read the resource again, redo your change on it, and send it with the new ETag. Never retry with the old one.',
  },
  PAYLOAD_TOO_LARGE: {
    meaning: 'The body, a file or the `context` of a sent message is over its documented limit.',
    action: 'Send less: split the file, or trim the context. The limit is on the member\'s or operation\'s reference page.',
  },
  IDEMPOTENCY_KEY_REUSED: {
    meaning: 'The `Idempotency-Key` was already used with a different request body.',
    action: 'Use a new key for a different request. The SDKs make a new key for every call and reuse it only for that call\'s retries, so this comes from passing your own key twice.',
  },
  RUN_AS_REQUIRED: {
    meaning: 'The agent version names no role to run as, so it cannot run unattended: an unattended run acts as its version\'s `runAs` role.',
    action: 'Set `runAs` on the agent version (in its draft, then publish), choosing a role whose access the run should have, and start the run again.',
  },
  NO_UNATTENDED_PHASE: {
    meaning: 'No phase of the agent version\'s workflow runs unattended, so a run would stop at once waiting for a person.',
    action: 'Mark the phases that need no person as unattended, or start a conversation. A phase is marked in the version\'s workflow.',
  },
  FIELD_VALUE_INVALID: {
    meaning: 'A start field is missing or has a value the version doesn\'t take. This happens with a webhook delivery\'s `fields`, or with a paused trigger\'s start fields when it is resumed. Nothing starts.',
    action: 'Give an accepted value to each start field the trigger doesn\'t fix: one the version accepts, as you would give it to start the run yourself. For a paused trigger, change its start fields to suit its version in the same change that resumes it. See [Start runs from a webhook](/guides/run-an-agent-unattended/#start-runs-from-a-webhook).',
  },
  PRECONDITION_REQUIRED: {
    meaning: 'The update sent no `If-Match` header.',
    action: 'Read the resource, then send its ETag with the update (TypeScript `{ ifMatch }`, Python `if_match=`, Go `caitlyn.WithIfMatch`, Rust `.if_match(…)`).',
  },
  RATE_LIMITED: {
    meaning: 'Too many requests.',
    action: 'Wait for `Retry-After` (on the error as `retryAfterSeconds`) and try again. The SDKs do this for operations that are safe to repeat, up to their attempt limit ([Retries](/retries/)).',
  },
  INTERNAL: {
    meaning: 'An unexpected failure in Caitlyn.',
    action: 'Quote the `requestId` to Caitlyn support. The SDKs do not retry it.',
  },
  SERVICE_UNAVAILABLE: {
    meaning: "A service Caitlyn depends on is briefly down, or the request's audit event could not be recorded. Caitlyn refuses a write it cannot audit.",
    action: 'Wait for `Retry-After` and try again; the SDKs do this for operations that are safe to repeat ([Retries](/retries/)). The error carries `Retry-After` as `retryAfterSeconds`.',
  },
  VERSION_NOT_DELETABLE: {
    meaning: 'The version named cannot be deleted. `draft` and `live` are not saved versions: every agent keeps both, the draft being the version you edit and live whichever version is published.',
    action: 'Delete a saved version by its name (from `agents.versions.list`). To change what live serves, publish another version; to discard the draft\'s changes, reset the draft from a saved version.',
  },
  VERSION_IN_USE: {
    meaning: "Something still uses the agent version, so it cannot be deleted or archived. Live may point at it, or a share link, a domain or a live avatar may answer with it. An unattended run trigger that runs it also stops it being deleted. The detail names what uses it.",
    action: "Move whatever uses it to another version, then try again. Publish another version so live points at that, and move any share link, domain or live avatar to one. When triggers use it, the error lists them (`unattendedRunTriggers`, by ID and title): delete them, or delete the version with `deleteTriggers` set to delete them with it. See [Change an agent safely](/guides/change-an-agent-safely/).",
  },
  VERSION_IN_HISTORY: {
    meaning: "The agent version was live once, so it cannot be deleted. An entry in the agent's live history names it, and versions are the record of what was live, so one the history names is kept.",
    action: "Nothing to fix: the version stays as part of the record. Only a saved version that was never live can be deleted.",
  },
  VERSION_PUBLISHED: {
    meaning: "The agent version has been published, so it cannot be edited or deleted. A published version is the record of what live served, and never changes.",
    action: "Edit the draft and publish it as a new version. To take a published version out of the list, archive it instead.",
  },
  VERSION_ARCHIVED: {
    meaning: "The agent version is archived, so it cannot be published.",
    action: "Restore the version first, then publish it.",
  },
  VERSION_NOT_PUBLISHED: {
    meaning: "The agent version has never been published, so it cannot be archived: only a published version is kept as a record.",
    action: "Delete a version that was never published instead of archiving it.",
  },
  VERSION_NOT_ARCHIVABLE: {
    meaning: "`draft` and `live` cannot be archived or restored: they are not saved versions, and every agent keeps both.",
    action: "Archive or restore a saved version by its name (from `agents.versions.list`).",
  },
  VERSION_TOO_LARGE: {
    meaning: "The draft is too large to save or publish as a version. Copying it would need more stored records than one database transaction can write.",
    action: "Make the draft smaller (fewer or shorter instructions, examples or other members), then save or publish it again.",
  },
  DOCUMENT_INGESTION_IN_PROGRESS: {
    meaning: "The document is still processing a version, so it takes no new one yet.",
    action: "Wait for the version in progress to finish (the document's `wait()` in the SDKs), then add the new one. The error's `Retry-After` says when to try again.",
  },
  INGESTION_BATCH_UNRESOLVED: {
    meaning: "The ingestion batch has items the plan left unresolved, so it cannot start.",
    action: "Resolve each one, or start again with a policy that settles them. The SDKs' `ingestion.sync` passes them to your resolver. The batch stays planned until then.",
  },
  TARGET_IN_USE: {
    meaning: "An ingestion batch is working on this document, so other changes to it are refused until the batch has finished with it.",
    action: "Wait for the batch to finish, or cancel it, then try again. The error's `Retry-After` says when.",
  },
  VERSIONS_NOT_NUMBERED: {
    meaning: "A request tried to delete a document version by its number before the versions are numbered. The delete was refused: a version's number is its place in upload order, and until the versions are numbered, deleting one would shift every later number.",
    action: "Try again once they are numbered. Or delete `latest`, which works either way.",
  },
  METADATA_FIELD_UNDEFINED: {
    meaning: "The metadata names a field the knowledge base does not define.",
    action: "Use a field the knowledge base defines, or add this one first. The knowledge base lists its fields. `errors` points at each field at fault.",
  },
  METADATA_VALUE_INVALID: {
    meaning: "A metadata value does not fit its field's definition: the wrong type, or a value the field does not allow.",
    action: "Check each value against the field's definition on the knowledge base. `errors` points at each value at fault.",
  },
  METADATA_FIELD_PASSAGE_SCOPED: {
    meaning: "The field is set for each passage, not for the document as a whole. So it cannot be given with the document.",
    action: "Leave the field out of the document's metadata: Caitlyn fills it in for each passage as the document is processed.",
  },
  METADATA_LIMIT_EXCEEDED: {
    meaning: "The metadata is over a limit: too many fields, or a value or the whole too large.",
    action: "Send less: drop fields you do not need, or shorten long values. `errors` points at what is over.",
  },
  RBAC_NOT_GUEST_SAFE: {
    meaning: "A role guests use would get a grant that isn't safe for guests. This is checked on a knowledge base's access, and a role that anonymous visitors use counts as one guests use. It's refused for what the grant is, not for what you can do.",
    action: "Give that role only guest-safe grants, or use a role guests don't use. Only the grants you're adding are judged, so the role's existing grants don't block other changes.",
  },
  BATCH_ITEM_CONTENT_AMBIGUOUS: {
    meaning: "An ingestion batch item says both what its content is (its checksum, size and type) and where to fetch it from, or neither.",
    action: "Give each item exactly one: the file's description, for a file you upload, or a `fetchUrl`, for one Caitlyn fetches.",
  },
  CONTENT_REJECTED: {
    meaning: "The knowledge base's content checks refused the file. They guard what documents a knowledge base takes.",
    action: "Check that the file is one this knowledge base should hold. Sending it again unchanged is refused the same way.",
  },
  CONFIGURATION_TOO_LARGE: {
    meaning: "The agent's configuration would be larger than 256 KiB.",
    action: "Make the configuration smaller: shorten the instructions, or move reference material into a knowledge base the agent searches.",
  },
  ATTACHMENTS_NOT_ACCEPTED: {
    meaning: "The conversation's agent does not take this attachment: it takes no attachments, or not this many, this large or of this type.",
    action: "Check the agent's attachment settings. The SDKs check them before anything is uploaded, so nothing is sent for a file the agent would refuse.",
  },
  FIELD_READ_ONLY: {
    meaning: "An update sent a member that can be read but never changed, for any caller. Examples are a resource's `id`, and a workspace's `hostname` and `timeZone`. A refused update changes nothing.",
    action: "Leave the member out of the update. The SDKs send only the members an update takes, so this comes from a hand-built HTTP request, such as a resource read and sent back whole. `errors` points at each member at fault. To change a workspace's `hostname` or `timeZone`, ask Caitlyn support.",
  },
  AGENT_NOT_FOUND: {
    meaning: "The request names an agent, such as the workspace's default agent, that is not in this workspace. A refused update changes nothing.",
    action: "Check the agent's ID (from `agents.list`). `errors` points at the member at fault.",
  },
  AGENT_VERSION_NOT_FOUND: {
    meaning: "The request names a version the agent does not have, such as the `version` of the workspace's default agent. A refused update changes nothing.",
    action: "Name `draft`, `live` or a saved version from `agents.versions.list`. `live` is accepted even before the agent has a live version: it means whichever version is live.",
  },
  ORIGIN_NOT_VALID: {
    meaning: "A web origin or script URL in the embedding or analytics settings is not in an accepted form. It may be an origin with a path or a query, a scheme the list does not take, a content security source with no scheme, a keyword such as `'self'` or a bare `*`, a citation frame host with no dot in its hostname, or a tracking script URL that is not `https://` or is too long. A refused update changes nothing in the workspace's settings.",
    action: "Fix each value `errors` points at: each entry says what that member takes. Give each origin as a scheme, a hostname and an optional port, with no path or query, for example `https://intranet.example.com`. Citation frame hosts take `http` or `https`, and a bare hostname with a dot in it is taken as `https://`. Content security sources take `http`, `https`, `ws` or `wss`, and may start the hostname with `*.` to cover its subdomains. Give a tracking script as an `https://` URL. A content security source the list already holds may be sent back as it was read.",
  },
};

// Codes the server's routing sends that no operation declares, because they are about the address, not an operation:
// each gets a page at https://build.caitlyn.ai/errors/{code} like the model's codes (scripts/docs-reference.mjs), and
// scripts/check-error-codes.mjs reads this list as the codes the SDKs read but never raise. The docs build fails when
// the server's routing codes (PROTOCOL.md 9) and this list differ.
export const ROUTING_CODES = {
  UNKNOWN_OPERATION: {
    status: 404,
    meaning: 'This server has no operation at the request\'s address. Usually the operation is newer than the server: the SDK was generated from a later model than the workspace runs.',
    action: 'Use an SDK release no newer than the workspace\'s, or wait for it to be updated. The SDKs raise `NotSupportedByServer` for it (Go `NotSupportedByServerError`, Rust `Error::NotSupportedByServer`), naming the operation, the release it needs and the server\'s version; nothing ran. A hand-built request should check its path against the operation\'s reference page.',
  },
  METHOD_NOT_ALLOWED: {
    status: 405,
    meaning: 'The address exists, but not with this HTTP method. Usually the operation is newer than the server, and shares its address with an older one. The response\'s `Allow` header lists the methods the address takes.',
    action: 'Use an SDK release no newer than the workspace\'s, or wait for it to be updated. The SDKs raise `NotSupportedByServer` for it, as for `UNKNOWN_OPERATION`; nothing ran. A 405 without this code, from a proxy in front of Caitlyn, is the generic error instead. A hand-built request should check its method against the operation\'s reference page.',
  },
};

