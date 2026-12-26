// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { GetUnattendedRunInput, GetUnattendedRunOutput } from "../models/models_1";
import { GetUnattendedRun$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link GetUnattendedRunCommand}.
 */
export interface GetUnattendedRunCommandInput extends GetUnattendedRunInput {}
/**
 * @public
 *
 * The output of {@link GetUnattendedRunCommand}.
 */
export interface GetUnattendedRunCommandOutput extends GetUnattendedRunOutput, __MetadataBearer {}

/**
 * Gets an unattended run: where it is, why it failed, its answer, and what it cost.
 *
 * A run the caller may not see is 404, as one that does not exist is.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, GetUnattendedRunCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, GetUnattendedRunCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // GetUnattendedRunInput
 *   unattendedRunId: "STRING_VALUE", // required
 * };
 * const command = new GetUnattendedRunCommand(input);
 * const response = await client.send(command);
 * // { // GetUnattendedRunOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   etag: "STRING_VALUE", // required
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
 * @param GetUnattendedRunCommandInput - {@link GetUnattendedRunCommandInput}
 * @returns {@link GetUnattendedRunCommandOutput}
 * @see {@link GetUnattendedRunCommandInput} for command's `input` shape.
 * @see {@link GetUnattendedRunCommandOutput} for command's `response` shape.
 * @see {@link CaitlynClientResolvedConfig | config} for CaitlynClient's `config` shape.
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
 * @example A run that stopped on a phase that needs a person
 * ```javascript
 * //
 * const input = {
 *   unattendedRunId: "0193a6f2-9b1c-7d2e-8f30-415263748596"
 * };
 * const command = new GetUnattendedRunCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"run-415263748596f"`,
 *   unattendedRun: {
 *     agent: {
 *       id: "GHT7YRWXPL",
 *       version: "live"
 *     },
 *     agentVersion: "november-release",
 *     endedAt: "2026-11-18T01:04:40.000Z",
 *     etag: `"run-415263748596f"`,
 *     failure: {
 *       code: "needs_person",
 *       detail: "The workflow reached the phase sign_off, which needs a person.",
 *       phase: "sign_off"
 *     },
 *     id: "0193a6f2-9b1c-7d2e-8f30-415263748596",
 *     prompt: "Review the attached supplier contract against our procurement policy.",
 *     runAs: {
 *       roleId: "contract-reviewer"
 *     },
 *     sendEmail: true,
 *     startedAt: "2026-11-18T01:02:03.000Z",
 *     startedBy: {
 *       id: "0193a6f2-0aa0-7bb0-8cc0-0dd0ee0ff001",
 *       type: "api_client"
 *     },
 *     status: "failed",
 *     title: "Supplier contract review"
 *   }
 * }
 * *\/
 * ```
 *
 * @example A review another agent started from a conversation, part way through
 * ```javascript
 * //
 * const input = {
 *   unattendedRunId: "6f1c2d3e-4b5a-4c6d-8e7f-90a1b2c3d4e5"
 * };
 * const command = new GetUnattendedRunCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"run-90a1b2c3d4e5"`,
 *   unattendedRun: {
 *     agent: {
 *       id: "policy.privacy-act-ipps",
 *       version: "live"
 *     },
 *     authorisedBy: {
 *       displayName: "Aroha Ngata",
 *       userId: "a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d"
 *     },
 *     etag: `"run-90a1b2c3d4e5"`,
 *     heartbeatAt: "2026-11-30T02:12:30.000Z",
 *     host: {
 *       conversationId: "c0ffee00-1111-4222-8333-444455556666",
 *       messageId: "Xn3kP9qL2vT8"
 *     },
 *     id: "6f1c2d3e-4b5a-4c6d-8e7f-90a1b2c3d4e5",
 *     notice: "You can close this page; we'll email you when it's ready.",
 *     progress: {
 *       completed: 46,
 *       label: "Data retention",
 *       total: 86,
 *       unit: "policy_sections"
 *     },
 *     prompt: "Review what the person has given in this conversation against every rule of this review, then submit the compliance report.",
 *     sendEmail: true,
 *     startedAt: "2026-11-30T02:10:00.000Z",
 *     startedBy: {
 *       displayName: "Privacy by Design Advisor",
 *       id: "3561539A",
 *       type: "agent"
 *     },
 *     status: "running",
 *     title: "Privacy Act IPPs review"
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
 * const command = new GetUnattendedRunCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class GetUnattendedRunCommand extends command<GetUnattendedRunCommandInput, GetUnattendedRunCommandOutput>(
  _ep0,
  _mw0,
  "GetUnattendedRun",
  GetUnattendedRun$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: GetUnattendedRunInput;
      output: GetUnattendedRunOutput;
    };
    sdk: {
      input: GetUnattendedRunCommandInput;
      output: GetUnattendedRunCommandOutput;
    };
  };
}
