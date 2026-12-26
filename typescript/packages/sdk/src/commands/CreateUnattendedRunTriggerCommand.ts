// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { CreateUnattendedRunTriggerInput, CreateUnattendedRunTriggerOutput } from "../models/models_0";
import { CreateUnattendedRunTrigger$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link CreateUnattendedRunTriggerCommand}.
 */
export interface CreateUnattendedRunTriggerCommandInput extends CreateUnattendedRunTriggerInput {}
/**
 * @public
 *
 * The output of {@link CreateUnattendedRunTriggerCommand}.
 */
export interface CreateUnattendedRunTriggerCommandOutput extends CreateUnattendedRunTriggerOutput, __MetadataBearer {}

/**
 * Creates a trigger that starts unattended runs of one version of an agent by itself: on a
 * schedule, or when a signed webhook arrives.
 *
 * Each firing starts an ordinary run with the trigger's message, context and documents, whose
 * `startedBy` names the trigger. Each run acts as the role its version names in `runAs`, as every run
 * does; that role needs no permission to start runs.
 *
 * A trigger starts its runs with its `owner`'s access: you, as you call this, unless you name another
 * `owner`. For a personal access token that is its person, and for a service token the person who
 * created its API client. Changing the trigger later does not change its owner: only `owner` does.
 * Each firing checks that the owner still holds `unattended-runs.create` and the agent's read grant
 * (and the version's access, for a version other than live), that their token or API client is not
 * revoked or expired, and that they can still sign in. When they no longer do, the trigger is paused
 * (`enabled` false, with `pausedReason`) and starts nothing until it is resumed with an owner who can. A firing the version cannot run (no role to run as, or no phase that runs
 * unattended) is skipped and reported, and the trigger stays enabled.
 *
 * A webhook trigger answers with its signing secret, once. Send deliveries to
 * SendUnattendedRunTriggerDelivery, signed as Standard Webhooks describes.
 *
 * The version must be able to run unattended now: one that names no role to run as is refused with
 * 403 `RUN_AS_REQUIRED`, and one with no phase that runs unattended with 422 `NO_UNATTENDED_PHASE`.
 * `live` on an agent with no live version is 404 `NO_LIVE_VERSION`. A trigger on `live` runs whatever
 * version live points at when it fires; live can be moved but never cleared, so it always has one. A
 * trigger on `draft` runs the draft as it is when it fires. A trigger on a named version runs that
 * version and no other, for as long as the trigger exists: the version cannot be deleted while the
 * trigger uses it, and a later version given the same name is never run in its place.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, CreateUnattendedRunTriggerCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, CreateUnattendedRunTriggerCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // CreateUnattendedRunTriggerInput
 *   agentId: "STRING_VALUE", // required
 *   version: "STRING_VALUE", // required
 *   idempotencyKey: "STRING_VALUE",
 *   title: "STRING_VALUE", // required
 *   message: "STRING_VALUE", // required
 *   sendEmail: true || false,
 *   context: [ // ContextItemList
 *     { // ContextItem
 *       type: "STRING_VALUE", // required
 *       label: "STRING_VALUE", // required
 *       uri: "STRING_VALUE",
 *       data: "DOCUMENT_VALUE",
 *     },
 *   ],
 *   attachments: [ // AttachmentList
 *     { // AttachmentReference
 *       uploadId: "STRING_VALUE", // required
 *     },
 *   ],
 *   schedule: { // TriggerSchedule
 *     expression: "STRING_VALUE", // required
 *     timeZone: "STRING_VALUE",
 *   },
 *   webhook: { // TriggerWebhook
 *     maxDeliveriesPerMinute: Number("int"),
 *   },
 *   fields: { // TriggerFieldValues
 *     "<keys>": { // TriggerFieldValue
 *       value: "STRING_VALUE", // required
 *     },
 *   },
 *   owner: { // TriggerOwner
 *     userId: "STRING_VALUE", // required
 *   },
 *   enabled: true || false,
 * };
 * const command = new CreateUnattendedRunTriggerCommand(input);
 * const response = await client.send(command);
 * // { // CreateUnattendedRunTriggerOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   location: "STRING_VALUE",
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
 * @param CreateUnattendedRunTriggerCommandInput - {@link CreateUnattendedRunTriggerCommandInput}
 * @returns {@link CreateUnattendedRunTriggerCommandOutput}
 * @see {@link CreateUnattendedRunTriggerCommandInput} for command's `input` shape.
 * @see {@link CreateUnattendedRunTriggerCommandOutput} for command's `response` shape.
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
 * @example Review new contracts every weekday at 7am
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   message: "Review the supplier contracts that arrived overnight.",
 *   schedule: {
 *     expression: "cron(0 7 ? * MON-FRI *)",
 *     timeZone: "Pacific/Auckland"
 *   },
 *   title: "Overnight contract review",
 *   version: "live"
 * };
 * const command = new CreateUnattendedRunTriggerCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   location: "/api/v3/unattended-run-triggers/0193a6f0-1a2b-7c3d-8e4f-506172839405",
 *   unattendedRunTrigger: {
 *     agent: {
 *       id: "GHT7YRWXPL",
 *       version: "live"
 *     },
 *     createdAt: "2026-11-18T01:00:00.000Z",
 *     enabled: true,
 *     etag: `"trigger-506172839405"`,
 *     id: "0193a6f0-1a2b-7c3d-8e4f-506172839405",
 *     kind: "schedule",
 *     message: "Review the supplier contracts that arrived overnight.",
 *     nextFiringAt: "2026-11-18T18:00:00.000Z",
 *     schedule: {
 *       expression: "cron(0 7 ? * MON-FRI *)",
 *       timeZone: "Pacific/Auckland"
 *     },
 *     sendEmail: true,
 *     title: "Overnight contract review"
 *   }
 * }
 * *\/
 * ```
 *
 * @example A trigger that is neither a schedule nor a webhook
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   message: "Review the contracts.",
 *   title: "Contract review",
 *   version: "live"
 * };
 * const command = new CreateUnattendedRunTriggerCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class CreateUnattendedRunTriggerCommand extends command<CreateUnattendedRunTriggerCommandInput, CreateUnattendedRunTriggerCommandOutput>(
  _ep0,
  _mw0,
  "CreateUnattendedRunTrigger",
  CreateUnattendedRunTrigger$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: CreateUnattendedRunTriggerInput;
      output: CreateUnattendedRunTriggerOutput;
    };
    sdk: {
      input: CreateUnattendedRunTriggerCommandInput;
      output: CreateUnattendedRunTriggerCommandOutput;
    };
  };
}
