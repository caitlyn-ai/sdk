// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { ListUnattendedRunsInput, ListUnattendedRunsOutput } from "../models/models_1";
import { ListUnattendedRuns$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link ListUnattendedRunsCommand}.
 */
export interface ListUnattendedRunsCommandInput extends ListUnattendedRunsInput {}
/**
 * @public
 *
 * The output of {@link ListUnattendedRunsCommand}.
 */
export interface ListUnattendedRunsCommandOutput extends ListUnattendedRunsOutput, __MetadataBearer {}

/**
 * Lists unattended runs, newest first, across the agents the caller may see.
 *
 * Narrow it with `agentId` and `agentVersion`, `status`, who started it (`startedByTrigger` or
 * `triggerId`) and a window on `startedAt`.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, ListUnattendedRunsCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, ListUnattendedRunsCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // ListUnattendedRunsInput
 *   agentId: "STRING_VALUE",
 *   status: "pending" || "running" || "succeeded" || "failed" || "cancelled" || "interrupted" || "untracked",
 *   triggerId: "STRING_VALUE",
 *   agentVersion: "STRING_VALUE",
 *   startedByTrigger: true || false,
 *   hostConversationId: "STRING_VALUE",
 *   replayedFrom: "STRING_VALUE",
 *   earliestStartedAt: new Date("TIMESTAMP"),
 *   latestStartedAt: new Date("TIMESTAMP"),
 *   limit: Number("int"),
 *   cursor: "STRING_VALUE",
 * };
 * const command = new ListUnattendedRunsCommand(input);
 * const response = await client.send(command);
 * // { // ListUnattendedRunsOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   items: [ // UnattendedRunList // required
 * //     { // UnattendedRun
 * //       id: "STRING_VALUE", // required
 * //       agent: { // UnattendedRunAgent
 * //         id: "STRING_VALUE", // required
 * //         version: "STRING_VALUE", // required
 * //       },
 * //       agentVersion: "STRING_VALUE",
 * //       runAs: { // RunAs
 * //         roleId: "STRING_VALUE", // required
 * //       },
 * //       startedBy: { // UnattendedRunStarter
 * //         type: "person" || "personal_access_token" || "api_client" || "trigger" || "agent", // required
 * //         id: "STRING_VALUE",
 * //         displayName: "STRING_VALUE",
 * //       },
 * //       authorisedBy: { // Actor
 * //         userId: "STRING_VALUE",
 * //         apiClientId: "STRING_VALUE",
 * //         displayName: "STRING_VALUE", // required
 * //       },
 * //       host: { // UnattendedRunHost
 * //         conversationId: "STRING_VALUE", // required
 * //         messageId: "STRING_VALUE",
 * //       },
 * //       progress: { // UnattendedRunProgress
 * //         completed: Number("long"), // required
 * //         total: Number("long"), // required
 * //         unit: "documents" || "passages" || "stages" || "phases" || "policy_sections", // required
 * //         label: "STRING_VALUE",
 * //       },
 * //       notice: "STRING_VALUE",
 * //       sendEmail: true || false, // required
 * //       prompt: "STRING_VALUE", // required
 * //       title: "STRING_VALUE",
 * //       status: "pending" || "running" || "succeeded" || "failed" || "cancelled" || "interrupted" || "untracked", // required
 * //       failure: { // UnattendedRunFailure
 * //         code: "agent_aborted" || "needs_person" || "step_limit_reached" || "content_blocked" || "output_too_long" || "internal", // required
 * //         detail: "STRING_VALUE",
 * //         phase: "STRING_VALUE",
 * //       },
 * //       result: { // Message
 * //         id: "STRING_VALUE", // required
 * //         role: "user" || "assistant", // required
 * //         text: "STRING_VALUE", // required
 * //         agentVersion: "STRING_VALUE",
 * //         citations: [ // CitationList
 * //           { // Citation
 * //             number: Number("int"), // required
 * //             documentId: "STRING_VALUE",
 * //             knowledgeBaseId: "STRING_VALUE",
 * //             documentName: "STRING_VALUE",
 * //             pageNumber: Number("int"),
 * //             message: { // CitedMessage
 * //               conversationId: "STRING_VALUE", // required
 * //               messageId: "STRING_VALUE", // required
 * //             },
 * //             anchor: "STRING_VALUE",
 * //             quote: { // CitationQuote
 * //               exact: "STRING_VALUE", // required
 * //               prefix: "STRING_VALUE",
 * //               suffix: "STRING_VALUE",
 * //             },
 * //             sourceUrl: "STRING_VALUE",
 * //           },
 * //         ],
 * //         attachments: [ // MessageAttachmentList
 * //           { // MessageAttachment
 * //             name: "STRING_VALUE", // required
 * //             contentType: "STRING_VALUE", // required
 * //             byteSize: Number("long"), // required
 * //           },
 * //         ],
 * //         toolCalls: [ // MessageToolCallList
 * //           { // MessageToolCall
 * //             toolCallId: "STRING_VALUE", // required
 * //             toolName: "STRING_VALUE", // required
 * //             arguments: "DOCUMENT_VALUE",
 * //             argumentsOmitted: "too_large",
 * //             status: "succeeded" || "failed" || "interrupted", // required
 * //             result: "DOCUMENT_VALUE",
 * //             resultBytes: Number("long"),
 * //             resultOmitted: "too_large" || "owner_only" || "document_access",
 * //             resultWithheldCount: Number("int"),
 * //           },
 * //         ],
 * //         inputRequests: [ // InputRequestList
 * //           { // InputRequest
 * //             id: "STRING_VALUE", // required
 * //             widget: "DOCUMENT_VALUE", // required
 * //             status: "open" || "answered" || "expired", // required
 * //             answer: "DOCUMENT_VALUE",
 * //           },
 * //         ],
 * //         createdAt: new Date("TIMESTAMP"), // required
 * //       },
 * //       usage: { // UnattendedRunUsage
 * //         inputTokens: Number("long"), // required
 * //         outputTokens: Number("long"), // required
 * //         cacheReadTokens: Number("long"),
 * //         cacheWriteTokens: Number("long"),
 * //         model: "STRING_VALUE",
 * //       },
 * //       cost: { // Cost
 * //         low: Number("double"), // required
 * //         high: Number("double"), // required
 * //         unit: "usd" || "percent_of_plan", // required
 * //       },
 * //       work: { // AgentWork
 * //         latency: { // AgentWorkLatency
 * //           firstAnswerMs: Number("long"),
 * //           totalMs: Number("long"),
 * //         },
 * //         activity: { // AgentWorkActivity
 * //           stepCount: Number("long"),
 * //           toolCallCount: Number("long"),
 * //           failedToolCallCount: Number("long"),
 * //           continuationCount: Number("long"),
 * //           phaseChangeCount: Number("long"),
 * //           automaticPhaseChangeCount: Number("long"),
 * //           evidenceGateRefusalCount: Number("long"),
 * //           evidenceGateGiveUpCount: Number("long"),
 * //           provenanceRefusalCount: Number("long"),
 * //           completionRefusalCount: Number("long"),
 * //           attributionRetryCount: Number("long"),
 * //           attributionBlockCount: Number("long"),
 * //           outOfPhaseToolCallCount: Number("long"),
 * //           stallCount: Number("long"),
 * //           permissionRefusalCount: Number("long"),
 * //           connectorCallCount: Number("long"),
 * //           toolCallsByName: { // ToolCallCounts
 * //             "<keys>": Number("long"),
 * //           },
 * //         },
 * //         governance: { // AgentWorkGovernance
 * //           deniedDocumentCount: Number("long"),
 * //           deniedKnowledgeBaseCount: Number("long"),
 * //           citationCount: Number("long"),
 * //           attachmentCount: Number("long"),
 * //           auditAllowedCount: Number("long"),
 * //           auditAllowedUncheckedCount: Number("long"),
 * //           auditRefusalCount: Number("long"),
 * //           auditBlockCount: Number("long"),
 * //         },
 * //       },
 * //       replayedFrom: "STRING_VALUE",
 * //       fields: { // StartFieldValues
 * //         "<keys>": "STRING_VALUE",
 * //       },
 * //       startedAt: new Date("TIMESTAMP"), // required
 * //       heartbeatAt: new Date("TIMESTAMP"),
 * //       endedAt: new Date("TIMESTAMP"),
 * //       etag: "STRING_VALUE", // required
 * //     },
 * //   ],
 * //   nextCursor: "STRING_VALUE",
 * // };
 *
 * ```
 *
 * @param ListUnattendedRunsCommandInput - {@link ListUnattendedRunsCommandInput}
 * @returns {@link ListUnattendedRunsCommandOutput}
 * @see {@link ListUnattendedRunsCommandInput} for command's `input` shape.
 * @see {@link ListUnattendedRunsCommandOutput} for command's `response` shape.
 * @see {@link CaitlynClientResolvedConfig | config} for CaitlynClient's `config` shape.
 *
 * @throws {@link NotFoundError} (client fault)
 *  The record does not exist, or the caller may not see it. The two are deliberately the same, so
 * identifiers cannot be probed. An agent that has no live version, because none has been published
 * or chosen yet, answers `NO_LIVE_VERSION` wherever `live` is asked for: name a version instead, or
 * publish one to make it live.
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
 * @throws {@link CaitlynServiceException}
 * <p>Base exception class for all service exceptions from Caitlyn service.</p>
 *
 *
 * @example Runs of one agent that failed today
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   earliestStartedAt: "2026-11-18T00:00:00.000Z",
 *   status: "failed"
 * };
 * const command = new ListUnattendedRunsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   items: [
 *     {
 *       agent: {
 *         id: "GHT7YRWXPL",
 *         version: "live"
 *       },
 *       endedAt: "2026-11-18T01:09:12.000Z",
 *       etag: `"run-415263748596f"`,
 *       failure: {
 *         code: "step_limit_reached",
 *         detail: "The phase review_clauses used its 20 steps before it finished.",
 *         phase: "review_clauses"
 *       },
 *       id: "0193a6f2-9b1c-7d2e-8f30-415263748596",
 *       prompt: "Review the supplier contracts that arrived overnight.",
 *       sendEmail: true,
 *       startedAt: "2026-11-18T01:02:03.000Z",
 *       startedBy: {
 *         id: "0193a6f0-1a2b-7c3d-8e4f-506172839405",
 *         type: "trigger"
 *       },
 *       status: "failed"
 *     }
 *   ]
 * }
 * *\/
 * ```
 *
 * @example Runs of the live version that people and API clients started
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   agentVersion: "live",
 *   startedByTrigger: false
 * };
 * const command = new ListUnattendedRunsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   items: [
 *     {
 *       agent: {
 *         id: "GHT7YRWXPL",
 *         version: "live"
 *       },
 *       agentVersion: "contracts-v4",
 *       endedAt: "2026-11-18T03:24:41.000Z",
 *       etag: `"run-b2c3d4e5f607"`,
 *       id: "0193a6f2-4d5e-7f60-8a71-b2c3d4e5f607",
 *       prompt: "Review the attached supplier contract.",
 *       sendEmail: true,
 *       startedAt: "2026-11-18T03:10:00.000Z",
 *       startedBy: {
 *         id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
 *         type: "person"
 *       },
 *       status: "succeeded"
 *     }
 *   ]
 * }
 * *\/
 * ```
 *
 * @example The runs a conversation's agent started
 * ```javascript
 * //
 * const input = {
 *   hostConversationId: "c0ffee00-1111-4222-8333-444455556666"
 * };
 * const command = new ListUnattendedRunsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   items: [
 *     {
 *       agent: {
 *         id: "policy.privacy-act-ipps",
 *         version: "live"
 *       },
 *       endedAt: "2026-11-30T02:21:14.000Z",
 *       etag: `"run-90a1b2c3d4e5"`,
 *       host: {
 *         conversationId: "c0ffee00-1111-4222-8333-444455556666",
 *         messageId: "Xn3kP9qL2vT8"
 *       },
 *       id: "6f1c2d3e-4b5a-4c6d-8e7f-90a1b2c3d4e5",
 *       prompt: "Review what the person has given in this conversation against every rule of this review, then submit the compliance report.",
 *       sendEmail: true,
 *       startedAt: "2026-11-30T02:10:00.000Z",
 *       startedBy: {
 *         displayName: "Privacy by Design Advisor",
 *         id: "3561539A",
 *         type: "agent"
 *       },
 *       status: "succeeded"
 *     }
 *   ]
 * }
 * *\/
 * ```
 *
 * @example The run that replaced an interrupted one
 * ```javascript
 * //
 * const input = {
 *   limit: 1,
 *   replayedFrom: "6f1c2d3e-4b5a-4c6d-8e7f-90a1b2c3d4e5"
 * };
 * const command = new ListUnattendedRunsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   items: [
 *     {
 *       agent: {
 *         id: "policy.privacy-act-ipps",
 *         version: "live"
 *       },
 *       etag: `"run-a1b2c3d4e5f6"`,
 *       heartbeatAt: "2026-11-30T03:00:20.000Z",
 *       host: {
 *         conversationId: "c0ffee00-1111-4222-8333-444455556666"
 *       },
 *       id: "7a2d3e4f-5c6b-4d7e-8f90-a1b2c3d4e5f6",
 *       prompt: "Review what the person has given in this conversation against every rule of this review, then submit the compliance report.",
 *       replayedFrom: "6f1c2d3e-4b5a-4c6d-8e7f-90a1b2c3d4e5",
 *       sendEmail: true,
 *       startedAt: "2026-11-30T03:00:00.000Z",
 *       startedBy: {
 *         displayName: "Aroha Ngata",
 *         id: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
 *         type: "person"
 *       },
 *       status: "running"
 *     }
 *   ]
 * }
 * *\/
 * ```
 *
 * @example A cursor from another list
 * ```javascript
 * //
 * const input = {
 *   cursor: "not-a-cursor"
 * };
 * const command = new ListUnattendedRunsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class ListUnattendedRunsCommand extends command<ListUnattendedRunsCommandInput, ListUnattendedRunsCommandOutput>(
  _ep0,
  _mw0,
  "ListUnattendedRuns",
  ListUnattendedRuns$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: ListUnattendedRunsInput;
      output: ListUnattendedRunsOutput;
    };
    sdk: {
      input: ListUnattendedRunsCommandInput;
      output: ListUnattendedRunsCommandOutput;
    };
  };
}
