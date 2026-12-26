// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { GetNextVersionNameInput, GetNextVersionNameOutput } from "../models/models_0";
import { GetNextVersionName$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link GetNextVersionNameCommand}.
 */
export interface GetNextVersionNameCommandInput extends GetNextVersionNameInput {}
/**
 * @public
 *
 * The output of {@link GetNextVersionNameCommand}.
 */
export interface GetNextVersionNameCommandOutput extends GetNextVersionNameOutput, __MetadataBearer {}

/**
 * The name the next version saved or published without a name will be given.
 *
 * It is `v<n>`, one more than the highest `v` number the agent has used, so a form can show it before
 * the caller chooses whether to name the version. It is not held: another version saved first takes
 * it, and the next is then one higher.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, GetNextVersionNameCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, GetNextVersionNameCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // GetNextVersionNameInput
 *   agentId: "STRING_VALUE", // required
 * };
 * const command = new GetNextVersionNameCommand(input);
 * const response = await client.send(command);
 * // { // GetNextVersionNameOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   name: "STRING_VALUE", // required
 * // };
 *
 * ```
 *
 * @param GetNextVersionNameCommandInput - {@link GetNextVersionNameCommandInput}
 * @returns {@link GetNextVersionNameCommandOutput}
 * @see {@link GetNextVersionNameCommandInput} for command's `input` shape.
 * @see {@link GetNextVersionNameCommandOutput} for command's `response` shape.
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
 * @example The name an unnamed save would be given
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL"
 * };
 * const command = new GetNextVersionNameCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   name: "v8"
 * }
 * *\/
 * ```
 *
 * @example An agent that does not exist, or that the caller may not see
 * ```javascript
 * //
 * const input = {
 *   agentId: "NOPE0000"
 * };
 * const command = new GetNextVersionNameCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class GetNextVersionNameCommand extends command<GetNextVersionNameCommandInput, GetNextVersionNameCommandOutput>(
  _ep0,
  _mw0,
  "GetNextVersionName",
  GetNextVersionName$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: GetNextVersionNameInput;
      output: GetNextVersionNameOutput;
    };
    sdk: {
      input: GetNextVersionNameCommandInput;
      output: GetNextVersionNameCommandOutput;
    };
  };
}
