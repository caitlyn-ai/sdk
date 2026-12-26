// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { PutAccessInput, PutAccessOutput } from "../models/models_0";
import { PutAccess$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link PutAccessCommand}.
 */
export interface PutAccessCommandInput extends PutAccessInput {}
/**
 * @public
 *
 * The output of {@link PutAccessCommand}.
 */
export interface PutAccessCommandOutput extends PutAccessOutput, __MetadataBearer {}

/**
 * Sets who may use a knowledge base, or who may read a folder or a document in it.
 *
 * `If-Match` is optional. Without it the write is unconditional and the last writer wins, which is
 * safe because the caller sends the whole list. With it, access that changed since is refused with
 * 412.
 *
 * Without `folder` or `document`, send `roles`: the roles sent become the whole list. With `folder` or
 * `document`, send `readers`; `kind: inherit` makes it follow its folder again. The knowledge base's
 * role grants are set only without a target, under the knowledge base's own permission, as v2's
 * knowledge base permissions route sets them, so `roles` with `folder` or `document`, `readers`
 * without one, and both `folder` and `document` are refused with 400 `VALIDATION_FAILED`. The root folder
 * (`folder=/`) holds the readers every other folder falls back to, so `inherit` is refused there
 * with 400 `VALIDATION_FAILED`. Applying readers to
 * the passages a folder or document holds continues after the response; the returned access says
 * what is set, and the knowledge base's watch shows the work.
 *
 * Setting `roles` is refused in two cases, as in v2. A caller may give a role only a grant it
 * could make itself: any other is refused with 403 `PERMISSION_DENIED`. And a grant that is not
 * safe for guests, given to a role that guests or anonymous visitors use, is refused with 422
 * `RBAC_NOT_GUEST_SAFE`. Only the grants being added are judged, so a grant the role already holds
 * never blocks an unrelated change. Both checks are made by the server on the roles sent.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, PutAccessCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, PutAccessCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // PutAccessInput
 *   roles: [ // RoleAccessList
 *     { // RoleAccess
 *       roleId: "STRING_VALUE", // required
 *       name: "STRING_VALUE",
 *       can: [ // AccessActionList // required
 *         "find" || "read" || "edit" || "delete",
 *       ],
 *     },
 *   ],
 *   readers: { // Readers
 *     kind: "inherit" || "public" || "everyone" || "specific", // required
 *     roles: [ // RoleIdList
 *       "STRING_VALUE",
 *     ],
 *     people: [ // UserIdList
 *       "STRING_VALUE",
 *     ],
 *   },
 *   knowledgeBaseId: "STRING_VALUE", // required
 *   folder: "STRING_VALUE",
 *   document: "STRING_VALUE",
 *   ifMatch: "STRING_VALUE",
 * };
 * const command = new PutAccessCommand(input);
 * const response = await client.send(command);
 * // { // PutAccessOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   etag: "STRING_VALUE", // required
 * //   access: { // Access
 * //     roles: [ // RoleAccessList
 * //       { // RoleAccess
 * //         roleId: "STRING_VALUE", // required
 * //         name: "STRING_VALUE",
 * //         can: [ // AccessActionList // required
 * //           "find" || "read" || "edit" || "delete",
 * //         ],
 * //       },
 * //     ],
 * //     readers: { // Readers
 * //       kind: "inherit" || "public" || "everyone" || "specific", // required
 * //       roles: [ // RoleIdList
 * //         "STRING_VALUE",
 * //       ],
 * //       people: [ // UserIdList
 * //         "STRING_VALUE",
 * //       ],
 * //     },
 * //     etag: "STRING_VALUE", // required
 * //     inheritedFrom: "STRING_VALUE",
 * //   },
 * // };
 *
 * ```
 *
 * @param PutAccessCommandInput - {@link PutAccessCommandInput}
 * @returns {@link PutAccessCommandOutput}
 * @see {@link PutAccessCommandInput} for command's `input` shape.
 * @see {@link PutAccessCommandOutput} for command's `response` shape.
 * @see {@link CaitlynClientResolvedConfig | config} for CaitlynClient's `config` shape.
 *
 * @throws {@link NotFoundError} (client fault)
 *  The record does not exist, or the caller may not see it. The two are deliberately the same, so
 * identifiers cannot be probed. An agent that has no live version, because none has been published
 * or chosen yet, answers `NO_LIVE_VERSION` wherever `live` is asked for: name a version instead, or
 * publish one to make it live.
 *
 * @throws {@link PermissionDeniedError} (client fault)
 *  The caller may not call this operation: it lacks the permission, its credential type may not
 * call it, or the operation is served only on the organisation's primary workspace. Decided before
 * any record is read, except `RUN_AS_REQUIRED`: an agent version that names no role to run as cannot
 * run unattended, which is known once the version is read. A record the caller may not see is 404
 * instead.
 *
 * @throws {@link PreconditionFailedError} (client fault)
 *  `If-Match` does not match the resource's current ETag: it changed since the caller read it.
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
 * @example Only the HR team may read investigations
 * ```javascript
 * //
 * const input = {
 *   folder: "/hr/investigations/",
 *   ifMatch: `"2"`,
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   readers: {
 *     kind: "specific",
 *     roles: [
 *       "hr-team"
 *     ]
 *   }
 * };
 * const command = new PutAccessCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   access: {
 *     etag: `"3"`,
 *     readers: {
 *       kind: "specific",
 *       roles: [
 *         "hr-team"
 *       ]
 *     }
 *   },
 *   etag: `"3"`
 * }
 * *\/
 * ```
 *
 * @example A document follows its folder again, whatever its access was
 * ```javascript
 * // Without If-Match the write is unconditional: the last writer wins.
 * const input = {
 *   document: "doc-3b7f9e21",
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   readers: {
 *     kind: "inherit"
 *   }
 * };
 * const command = new PutAccessCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   access: {
 *     etag: `"2"`,
 *     inheritedFrom: "/hr/",
 *     readers: {
 *       kind: "inherit"
 *     }
 *   },
 *   etag: `"2"`
 * }
 * *\/
 * ```
 *
 * @example Role grants sent with a folder
 * ```javascript
 * //
 * const input = {
 *   folder: "/hr/",
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   roles: [
 *     {
 *       can: [
 *         "find",
 *         "read"
 *       ],
 *       roleId: "hr-team"
 *     }
 *   ]
 * };
 * const command = new PutAccessCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example The access changed since it was read
 * ```javascript
 * //
 * const input = {
 *   ifMatch: `"3"`,
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   roles:   []
 * };
 * const command = new PutAccessCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class PutAccessCommand extends command<PutAccessCommandInput, PutAccessCommandOutput>(
  _ep0,
  _mw0,
  "PutAccess",
  PutAccess$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: PutAccessInput;
      output: PutAccessOutput;
    };
    sdk: {
      input: PutAccessCommandInput;
      output: PutAccessCommandOutput;
    };
  };
}
