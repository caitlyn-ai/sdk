// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { ListUnattendedRunTriggersInput, ListUnattendedRunTriggersOutput } from "../models/models_1";
import { ListUnattendedRunTriggers$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link ListUnattendedRunTriggersCommand}.
 */
export interface ListUnattendedRunTriggersCommandInput extends ListUnattendedRunTriggersInput {}
/**
 * @public
 *
 * The output of {@link ListUnattendedRunTriggersCommand}.
 */
export interface ListUnattendedRunTriggersCommandOutput extends ListUnattendedRunTriggersOutput, __MetadataBearer {}

/**
 * Lists triggers, newest first, across the agents the caller may see.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, ListUnattendedRunTriggersCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, ListUnattendedRunTriggersCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // ListUnattendedRunTriggersInput
 *   agentId: "STRING_VALUE",
 *   limit: Number("int"),
 *   cursor: "STRING_VALUE",
 * };
 * const command = new ListUnattendedRunTriggersCommand(input);
 * const response = await client.send(command);
 * // { // ListUnattendedRunTriggersOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   items: [ // UnattendedRunTriggerList // required
 * //     { // UnattendedRunTrigger
 * //       id: "STRING_VALUE", // required
 * //       agent: { // UnattendedRunAgent
 * //         id: "STRING_VALUE", // required
 * //         version: "STRING_VALUE", // required
 * //       },
 * //       title: "STRING_VALUE", // required
 * //       message: "STRING_VALUE", // required
 * //       sendEmail: true || false, // required
 * //       context: [ // ContextItemList
 * //         { // ContextItem
 * //           type: "STRING_VALUE", // required
 * //           label: "STRING_VALUE", // required
 * //           uri: "STRING_VALUE",
 * //           data: "DOCUMENT_VALUE",
 * //         },
 * //       ],
 * //       attachments: [ // UnattendedRunAttachmentList
 * //         { // RunAttachment
 * //           id: "STRING_VALUE", // required
 * //           name: "STRING_VALUE", // required
 * //           contentType: "STRING_VALUE", // required
 * //           byteSize: Number("long"),
 * //         },
 * //       ],
 * //       kind: "schedule" || "webhook", // required
 * //       schedule: { // TriggerSchedule
 * //         expression: "STRING_VALUE", // required
 * //         timeZone: "STRING_VALUE",
 * //       },
 * //       webhook: { // TriggerWebhookDetails
 * //         url: "STRING_VALUE", // required
 * //         secret: "STRING_VALUE",
 * //         maxDeliveriesPerMinute: Number("int"), // required
 * //         rotationOverlapEndsAt: new Date("TIMESTAMP"),
 * //       },
 * //       enabled: true || false, // required
 * //       pausedReason: "token_revoked" || "token_expired" || "client_revoked" || "service_role_missing" || "cannot_sign_in" || "owner_suspended" || "cannot_start_runs" || "no_agent_access" || "invalid_fields",
 * //       fields: { // TriggerFieldValues
 * //         "<keys>": { // TriggerFieldValue
 * //           value: "STRING_VALUE", // required
 * //         },
 * //       },
 * //       createdBy: { // Actor
 * //         userId: "STRING_VALUE",
 * //         apiClientId: "STRING_VALUE",
 * //         displayName: "STRING_VALUE", // required
 * //       },
 * //       owner: {
 * //         userId: "STRING_VALUE",
 * //         apiClientId: "STRING_VALUE",
 * //         displayName: "STRING_VALUE", // required
 * //       },
 * //       lastEditedBy: {
 * //         userId: "STRING_VALUE",
 * //         apiClientId: "STRING_VALUE",
 * //         displayName: "STRING_VALUE", // required
 * //       },
 * //       lastEditedAt: new Date("TIMESTAMP"),
 * //       nextFiringAt: new Date("TIMESTAMP"),
 * //       lastFiredAt: new Date("TIMESTAMP"),
 * //       createdAt: new Date("TIMESTAMP"), // required
 * //       updatedAt: new Date("TIMESTAMP"),
 * //       etag: "STRING_VALUE", // required
 * //     },
 * //   ],
 * //   nextCursor: "STRING_VALUE",
 * // };
 *
 * ```
 *
 * @param ListUnattendedRunTriggersCommandInput - {@link ListUnattendedRunTriggersCommandInput}
 * @returns {@link ListUnattendedRunTriggersCommandOutput}
 * @see {@link ListUnattendedRunTriggersCommandInput} for command's `input` shape.
 * @see {@link ListUnattendedRunTriggersCommandOutput} for command's `response` shape.
 * @see {@link CaitlynClientResolvedConfig | config} for CaitlynClient's `config` shape.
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
 * @example One agent's triggers
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL"
 * };
 * const command = new ListUnattendedRunTriggersCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   items: [
 *     {
 *       agent: {
 *         id: "GHT7YRWXPL",
 *         version: "live"
 *       },
 *       createdAt: "2026-11-18T01:00:00.000Z",
 *       enabled: true,
 *       etag: `"trigger-506172839405"`,
 *       id: "0193a6f0-1a2b-7c3d-8e4f-506172839405",
 *       kind: "schedule",
 *       message: "Review the supplier contracts that arrived overnight.",
 *       nextFiringAt: "2026-11-18T18:00:00.000Z",
 *       schedule: {
 *         expression: "cron(0 7 ? * MON-FRI *)",
 *         timeZone: "Pacific/Auckland"
 *       },
 *       sendEmail: true,
 *       title: "Overnight contract review"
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
 * const command = new ListUnattendedRunTriggersCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class ListUnattendedRunTriggersCommand extends command<ListUnattendedRunTriggersCommandInput, ListUnattendedRunTriggersCommandOutput>(
  _ep0,
  _mw0,
  "ListUnattendedRunTriggers",
  ListUnattendedRunTriggers$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: ListUnattendedRunTriggersInput;
      output: ListUnattendedRunTriggersOutput;
    };
    sdk: {
      input: ListUnattendedRunTriggersCommandInput;
      output: ListUnattendedRunTriggersCommandOutput;
    };
  };
}
