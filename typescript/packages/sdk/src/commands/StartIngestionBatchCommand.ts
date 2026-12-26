// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { StartIngestionBatchInput, StartIngestionBatchOutput } from "../models/models_1";
import { StartIngestionBatch$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link StartIngestionBatchCommand}.
 */
export interface StartIngestionBatchCommandInput extends StartIngestionBatchInput {}
/**
 * @public
 *
 * The output of {@link StartIngestionBatchCommand}.
 */
export interface StartIngestionBatchCommandOutput extends StartIngestionBatchOutput, __MetadataBearer {}

/**
 * Starts a planned ingestion batch, and returns the upload policy for the items that need bytes.
 *
 * `If-Match` is optional. Without it, the batch starts as it stands; with it, a batch that changed
 * since that ETag is refused with 412. A stale plan is planned again first. Each item's write is then checked and
 * claimed: a new document is reserved at its path, and an existing one is protected by its own
 * version, so a document that changed since the plan becomes a `changed_since_plan` conflict. An item
 * the caller may not write is marked `failed` with `PERMISSION_DENIED`, and the rest carry on; the
 * call still answers 202. Each item's `externalId`, `sourceUrl`, `metadata` and `extraMetadata` are
 * checked here and written later, when its upload is reported: an item whose `metadata` the
 * knowledge base refuses is marked `failed` with a `METADATA_*` code, and one whose `externalId`
 * another document holds with `ALREADY_EXISTS`, before anything is written for it. An
 * `update_metadata` item is written here, needs no upload, and ends `updated`. Refused with 409
 * `INGESTION_BATCH_UNRESOLVED` while any item is `unresolved`. Returns 202 with the batch and one
 * upload policy: list the items to upload with `filter[status][eq]=awaiting_upload`, upload each to
 * its `objectKey`, then report them with CompleteIngestionBatchUploads.
 *
 * Each item that removes a document (`remove`, or an overwrite) is checked by the server for the
 * files delete permission, and each item that moves one, or adds a new version of one, for the files
 * update permission, and the token's scope covers it too. An item that fails the check is marked
 * `failed` with `PERMISSION_DENIED` and the rest carry on. This holds whether the batch starts
 * through StartIngestionBatch or by itself under `start: when_planned`, so the permission is checked
 * per item, not once on the call.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, StartIngestionBatchCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, StartIngestionBatchCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // StartIngestionBatchInput
 *   knowledgeBaseId: "STRING_VALUE", // required
 *   ingestionBatchId: "STRING_VALUE", // required
 *   ifMatch: "STRING_VALUE",
 * };
 * const command = new StartIngestionBatchCommand(input);
 * const response = await client.send(command);
 * // { // StartIngestionBatchOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   etag: "STRING_VALUE", // required
 * //   batch: { // IngestionBatch
 * //     id: "STRING_VALUE", // required
 * //     knowledgeBaseId: "STRING_VALUE", // required
 * //     status: "draft" || "planning" || "planned" || "running" || "succeeded" || "completed_with_failures" || "failed" || "cancelled", // required
 * //     start: "when_planned" || "manual", // required
 * //     awaitMoreItems: true || false, // required
 * //     policy: { // IngestionPolicy
 * //       onConflict: { // ConflictRules
 * //         default: "ask" || "skip" || "new_version" || "overwrite" || "fail",
 * //         pathTaken: "ask" || "skip" || "new_version" || "overwrite" || "fail",
 * //         ambiguousContent: "ask" || "skip" || "new_version" || "overwrite" || "fail",
 * //         duplicatePath: "ask" || "skip" || "new_version" || "overwrite" || "fail",
 * //         duplicateExternalKey: "ask" || "skip" || "new_version" || "overwrite" || "fail",
 * //         duplicateInBatch: "ask" || "skip" || "new_version" || "overwrite" || "fail",
 * //         changedSincePlan: "ask" || "skip" || "new_version" || "overwrite" || "fail",
 * //       },
 * //       onRemove: "remove" || "ask" || "skip",
 * //       onUnchanged: "skip" || "reingest",
 * //       onMoved: "move" || "copy" || "skip",
 * //     },
 * //     scope: { // IngestionBoundary
 * //       folderPath: "STRING_VALUE", // required
 * //     },
 * //     itemCount: Number("long"), // required
 * //     counts: { // IngestionBatchCounts
 * //       byOutcome: { // OutcomeCountMap
 * //         "<keys>": Number("long"),
 * //       },
 * //       byStatus: { // ItemStatusCountMap
 * //         "<keys>": Number("long"),
 * //       },
 * //     },
 * //     percent: Number("int"),
 * //     eta: { // Eta
 * //       seconds: { // NumberRange
 * //         low: Number("double"), // required
 * //         high: Number("double"), // required
 * //       },
 * //     },
 * //     planExpiresAt: new Date("TIMESTAMP"),
 * //     uploadsExpireAt: new Date("TIMESTAMP"),
 * //     createdBy: { // Actor
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     createdAt: new Date("TIMESTAMP"), // required
 * //     updatedAt: new Date("TIMESTAMP"), // required
 * //     startedAt: new Date("TIMESTAMP"),
 * //     endedAt: new Date("TIMESTAMP"),
 * //     failure: { // IngestionBatchFailure
 * //       code: "conflict_policy_fail" || "planning_failed" || "internal_error", // required
 * //       message: "STRING_VALUE", // required
 * //     },
 * //     uploadWindowSeconds: Number("int"),
 * //     etag: "STRING_VALUE", // required
 * //   },
 * //   uploadPolicy: { // UploadPolicy
 * //     uploadUrl: "STRING_VALUE", // required
 * //     formFields: { // FormFieldMap // required
 * //       "<keys>": "STRING_VALUE",
 * //     },
 * //     keyPrefix: "STRING_VALUE", // required
 * //     maxByteSize: Number("long"), // required
 * //     expiresAt: new Date("TIMESTAMP"), // required
 * //   },
 * // };
 *
 * ```
 *
 * @param StartIngestionBatchCommandInput - {@link StartIngestionBatchCommandInput}
 * @returns {@link StartIngestionBatchCommandOutput}
 * @see {@link StartIngestionBatchCommandInput} for command's `input` shape.
 * @see {@link StartIngestionBatchCommandOutput} for command's `response` shape.
 * @see {@link CaitlynClientResolvedConfig | config} for CaitlynClient's `config` shape.
 *
 * @throws {@link ConflictError} (client fault)
 *  The resource's state does not allow the request, a unique name is taken, or a request with the
 * same idempotency key is still in progress. An agent version that live points at, or that a share
 * link, a domain or a live avatar uses (`VERSION_IN_USE`), cannot be deleted or archived, and one an
 * unattended run trigger uses cannot be deleted (`VERSION_IN_USE`); one that
 * live history names (`VERSION_IN_HISTORY`) or that has been published (`VERSION_PUBLISHED`) cannot
 * be deleted or edited; an archived version cannot be published until it is restored
 * (`VERSION_ARCHIVED`); and a version that has never been published cannot be archived
 * (`VERSION_NOT_PUBLISHED`). A
 * document still being ingested takes no new version (`DOCUMENT_INGESTION_IN_PROGRESS`), and an
 * ingestion batch with unresolved items cannot start (`INGESTION_BATCH_UNRESOLVED`).
 * `TARGET_IN_USE` refuses a write to a path an ingestion batch has reserved for a new document
 * (CreateDocument, or UpdateDocument renaming or moving a document onto it) while the batch holds
 * the path; once the batch's reservation has lapsed, the path is free and the write goes ahead. It
 * is also an ingestion batch item's failure when the document its plan found changed, or something
 * else took it, before the batch could act on it. `DOCUMENT_INGESTION_IN_PROGRESS` and
 * `TARGET_IN_USE` answers carry `Retry-After`: for `TARGET_IN_USE`, the seconds left on the batch's
 * reservation. A document whose versions are not numbered yet cannot have one deleted by number
 * (`VERSIONS_NOT_NUMBERED`). A trigger that cannot start a run now refuses its delivery, and a change
 * that resumes it, with `TRIGGER_CANNOT_START`: its client was revoked, or the authority it was set up
 * with can no longer start these runs (and the trigger is paused); the detail says which.
 * An unattended run that has been reported `interrupted` but whose server came back and is still
 * writing to it cannot be deleted until it stops (`RUN_STILL_WRITING`).
 *
 * @throws {@link NotFoundError} (client fault)
 *  The record does not exist, or the caller may not see it. The two are deliberately the same, so
 * identifiers cannot be probed. An agent that has no live version, because none has been published
 * or chosen yet, answers `NO_LIVE_VERSION` wherever `live` is asked for: name a version instead, or
 * publish one to make it live.
 *
 * @throws {@link PreconditionFailedError} (client fault)
 *  `If-Match` does not match the resource's current ETag: it changed since the caller read it.
 *
 * @throws {@link GoneError} (client fault)
 *  The operation, or a member the request used, has passed its sunset day and no longer works:
 * use what its deprecation named instead. Before that day, a call to a deprecated operation, or one
 * that sets a deprecated member of its input, still works, and its response carries `Deprecation`,
 * `Sunset` and `Link` headers that say so.
 *
 * @throws {@link InternalError} (server fault)
 *  An unexpected server failure. Not retried by the SDKs.
 *
 * @throws {@link PermissionDeniedError} (client fault)
 *  The caller may not call this operation: it lacks the permission, its credential type may not
 * call it, or the operation is served only on the organisation's primary workspace. Decided before
 * any record is read, except `RUN_AS_REQUIRED`: an agent version that names no role to run as cannot
 * run unattended, which is known once the version is read. A record the caller may not see is 404
 * instead.
 *
 * @throws {@link ServiceUnavailableError} (server fault)
 *  A dependency is briefly unavailable, or the request's audit event could not be recorded; wait for
 * `Retry-After` and try again.
 *
 * @throws {@link TooManyRequestsError} (client fault)
 *  Too many requests; wait for `Retry-After` and try again.
 *
 * @throws {@link UnauthenticatedError} (client fault)
 *  No credential was sent, or it is expired or not valid.
 *
 * @throws {@link ValidationError} (client fault)
 *  The request is malformed: a member is missing, the wrong type or out of range; it has a member,
 * filter or sort field the operation does not define; a custom filter's value does not fit the
 * field (`INVALID_FILTER_VALUE`); its cursor is not valid for this list; it
 * asks to delete `draft` or `live`, which every agent keeps, or to archive or restore them
 * (`VERSION_NOT_ARCHIVABLE`); an agent configuration would be larger than 256 KiB; or a file is
 * meant for a conversation whose agent takes no attachments. A member a caller may only read is
 * refused with `FIELD_READ_ONLY`; an agent or version that does not exist in the workspace with
 * `AGENT_NOT_FOUND` or `AGENT_VERSION_NOT_FOUND`; and a web origin that is not valid with
 * `ORIGIN_NOT_VALID`.
 *
 * @throws {@link CaitlynServiceException}
 * <p>Base exception class for all service exceptions from Caitlyn service.</p>
 *
 *
 * @example Start a planned batch
 * ```javascript
 * //
 * const input = {
 *   ifMatch: `"4"`,
 *   ingestionBatchId: "0193a6f3-0001-7a2b-8c3d-4e5f60718293",
 *   knowledgeBaseId: "KB4T7YQ2WL"
 * };
 * const command = new StartIngestionBatchCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   batch: {
 *     awaitMoreItems: false,
 *     createdAt: "2026-11-16T01:02:03.000Z",
 *     etag: `"5"`,
 *     id: "0193a6f3-0001-7a2b-8c3d-4e5f60718293",
 *     itemCount: 3,
 *     knowledgeBaseId: "KB4T7YQ2WL",
 *     policy: {
 *       onConflict: {
 *         default: "skip"
 *       }
 *     },
 *     start: "manual",
 *     startedAt: "2026-11-16T01:03:00.000Z",
 *     status: "running",
 *     updatedAt: "2026-11-16T01:03:00.000Z",
 *     uploadsExpireAt: "2026-11-16T01:38:00.000Z"
 *   },
 *   etag: `"5"`,
 *   uploadPolicy: {
 *     expiresAt: "2026-11-16T01:33:00.000Z",
 *     formFields: {
 *       policy: "eyJleHBpcmF0aW9uIjoi",
 *       x-amz-signature: "3f1c"
 *     },
 *     keyPrefix: "batches/0193a6f3-0001-7a2b-8c3d-4e5f60718293/",
 *     maxByteSize: 2147483648,
 *     uploadUrl: "https://uploads.example.com/"
 *   }
 * }
 * *\/
 * ```
 *
 * @example Items still need a decision
 * ```javascript
 * //
 * const input = {
 *   ifMatch: `"3"`,
 *   ingestionBatchId: "0193a6f3-0001-7a2b-8c3d-4e5f60718293",
 *   knowledgeBaseId: "KB4T7YQ2WL"
 * };
 * const command = new StartIngestionBatchCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class StartIngestionBatchCommand extends command<StartIngestionBatchCommandInput, StartIngestionBatchCommandOutput>(
  _ep0,
  _mw0,
  "StartIngestionBatch",
  StartIngestionBatch$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: StartIngestionBatchInput;
      output: StartIngestionBatchOutput;
    };
    sdk: {
      input: StartIngestionBatchCommandInput;
      output: StartIngestionBatchCommandOutput;
    };
  };
}
