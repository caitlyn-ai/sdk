// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { RotateUnattendedRunTriggerInput, RotateUnattendedRunTriggerOutput } from "../models/models_1";
import { RotateUnattendedRunTrigger$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link RotateUnattendedRunTriggerCommand}.
 */
export interface RotateUnattendedRunTriggerCommandInput extends RotateUnattendedRunTriggerInput {}
/**
 * @public
 *
 * The output of {@link RotateUnattendedRunTriggerCommand}.
 */
export interface RotateUnattendedRunTriggerCommandOutput extends RotateUnattendedRunTriggerOutput, __MetadataBearer {}

/**
 * Rotates what a trigger is reached with: a webhook trigger's signing secret now (an email trigger's
 * address, when there are email triggers).
 *
 * A webhook trigger gets a new signing secret, in the response, this once. The previous secret is
 * still accepted for 24 hours, so the sender can change over without missing a delivery. A schedule
 * trigger, which is reached with nothing, is refused with 400, as a schedule given to a webhook
 * trigger's update is.
 *
 * Rotating is a change, with the same check UpdateUnattendedRunTrigger makes. It does not change the
 * trigger's owner.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, RotateUnattendedRunTriggerCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, RotateUnattendedRunTriggerCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // RotateUnattendedRunTriggerInput
 *   unattendedRunTriggerId: "STRING_VALUE", // required
 * };
 * const command = new RotateUnattendedRunTriggerCommand(input);
 * const response = await client.send(command);
 * // { // RotateUnattendedRunTriggerOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   etag: "STRING_VALUE", // required
 * //   unattendedRunTrigger: { // UnattendedRunTrigger
 * //     id: "STRING_VALUE", // required
 * //     agent: { // UnattendedRunAgent
 * //       id: "STRING_VALUE", // required
 * //       version: "STRING_VALUE", // required
 * //     },
 * //     title: "STRING_VALUE", // required
 * //     message: "STRING_VALUE", // required
 * //     sendEmail: true || false, // required
 * //     context: [ // ContextItemList
 * //       { // ContextItem
 * //         type: "STRING_VALUE", // required
 * //         label: "STRING_VALUE", // required
 * //         uri: "STRING_VALUE",
 * //         data: "DOCUMENT_VALUE",
 * //       },
 * //     ],
 * //     attachments: [ // UnattendedRunAttachmentList
 * //       { // RunAttachment
 * //         id: "STRING_VALUE", // required
 * //         name: "STRING_VALUE", // required
 * //         contentType: "STRING_VALUE", // required
 * //         byteSize: Number("long"),
 * //       },
 * //     ],
 * //     kind: "schedule" || "webhook", // required
 * //     schedule: { // TriggerSchedule
 * //       expression: "STRING_VALUE", // required
 * //       timeZone: "STRING_VALUE",
 * //     },
 * //     webhook: { // TriggerWebhookDetails
 * //       url: "STRING_VALUE", // required
 * //       secret: "STRING_VALUE",
 * //       maxDeliveriesPerMinute: Number("int"), // required
 * //       rotationOverlapEndsAt: new Date("TIMESTAMP"),
 * //     },
 * //     enabled: true || false, // required
 * //     pausedReason: "token_revoked" || "token_expired" || "client_revoked" || "service_role_missing" || "cannot_sign_in" || "owner_suspended" || "cannot_start_runs" || "no_agent_access" || "invalid_fields",
 * //     fields: { // TriggerFieldValues
 * //       "<keys>": { // TriggerFieldValue
 * //         value: "STRING_VALUE", // required
 * //       },
 * //     },
 * //     createdBy: { // Actor
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     owner: {
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     lastEditedBy: {
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     lastEditedAt: new Date("TIMESTAMP"),
 * //     nextFiringAt: new Date("TIMESTAMP"),
 * //     lastFiredAt: new Date("TIMESTAMP"),
 * //     createdAt: new Date("TIMESTAMP"), // required
 * //     updatedAt: new Date("TIMESTAMP"),
 * //     etag: "STRING_VALUE", // required
 * //   },
 * // };
 *
 * ```
 *
 * @param RotateUnattendedRunTriggerCommandInput - {@link RotateUnattendedRunTriggerCommandInput}
 * @returns {@link RotateUnattendedRunTriggerCommandOutput}
 * @see {@link RotateUnattendedRunTriggerCommandInput} for command's `input` shape.
 * @see {@link RotateUnattendedRunTriggerCommandOutput} for command's `response` shape.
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
 * @example Rotate a webhook trigger's secret
 * ```javascript
 * //
 * const input = {
 *   unattendedRunTriggerId: "0193a6f0-2b3c-7d4e-8f50-617283940516"
 * };
 * const command = new RotateUnattendedRunTriggerCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"trigger-617283940516r"`,
 *   unattendedRunTrigger: {
 *     agent: {
 *       id: "GHT7YRWXPL",
 *       version: "live"
 *     },
 *     createdAt: "2026-11-18T01:00:00.000Z",
 *     enabled: true,
 *     etag: `"trigger-617283940516r"`,
 *     id: "0193a6f0-2b3c-7d4e-8f50-617283940516",
 *     kind: "webhook",
 *     message: "Review the contract in the delivery against our procurement policy.",
 *     sendEmail: true,
 *     title: "Review each contract the document store receives",
 *     updatedAt: "2026-11-18T03:00:00.000Z",
 *     webhook: {
 *       maxDeliveriesPerMinute: 10,
 *       rotationOverlapEndsAt: "2026-11-19T03:00:00.000Z",
 *       secret: "whsec_MfKQ9r8GKYqrTwjUPD8ILPZIo2LaLaSw",
 *       url: "https://acme.getcaitlyn.ai/api/v3/unattended-run-triggers/0193a6f0-2b3c-7d4e-8f50-617283940516/deliveries"
 *     }
 *   }
 * }
 * *\/
 * ```
 *
 * @example A schedule trigger, which has no secret
 * ```javascript
 * //
 * const input = {
 *   unattendedRunTriggerId: "0193a6f0-1a2b-7c3d-8e4f-506172839405"
 * };
 * const command = new RotateUnattendedRunTriggerCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class RotateUnattendedRunTriggerCommand extends command<RotateUnattendedRunTriggerCommandInput, RotateUnattendedRunTriggerCommandOutput>(
  _ep0,
  _mw0,
  "RotateUnattendedRunTrigger",
  RotateUnattendedRunTrigger$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: RotateUnattendedRunTriggerInput;
      output: RotateUnattendedRunTriggerOutput;
    };
    sdk: {
      input: RotateUnattendedRunTriggerCommandInput;
      output: RotateUnattendedRunTriggerCommandOutput;
    };
  };
}
