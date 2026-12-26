// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { UpdateWorkspaceInput, UpdateWorkspaceOutput } from "../models/models_1";
import { UpdateWorkspace$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link UpdateWorkspaceCommand}.
 */
export interface UpdateWorkspaceCommandInput extends UpdateWorkspaceInput {}
/**
 * @public
 *
 * The output of {@link UpdateWorkspaceCommand}.
 */
export interface UpdateWorkspaceCommandOutput extends UpdateWorkspaceOutput, __MetadataBearer {}

/**
 * Changes the workspace's settings; `If-Match` is required.
 *
 * Members that are absent stay unchanged, nested objects are merged and lists are replaced whole.
 * Name a member in `clear` to return it to its default. A member that is only ever read, such as
 * `hostname` or `timeZone`, is refused with `FIELD_READ_ONLY`; staff change those. A refused request
 * changes nothing. Returns the workspace and its new ETag.
 *
 * The workspace's ETag covers only the members here: a change to the workspace's models or other
 * settings areas does not change it, and a change here does not change theirs.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, UpdateWorkspaceCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, UpdateWorkspaceCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // UpdateWorkspaceInput
 *   ifMatch: "STRING_VALUE", // required
 *   defaultAgent: { // DefaultAgent
 *     id: "STRING_VALUE", // required
 *     version: "STRING_VALUE", // required
 *   },
 *   caitlynSupport: { // CaitlynSupportSettings
 *     access: "allowed" || "denied",
 *   },
 *   embedding: { // EmbeddingSettings
 *     citationFrameHosts: [ // OriginList
 *       "STRING_VALUE",
 *     ],
 *     contentSecurity: { // ContentSecuritySettings
 *       connectSources: [
 *         "STRING_VALUE",
 *       ],
 *       frameAncestors: [
 *         "STRING_VALUE",
 *       ],
 *       mediaSources: [
 *         "STRING_VALUE",
 *       ],
 *       scriptSources: [
 *         "STRING_VALUE",
 *       ],
 *     },
 *   },
 *   analytics: { // AnalyticsSettingsChanges
 *     trackingScript: { // TrackingScriptSettings
 *       url: "STRING_VALUE",
 *       loadsInEmbeds: true || false,
 *     },
 *     mixpanel: { // MixpanelSettingsChanges
 *       enabled: true || false,
 *       token: "STRING_VALUE",
 *     },
 *   },
 *   clear: [ // ClearableWorkspaceFieldList
 *     "defaultAgent" || "embedding.citationFrameHosts" || "embedding.contentSecurity.connectSources" || "embedding.contentSecurity.frameAncestors" || "embedding.contentSecurity.mediaSources" || "embedding.contentSecurity.scriptSources" || "analytics.trackingScript" || "analytics.mixpanel.token",
 *   ],
 * };
 * const command = new UpdateWorkspaceCommand(input);
 * const response = await client.send(command);
 * // { // UpdateWorkspaceOutput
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
 * @param UpdateWorkspaceCommandInput - {@link UpdateWorkspaceCommandInput}
 * @returns {@link UpdateWorkspaceCommandOutput}
 * @see {@link UpdateWorkspaceCommandInput} for command's `input` shape.
 * @see {@link UpdateWorkspaceCommandOutput} for command's `response` shape.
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
 * @example Change the default agent and clear the tracking script
 * ```javascript
 * //
 * const input = {
 *   clear: [
 *     "analytics.trackingScript"
 *   ],
 *   defaultAgent: {
 *     id: "AGT7Q2M4KX",
 *     version: "3"
 *   },
 *   ifMatch: `"3f9a1c7e"`
 * };
 * const command = new UpdateWorkspaceCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"81d04b2a"`,
 *   workspace: {
 *     additionalHostnames:     [],
 *     analytics: {
 *       mixpanel: {
 *         enabled: false,
 *         tokenSaved: false
 *       }
 *     },
 *     caitlynSupport: {
 *       access: "allowed"
 *     },
 *     defaultAgent: {
 *       id: "AGT7Q2M4KX",
 *       version: "3"
 *     },
 *     embedding: {
 *       citationFrameHosts:       [],
 *       contentSecurity: {
 *         connectSources:         [],
 *         frameAncestors:         [],
 *         mediaSources:         [],
 *         scriptSources:         []
 *       }
 *     },
 *     etag: `"81d04b2a"`,
 *     hostname: "policies.harbourfreight.co.nz",
 *     instance: {
 *       region: "ap-southeast-2",
 *       release: "5.179.3"
 *     },
 *     organisation: {
 *       id: "org-harbour-freight",
 *       name: "Harbour Freight"
 *     },
 *     role: "primary",
 *     status: "active"
 *   }
 * }
 * *\/
 * ```
 *
 * @example Save a Mixpanel token
 * ```javascript
 * //
 * const input = {
 *   analytics: {
 *     mixpanel: {
 *       enabled: true,
 *       token: "your-mixpanel-project-token"
 *     }
 *   },
 *   ifMatch: `"81d04b2a"`
 * };
 * const command = new UpdateWorkspaceCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"c2e7f915"`,
 *   workspace: {
 *     additionalHostnames:     [],
 *     analytics: {
 *       mixpanel: {
 *         enabled: true,
 *         tokenSaved: true
 *       }
 *     },
 *     caitlynSupport: {
 *       access: "allowed"
 *     },
 *     defaultAgent: {
 *       id: "AGT7Q2M4KX",
 *       version: "3"
 *     },
 *     embedding: {
 *       citationFrameHosts:       [],
 *       contentSecurity: {
 *         connectSources:         [],
 *         frameAncestors:         [],
 *         mediaSources:         [],
 *         scriptSources:         []
 *       }
 *     },
 *     etag: `"c2e7f915"`,
 *     hostname: "policies.harbourfreight.co.nz",
 *     instance: {
 *       region: "ap-southeast-2",
 *       release: "5.179.3"
 *     },
 *     organisation: {
 *       id: "org-harbour-freight",
 *       name: "Harbour Freight"
 *     },
 *     role: "primary",
 *     status: "active"
 *   }
 * }
 * *\/
 * ```
 *
 * @example A content security source that is not an origin
 * ```javascript
 * //
 * const input = {
 *   embedding: {
 *     contentSecurity: {
 *       scriptSources: [
 *         "https://cdn.example.com/scripts/app.js"
 *       ]
 *     }
 *   },
 *   ifMatch: `"c2e7f915"`
 * };
 * const command = new UpdateWorkspaceCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example The workspace changed since it was read
 * ```javascript
 * //
 * const input = {
 *   caitlynSupport: {
 *     access: "denied"
 *   },
 *   ifMatch: `"3f9a1c7e"`
 * };
 * const command = new UpdateWorkspaceCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class UpdateWorkspaceCommand extends command<UpdateWorkspaceCommandInput, UpdateWorkspaceCommandOutput>(
  _ep0,
  _mw0,
  "UpdateWorkspace",
  UpdateWorkspace$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: UpdateWorkspaceInput;
      output: UpdateWorkspaceOutput;
    };
    sdk: {
      input: UpdateWorkspaceCommandInput;
      output: UpdateWorkspaceCommandOutput;
    };
  };
}
