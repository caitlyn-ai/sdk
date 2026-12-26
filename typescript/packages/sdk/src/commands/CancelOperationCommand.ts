// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { CancelOperationInput, CancelOperationOutput } from "../models/models_1";
import { CancelOperation$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link CancelOperationCommand}.
 */
export interface CancelOperationCommandInput extends CancelOperationInput {}
/**
 * @public
 *
 * The output of {@link CancelOperationCommand}.
 */
export interface CancelOperationCommandOutput extends CancelOperationOutput, __MetadataBearer {}

/**
 * Cancels an Operation's work.
 *
 * Work not started yet is dropped; work running is stopped. Only `document_ingestion` can be
 * cancelled today: a cancelled first version removes the document, and a cancelled new version
 * leaves the current one serving. Any other kind is refused with 409 `OPERATION_NOT_CANCELLABLE`,
 * and a final Operation with 409 `CONFLICT`. Returns the Operation, which becomes `cancelled` once
 * the work has stopped.
 *
 * Needs the files update permission. For `document_ingestion` the server also checks, on the
 * document the Operation reads, the permission that started it (`files.create` for a new document,
 * `files.update` for a new version or a retry) and the document's readers. A caller without it
 * gets 404, as for an Operation it may not see.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, CancelOperationCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, CancelOperationCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // CancelOperationInput
 *   knowledgeBaseId: "STRING_VALUE", // required
 *   operationId: "STRING_VALUE", // required
 * };
 * const command = new CancelOperationCommand(input);
 * const response = await client.send(command);
 * // { // CancelOperationOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   operation: { // Operation
 * //     id: "STRING_VALUE", // required
 * //     kind: "document_ingestion" || "document_update" || "folder_change" || "permissions_change" || "knowledge_base_deletion" || "layout_aware_search" || "fill_in" || "reprocess", // required
 * //     status: "queued" || "running" || "succeeded" || "completed_with_failures" || "failed" || "cancelled", // required
 * //     target: { // OperationTarget
 * //       type: "knowledge_base" || "folder" || "document", // required
 * //       id: "STRING_VALUE", // required
 * //       knowledgeBaseId: "STRING_VALUE",
 * //     },
 * //     progress: { // OperationProgress
 * //       completed: Number("long"), // required
 * //       total: Number("long"),
 * //       failedCount: Number("long"),
 * //       unit: "documents" || "passages" || "stages" || "phases" || "policy_sections", // required
 * //     },
 * //     percent: Number("int"),
 * //     eta: { // Eta
 * //       seconds: { // NumberRange
 * //         low: Number("double"), // required
 * //         high: Number("double"), // required
 * //       },
 * //     },
 * //     costSoFar: { // Cost
 * //       low: Number("double"), // required
 * //       high: Number("double"), // required
 * //       unit: "usd" || "percent_of_plan", // required
 * //     },
 * //     createdAt: new Date("TIMESTAMP"), // required
 * //     startedAt: new Date("TIMESTAMP"),
 * //     updatedAt: new Date("TIMESTAMP"),
 * //     endedAt: new Date("TIMESTAMP"),
 * //     createdBy: { // Actor
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     error: { // OperationError
 * //       code: "STRING_VALUE", // required
 * //       detail: "STRING_VALUE",
 * //     },
 * //     partialFailures: [ // PartialFailureList
 * //       { // PartialFailure
 * //         targetId: "STRING_VALUE",
 * //         code: "STRING_VALUE", // required
 * //         detail: "STRING_VALUE",
 * //       },
 * //     ],
 * //   },
 * // };
 *
 * ```
 *
 * @param CancelOperationCommandInput - {@link CancelOperationCommandInput}
 * @returns {@link CancelOperationCommandOutput}
 * @see {@link CancelOperationCommandInput} for command's `input` shape.
 * @see {@link CancelOperationCommandOutput} for command's `response` shape.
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
 * @example Stop a document's ingestion
 * ```javascript
 * //
 * const input = {
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   operationId: "0193a6f2-2222-7b3c-9d4e-5f6071829304"
 * };
 * const command = new CancelOperationCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   operation: {
 *     createdAt: "2026-11-10T01:02:03.000Z",
 *     id: "0193a6f2-2222-7b3c-9d4e-5f6071829304",
 *     kind: "document_ingestion",
 *     status: "running",
 *     target: {
 *       id: "doc-3b7f9e21",
 *       knowledgeBaseId: "KB4T7YQ2WL",
 *       type: "document"
 *     }
 *   }
 * }
 * *\/
 * ```
 *
 * @example A kind of work that cannot be cancelled
 * ```javascript
 * //
 * const input = {
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   operationId: "0193a6f2-3333-7c4d-8e5f-607182930415"
 * };
 * const command = new CancelOperationCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class CancelOperationCommand extends command<CancelOperationCommandInput, CancelOperationCommandOutput>(
  _ep0,
  _mw0,
  "CancelOperation",
  CancelOperation$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: CancelOperationInput;
      output: CancelOperationOutput;
    };
    sdk: {
      input: CancelOperationCommandInput;
      output: CancelOperationCommandOutput;
    };
  };
}
