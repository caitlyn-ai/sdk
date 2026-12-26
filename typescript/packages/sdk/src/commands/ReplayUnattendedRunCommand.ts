// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { ReplayUnattendedRunInput, ReplayUnattendedRunOutput } from "../models/models_1";
import { ReplayUnattendedRun$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link ReplayUnattendedRunCommand}.
 */
export interface ReplayUnattendedRunCommandInput extends ReplayUnattendedRunInput {}
/**
 * @public
 *
 * The output of {@link ReplayUnattendedRunCommand}.
 */
export interface ReplayUnattendedRunCommandOutput extends ReplayUnattendedRunOutput, __MetadataBearer {}

/**
 * Starts a new run with the same message and documents as an earlier one.
 *
 * The new run uses the version the earlier run used, unless `version` names another: `live`, `draft`,
 * or a version's ID or name. It acts as that version's `runAs`, as any run does. The earlier run is left as
 * it was, and the new run's `replayedFrom` names it.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, ReplayUnattendedRunCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, ReplayUnattendedRunCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // ReplayUnattendedRunInput
 *   unattendedRunId: "STRING_VALUE", // required
 *   idempotencyKey: "STRING_VALUE",
 *   version: "STRING_VALUE",
 *   sendEmail: true || false,
 * };
 * const command = new ReplayUnattendedRunCommand(input);
 * const response = await client.send(command);
 * // { // ReplayUnattendedRunOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   location: "STRING_VALUE",
 * //   unattendedRun: { // UnattendedRun
 * //     id: "STRING_VALUE", // required
 * //     agent: { // UnattendedRunAgent
 * //       id: "STRING_VALUE", // required
 * //       version: "STRING_VALUE", // required
 * //     },
 * //     agentVersion: "STRING_VALUE",
 * //     runAs: { // RunAs
 * //       roleId: "STRING_VALUE", // required
 * //     },
 * //     startedBy: { // UnattendedRunStarter
 * //       type: "person" || "personal_access_token" || "api_client" || "trigger" || "agent", // required
 * //       id: "STRING_VALUE",
 * //       displayName: "STRING_VALUE",
 * //     },
 * //     authorisedBy: { // Actor
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     host: { // UnattendedRunHost
 * //       conversationId: "STRING_VALUE", // required
 * //       messageId: "STRING_VALUE",
 * //     },
 * //     progress: { // UnattendedRunProgress
 * //       completed: Number("long"), // required
 * //       total: Number("long"), // required
 * //       unit: "documents" || "passages" || "stages" || "phases" || "policy_sections", // required
 * //       label: "STRING_VALUE",
 * //     },
 * //     notice: "STRING_VALUE",
 * //     sendEmail: true || false, // required
 * //     prompt: "STRING_VALUE", // required
 * //     title: "STRING_VALUE",
 * //     status: "pending" || "running" || "succeeded" || "failed" || "cancelled" || "interrupted" || "untracked", // required
 * //     failure: { // UnattendedRunFailure
 * //       code: "agent_aborted" || "needs_person" || "step_limit_reached" || "content_blocked" || "output_too_long" || "internal", // required
 * //       detail: "STRING_VALUE",
 * //       phase: "STRING_VALUE",
 * //     },
 * //     result: { // Message
 * //       id: "STRING_VALUE", // required
 * //       role: "user" || "assistant", // required
 * //       text: "STRING_VALUE", // required
 * //       agentVersion: "STRING_VALUE",
 * //       citations: [ // CitationList
 * //         { // Citation
 * //           number: Number("int"), // required
 * //           documentId: "STRING_VALUE",
 * //           knowledgeBaseId: "STRING_VALUE",
 * //           documentName: "STRING_VALUE",
 * //           pageNumber: Number("int"),
 * //           message: { // CitedMessage
 * //             conversationId: "STRING_VALUE", // required
 * //             messageId: "STRING_VALUE", // required
 * //           },
 * //           anchor: "STRING_VALUE",
 * //           quote: { // CitationQuote
 * //             exact: "STRING_VALUE", // required
 * //             prefix: "STRING_VALUE",
 * //             suffix: "STRING_VALUE",
 * //           },
 * //           sourceUrl: "STRING_VALUE",
 * //         },
 * //       ],
 * //       attachments: [ // MessageAttachmentList
 * //         { // MessageAttachment
 * //           name: "STRING_VALUE", // required
 * //           contentType: "STRING_VALUE", // required
 * //           byteSize: Number("long"), // required
 * //         },
 * //       ],
 * //       toolCalls: [ // MessageToolCallList
 * //         { // MessageToolCall
 * //           toolCallId: "STRING_VALUE", // required
 * //           toolName: "STRING_VALUE", // required
 * //           arguments: "DOCUMENT_VALUE",
 * //           argumentsOmitted: "too_large",
 * //           status: "succeeded" || "failed" || "interrupted", // required
 * //           result: "DOCUMENT_VALUE",
 * //           resultBytes: Number("long"),
 * //           resultOmitted: "too_large" || "owner_only" || "document_access",
 * //           resultWithheldCount: Number("int"),
 * //         },
 * //       ],
 * //       inputRequests: [ // InputRequestList
 * //         { // InputRequest
 * //           id: "STRING_VALUE", // required
 * //           widget: "DOCUMENT_VALUE", // required
 * //           status: "open" || "answered" || "expired", // required
 * //           answer: "DOCUMENT_VALUE",
 * //         },
 * //       ],
 * //       createdAt: new Date("TIMESTAMP"), // required
 * //     },
 * //     usage: { // UnattendedRunUsage
 * //       inputTokens: Number("long"), // required
 * //       outputTokens: Number("long"), // required
 * //       cacheReadTokens: Number("long"),
 * //       cacheWriteTokens: Number("long"),
 * //       model: "STRING_VALUE",
 * //     },
 * //     cost: { // Cost
 * //       low: Number("double"), // required
 * //       high: Number("double"), // required
 * //       unit: "usd" || "percent_of_plan", // required
 * //     },
 * //     work: { // AgentWork
 * //       latency: { // AgentWorkLatency
 * //         firstAnswerMs: Number("long"),
 * //         totalMs: Number("long"),
 * //       },
 * //       activity: { // AgentWorkActivity
 * //         stepCount: Number("long"),
 * //         toolCallCount: Number("long"),
 * //         failedToolCallCount: Number("long"),
 * //         continuationCount: Number("long"),
 * //         phaseChangeCount: Number("long"),
 * //         automaticPhaseChangeCount: Number("long"),
 * //         evidenceGateRefusalCount: Number("long"),
 * //         evidenceGateGiveUpCount: Number("long"),
 * //         provenanceRefusalCount: Number("long"),
 * //         completionRefusalCount: Number("long"),
 * //         attributionRetryCount: Number("long"),
 * //         attributionBlockCount: Number("long"),
 * //         outOfPhaseToolCallCount: Number("long"),
 * //         stallCount: Number("long"),
 * //         permissionRefusalCount: Number("long"),
 * //         connectorCallCount: Number("long"),
 * //         toolCallsByName: { // ToolCallCounts
 * //           "<keys>": Number("long"),
 * //         },
 * //       },
 * //       governance: { // AgentWorkGovernance
 * //         deniedDocumentCount: Number("long"),
 * //         deniedKnowledgeBaseCount: Number("long"),
 * //         citationCount: Number("long"),
 * //         attachmentCount: Number("long"),
 * //         auditAllowedCount: Number("long"),
 * //         auditAllowedUncheckedCount: Number("long"),
 * //         auditRefusalCount: Number("long"),
 * //         auditBlockCount: Number("long"),
 * //       },
 * //     },
 * //     replayedFrom: "STRING_VALUE",
 * //     fields: { // StartFieldValues
 * //       "<keys>": "STRING_VALUE",
 * //     },
 * //     startedAt: new Date("TIMESTAMP"), // required
 * //     heartbeatAt: new Date("TIMESTAMP"),
 * //     endedAt: new Date("TIMESTAMP"),
 * //     etag: "STRING_VALUE", // required
 * //   },
 * // };
 *
 * ```
 *
 * @param ReplayUnattendedRunCommandInput - {@link ReplayUnattendedRunCommandInput}
 * @returns {@link ReplayUnattendedRunCommandOutput}
 * @see {@link ReplayUnattendedRunCommandInput} for command's `input` shape.
 * @see {@link ReplayUnattendedRunCommandOutput} for command's `response` shape.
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
 * @throws {@link UnprocessableContentError} (client fault)
 *  The idempotency key was already used with a different request body; supplied metadata does not
 * fit the knowledge base's field definitions or limits (`METADATA_FIELD_UNDEFINED`,
 * `METADATA_VALUE_INVALID`, `METADATA_FIELD_PASSAGE_SCOPED`, `METADATA_LIMIT_EXCEEDED`), with one
 * entry per field in `errors`; an ingestion batch item gives both or neither of its content's
 * description and a `fetchUrl` (`BATCH_ITEM_CONTENT_AMBIGUOUS`); or the document guardrail refused
 * a file (`CONTENT_REJECTED`); an agent version's workflow has no phase that runs unattended, so
 * an unattended run of it has nothing it can do (`NO_UNATTENDED_PHASE`); a webhook delivery's
 * body, or a trigger being resumed, does not give a start field a value it accepts
 * (`FIELD_VALUE_INVALID`); or a grant of a knowledge base to a role that guests or anonymous
 * visitors use is not safe for them (`RBAC_NOT_GUEST_SAFE`), refused for what the grant is, not
 * for what the caller lacks; or an agent version would need more stored records than one database
 * transaction can write (`VERSION_TOO_LARGE`).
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
 * @example Run again after fixing the agent, on its draft
 * ```javascript
 * //
 * const input = {
 *   unattendedRunId: "0193a6f2-9b1c-7d2e-8f30-415263748596",
 *   version: "draft"
 * };
 * const command = new ReplayUnattendedRunCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   location: "/api/v3/unattended-runs/0193a6f3-0c1d-7e2f-8a3b-4c5d6e7f8091",
 *   unattendedRun: {
 *     agent: {
 *       id: "GHT7YRWXPL",
 *       version: "draft"
 *     },
 *     etag: `"run-4c5d6e7f8091"`,
 *     heartbeatAt: "2026-11-18T02:10:01.000Z",
 *     id: "0193a6f3-0c1d-7e2f-8a3b-4c5d6e7f8091",
 *     prompt: "Review the attached supplier contract against our procurement policy.",
 *     replayedFrom: "0193a6f2-9b1c-7d2e-8f30-415263748596",
 *     sendEmail: true,
 *     startedAt: "2026-11-18T02:10:00.000Z",
 *     startedBy: {
 *       id: "a1b2c3d4-0000-4000-8000-000000000001",
 *       type: "person"
 *     },
 *     status: "running",
 *     title: "Supplier contract review"
 *   }
 * }
 * *\/
 * ```
 *
 * @example A run that does not exist, or that the caller may not see
 * ```javascript
 * //
 * const input = {
 *   unattendedRunId: "0193a6f2-0000-7000-8000-000000000000"
 * };
 * const command = new ReplayUnattendedRunCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class ReplayUnattendedRunCommand extends command<ReplayUnattendedRunCommandInput, ReplayUnattendedRunCommandOutput>(
  _ep0,
  _mw0,
  "ReplayUnattendedRun",
  ReplayUnattendedRun$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: ReplayUnattendedRunInput;
      output: ReplayUnattendedRunOutput;
    };
    sdk: {
      input: ReplayUnattendedRunCommandInput;
      output: ReplayUnattendedRunCommandOutput;
    };
  };
}
