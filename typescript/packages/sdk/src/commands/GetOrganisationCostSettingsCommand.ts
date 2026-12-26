// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { GetOrganisationCostSettingsInput, GetOrganisationCostSettingsOutput } from "../models/models_1";
import { GetOrganisationCostSettings$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link GetOrganisationCostSettingsCommand}.
 */
export interface GetOrganisationCostSettingsCommandInput extends GetOrganisationCostSettingsInput {}
/**
 * @public
 *
 * The output of {@link GetOrganisationCostSettingsCommand}.
 */
export interface GetOrganisationCostSettingsCommandOutput extends GetOrganisationCostSettingsOutput, __MetadataBearer {}

/**
 * Gets how the organisation sees what its AI use costs, and the monthly plan its usage is measured
 * against.
 *
 * It can be called from any workspace in the organisation, and the answer is the same in each.
 * Caitlyn sets how each organisation sees its costs, based on its plan or payment model. Anyone who
 * can read the workspace's settings can see how costs are shown; the plans' amounts go only to a
 * caller who may change them, and only Caitlyn's staff change them.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, GetOrganisationCostSettingsCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, GetOrganisationCostSettingsCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = {};
 * const command = new GetOrganisationCostSettingsCommand(input);
 * const response = await client.send(command);
 * // { // GetOrganisationCostSettingsOutput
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
 * @param GetOrganisationCostSettingsCommandInput - {@link GetOrganisationCostSettingsCommandInput}
 * @returns {@link GetOrganisationCostSettingsCommandOutput}
 * @see {@link GetOrganisationCostSettingsCommandInput} for command's `input` shape.
 * @see {@link GetOrganisationCostSettingsCommandOutput} for command's `response` shape.
 * @see {@link CaitlynClientResolvedConfig | config} for CaitlynClient's `config` shape.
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
 * @example Costs shown in dollars, on Caitlyn's standard plan
 * ```javascript
 * //
 * const input = { /* empty *\/ };
 * const command = new GetOrganisationCostSettingsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   costSettings: {
 *     display: "usd",
 *     etag: `"5b1e90d7"`,
 *     standardMonthlyPlanUsd: 300
 *   },
 *   etag: `"5b1e90d7"`
 * }
 * *\/
 * ```
 *
 * @example Usage shown against the organisation's own plan, beside Caitlyn's standard plan
 * ```javascript
 * //
 * const input = { /* empty *\/ };
 * const command = new GetOrganisationCostSettingsCommand(input);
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
 * @example Read by someone who may not change them: how costs are shown, and no amounts
 * ```javascript
 * //
 * const input = { /* empty *\/ };
 * const command = new GetOrganisationCostSettingsCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   costSettings: {
 *     display: "percent_of_plan",
 *     etag: `"a7c24f08"`
 *   },
 *   etag: `"a7c24f08"`
 * }
 * *\/
 * ```
 *
 * @public
 */
export class GetOrganisationCostSettingsCommand extends command<GetOrganisationCostSettingsCommandInput, GetOrganisationCostSettingsCommandOutput>(
  _ep0,
  _mw0,
  "GetOrganisationCostSettings",
  GetOrganisationCostSettings$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: {};
      output: GetOrganisationCostSettingsOutput;
    };
    sdk: {
      input: GetOrganisationCostSettingsCommandInput;
      output: GetOrganisationCostSettingsCommandOutput;
    };
  };
}
