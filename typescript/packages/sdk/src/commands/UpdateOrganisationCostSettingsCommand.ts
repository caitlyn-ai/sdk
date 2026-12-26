// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { UpdateOrganisationCostSettingsInput, UpdateOrganisationCostSettingsOutput } from "../models/models_1";
import { UpdateOrganisationCostSettings$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link UpdateOrganisationCostSettingsCommand}.
 */
export interface UpdateOrganisationCostSettingsCommandInput extends UpdateOrganisationCostSettingsInput {}
/**
 * @public
 *
 * The output of {@link UpdateOrganisationCostSettingsCommand}.
 */
export interface UpdateOrganisationCostSettingsCommandOutput extends UpdateOrganisationCostSettingsOutput, __MetadataBearer {}

/**
 * Changes how the organisation sees what its AI use costs, in every workspace at once; `If-Match` is
 * required.
 *
 * Members that are absent stay unchanged. Call it on the organisation's primary workspace: any other
 * workspace is refused with `PRIMARY_WORKSPACE_REQUIRED`. To find the primary workspace, read
 * `primaryWorkspace.hostname` from GetOrganisation, which any workspace answers, not the refusal's
 * `detail`. Returns the settings and their new ETag.
 *
 * Caitlyn sets how each organisation sees its costs, based on its plan or payment model, so only
 * Caitlyn's staff change them; anyone who can read the workspace's settings can see how costs are
 * shown. Ask Caitlyn to change yours.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, UpdateOrganisationCostSettingsCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, UpdateOrganisationCostSettingsCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // UpdateOrganisationCostSettingsInput
 *   ifMatch: "STRING_VALUE", // required
 *   display: "usd" || "percent_of_plan" || "hidden",
 *   monthlyPlanUsd: Number("double"),
 *   clear: [ // ClearableCostSettingsFieldList
 *     "monthlyPlanUsd",
 *   ],
 * };
 * const command = new UpdateOrganisationCostSettingsCommand(input);
 * const response = await client.send(command);
 * // { // UpdateOrganisationCostSettingsOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   etag: "STRING_VALUE", // required
 * //   costSettings: { // OrganisationCostSettings
 * //     etag: "STRING_VALUE", // required
 * //     display: "usd" || "percent_of_plan" || "hidden", // required
 * //     monthlyPlanUsd: Number("double"),
 * //     standardMonthlyPlanUsd: Number("double"),
 * //   },
 * // };
 *
 * ```
 *
 * @param UpdateOrganisationCostSettingsCommandInput - {@link UpdateOrganisationCostSettingsCommandInput}
 * @returns {@link UpdateOrganisationCostSettingsCommandOutput}
 * @see {@link UpdateOrganisationCostSettingsCommandInput} for command's `input` shape.
 * @see {@link UpdateOrganisationCostSettingsCommandOutput} for command's `response` shape.
 * @see {@link CaitlynClientResolvedConfig | config} for CaitlynClient's `config` shape.
 *
 * @throws {@link PreconditionFailedError} (client fault)
 *  `If-Match` does not match the resource's current ETag: it changed since the caller read it.
 *
 * @throws {@link PreconditionRequiredError} (client fault)
 *  The update sent no `If-Match` header; read the resource and send its ETag.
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
 * @example Show usage against a plan of USD 1,200 a month
 * ```javascript
 * //
 * const input = {
 *   display: "percent_of_plan",
 *   ifMatch: `"5b1e90d7"`,
 *   monthlyPlanUsd: 1200
 * };
 * const command = new UpdateOrganisationCostSettingsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   costSettings: {
 *     display: "percent_of_plan",
 *     etag: `"a7c24f08"`,
 *     monthlyPlanUsd: 1200,
 *     standardMonthlyPlanUsd: 300
 *   },
 *   etag: `"a7c24f08"`
 * }
 * *\/
 * ```
 *
 * @example Stop showing costs
 * ```javascript
 * //
 * const input = {
 *   display: "hidden",
 *   ifMatch: `"a7c24f08"`
 * };
 * const command = new UpdateOrganisationCostSettingsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   costSettings: {
 *     display: "hidden",
 *     etag: `"e3906b1d"`,
 *     monthlyPlanUsd: 1200,
 *     standardMonthlyPlanUsd: 300
 *   },
 *   etag: `"e3906b1d"`
 * }
 * *\/
 * ```
 *
 * @example Go back to Caitlyn's standard plan
 * ```javascript
 * //
 * const input = {
 *   clear: [
 *     "monthlyPlanUsd"
 *   ],
 *   ifMatch: `"e3906b1d"`
 * };
 * const command = new UpdateOrganisationCostSettingsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   costSettings: {
 *     display: "hidden",
 *     etag: `"0d58fa62"`,
 *     standardMonthlyPlanUsd: 300
 *   },
 *   etag: `"0d58fa62"`
 * }
 * *\/
 * ```
 *
 * @example The cost settings changed since they were read
 * ```javascript
 * //
 * const input = {
 *   display: "usd",
 *   ifMatch: `"5b1e90d7"`
 * };
 * const command = new UpdateOrganisationCostSettingsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example A cost manager calls on a child workspace
 * ```javascript
 * //
 * const input = {
 *   display: "hidden",
 *   ifMatch: `"5b1e90d7"`
 * };
 * const command = new UpdateOrganisationCostSettingsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class UpdateOrganisationCostSettingsCommand extends command<UpdateOrganisationCostSettingsCommandInput, UpdateOrganisationCostSettingsCommandOutput>(
  _ep0,
  _mw0,
  "UpdateOrganisationCostSettings",
  UpdateOrganisationCostSettings$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: UpdateOrganisationCostSettingsInput;
      output: UpdateOrganisationCostSettingsOutput;
    };
    sdk: {
      input: UpdateOrganisationCostSettingsCommandInput;
      output: UpdateOrganisationCostSettingsCommandOutput;
    };
  };
}
