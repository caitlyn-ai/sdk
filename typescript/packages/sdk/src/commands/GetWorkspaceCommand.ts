// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { GetWorkspaceInput, GetWorkspaceOutput } from "../models/models_1";
import { GetWorkspace$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link GetWorkspaceCommand}.
 */
export interface GetWorkspaceCommandInput extends GetWorkspaceInput {}
/**
 * @public
 *
 * The output of {@link GetWorkspaceCommand}.
 */
export interface GetWorkspaceCommandOutput extends GetWorkspaceOutput, __MetadataBearer {}

/**
 * Gets the workspace the request's hostname names: its hostnames, its place in the organisation,
 * the instance it runs on and its settings.
 *
 * Any caller who can read the workspace's configuration sees its hostnames, organisation, instance,
 * time zone and default agent. `caitlynSupport`, `embedding` and `analytics` are present only for a
 * caller who can also change the workspace. A saved Mixpanel token is never returned; `tokenSaved`
 * says whether there is one.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, GetWorkspaceCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, GetWorkspaceCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = {};
 * const command = new GetWorkspaceCommand(input);
 * const response = await client.send(command);
 * // { // GetWorkspaceOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   etag: "STRING_VALUE", // required
 * //   workspace: { // WorkspaceDetails
 * //     etag: "STRING_VALUE", // required
 * //     hostname: "STRING_VALUE", // required
 * //     additionalHostnames: [ // HostnameList // required
 * //       "STRING_VALUE",
 * //     ],
 * //     role: "primary" || "child", // required
 * //     status: "provisioning" || "active" || "failed", // required
 * //     organisation: { // OrganisationSummary
 * //       id: "STRING_VALUE", // required
 * //       name: "STRING_VALUE", // required
 * //     },
 * //     instance: { // WorkspaceInstance
 * //       region: "STRING_VALUE", // required
 * //       release: "STRING_VALUE", // required
 * //     },
 * //     timeZone: "STRING_VALUE",
 * //     defaultAgent: { // DefaultAgent
 * //       id: "STRING_VALUE", // required
 * //       version: "STRING_VALUE", // required
 * //     },
 * //     caitlynSupport: { // CaitlynSupportSettings
 * //       access: "allowed" || "denied",
 * //     },
 * //     embedding: { // EmbeddingSettings
 * //       citationFrameHosts: [ // OriginList
 * //         "STRING_VALUE",
 * //       ],
 * //       contentSecurity: { // ContentSecuritySettings
 * //         connectSources: [
 * //           "STRING_VALUE",
 * //         ],
 * //         frameAncestors: [
 * //           "STRING_VALUE",
 * //         ],
 * //         mediaSources: [
 * //           "STRING_VALUE",
 * //         ],
 * //         scriptSources: [
 * //           "STRING_VALUE",
 * //         ],
 * //       },
 * //     },
 * //     analytics: { // AnalyticsSettings
 * //       trackingScript: { // TrackingScriptSettings
 * //         url: "STRING_VALUE",
 * //         loadsInEmbeds: true || false,
 * //       },
 * //       mixpanel: { // MixpanelSettings
 * //         enabled: true || false, // required
 * //         tokenSaved: true || false, // required
 * //       },
 * //     },
 * //   },
 * // };
 *
 * ```
 *
 * @param GetWorkspaceCommandInput - {@link GetWorkspaceCommandInput}
 * @returns {@link GetWorkspaceCommandOutput}
 * @see {@link GetWorkspaceCommandInput} for command's `input` shape.
 * @see {@link GetWorkspaceCommandOutput} for command's `response` shape.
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
 * @example Read the workspace
 * ```javascript
 * //
 * const input = { /* empty *\/ };
 * const command = new GetWorkspaceCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"3f9a1c7e"`,
 *   workspace: {
 *     additionalHostnames: [
 *       "policies.harbourfreight.com"
 *     ],
 *     analytics: {
 *       mixpanel: {
 *         enabled: true,
 *         tokenSaved: true
 *       },
 *       trackingScript: {
 *         loadsInEmbeds: false,
 *         url: "https://www.googletagmanager.com/gtag/js?id=G-7QX2M4"
 *       }
 *     },
 *     caitlynSupport: {
 *       access: "allowed"
 *     },
 *     defaultAgent: {
 *       id: "AGT7Q2M4KX",
 *       version: "live"
 *     },
 *     embedding: {
 *       citationFrameHosts: [
 *         "https://intranet.harbourfreight.co.nz"
 *       ],
 *       contentSecurity: {
 *         connectSources: [
 *           "https://*.awswaf.com"
 *         ],
 *         frameAncestors: [
 *           "https://intranet.harbourfreight.co.nz"
 *         ],
 *         mediaSources:         [],
 *         scriptSources: [
 *           "https://*.awswaf.com"
 *         ]
 *       }
 *     },
 *     etag: `"3f9a1c7e"`,
 *     hostname: "policies.harbourfreight.co.nz",
 *     instance: {
 *       region: "ap-southeast-2",
 *       release: "5.179.3"
 *     },
 *     organisation: {
 *       id: "org-harbour-freight",
 *       name: "Harbour Freight"
 *     },
 *     role: "child",
 *     status: "active",
 *     timeZone: "Pacific/Auckland"
 *   }
 * }
 * *\/
 * ```
 *
 * @public
 */
export class GetWorkspaceCommand extends command<GetWorkspaceCommandInput, GetWorkspaceCommandOutput>(
  _ep0,
  _mw0,
  "GetWorkspace",
  GetWorkspace$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: {};
      output: GetWorkspaceOutput;
    };
    sdk: {
      input: GetWorkspaceCommandInput;
      output: GetWorkspaceCommandOutput;
    };
  };
}
