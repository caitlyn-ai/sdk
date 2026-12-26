// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { ListUnattendedRunMessagesInput, ListUnattendedRunMessagesOutput } from "../models/models_1";
import { ListUnattendedRunMessages$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link ListUnattendedRunMessagesCommand}.
 */
export interface ListUnattendedRunMessagesCommandInput extends ListUnattendedRunMessagesInput {}
/**
 * @public
 *
 * The output of {@link ListUnattendedRunMessagesCommand}.
 */
export interface ListUnattendedRunMessagesCommandOutput extends ListUnattendedRunMessagesOutput, __MetadataBearer {}

/**
 * Lists an unattended run's messages, oldest first: the message it started from and the agent's
 * answers.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, ListUnattendedRunMessagesCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, ListUnattendedRunMessagesCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // ListUnattendedRunMessagesInput
 *   unattendedRunId: "STRING_VALUE", // required
 *   limit: Number("int"),
 *   cursor: "STRING_VALUE",
 * };
 * const command = new ListUnattendedRunMessagesCommand(input);
 * const response = await client.send(command);
 * // { // ListUnattendedRunMessagesOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   items: [ // MessageList // required
 * //     { // Message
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
 * //   ],
 * //   nextCursor: "STRING_VALUE",
 * // };
 *
 * ```
 *
 * @param ListUnattendedRunMessagesCommandInput - {@link ListUnattendedRunMessagesCommandInput}
 * @returns {@link ListUnattendedRunMessagesCommandOutput}
 * @see {@link ListUnattendedRunMessagesCommandInput} for command's `input` shape.
 * @see {@link ListUnattendedRunMessagesCommandOutput} for command's `response` shape.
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
 * @example A run's request and its answer
 * ```javascript
 * //
 * const input = {
 *   unattendedRunId: "0193a6f2-9b1c-7d2e-8f30-415263748596"
 * };
 * const command = new ListUnattendedRunMessagesCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   items: [
 *     {
 *       createdAt: "2026-11-18T01:02:03.000Z",
 *       id: "0193a6f2-9b20-7b2c-9d3e-4f5061728394",
 *       role: "user",
 *       text: "Review the attached supplier contract against our procurement policy."
 *     },
 *     {
 *       agentVersion: "november-release",
 *       createdAt: "2026-11-18T01:04:40.000Z",
 *       id: "0193a6f2-9b21-7b2c-9d3e-4f5061728395",
 *       role: "assistant",
 *       text: "The contract meets the policy, with two exceptions."
 *     }
 *   ]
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
 * const command = new ListUnattendedRunMessagesCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class ListUnattendedRunMessagesCommand extends command<ListUnattendedRunMessagesCommandInput, ListUnattendedRunMessagesCommandOutput>(
  _ep0,
  _mw0,
  "ListUnattendedRunMessages",
  ListUnattendedRunMessages$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: ListUnattendedRunMessagesInput;
      output: ListUnattendedRunMessagesOutput;
    };
    sdk: {
      input: ListUnattendedRunMessagesCommandInput;
      output: ListUnattendedRunMessagesCommandOutput;
    };
  };
}
