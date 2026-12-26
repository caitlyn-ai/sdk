// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { ListMemoryStoresInput, ListMemoryStoresOutput } from "../models/models_1";
import { ListMemoryStores$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link ListMemoryStoresCommand}.
 */
export interface ListMemoryStoresCommandInput extends ListMemoryStoresInput {}
/**
 * @public
 *
 * The output of {@link ListMemoryStoresCommand}.
 */
export interface ListMemoryStoresCommandOutput extends ListMemoryStoresOutput, __MetadataBearer {}

/**
 * Lists the memory stores an agent can remember people in.
 *
 * An agent's `memory.memoryStoreId` names one of these.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, ListMemoryStoresCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, ListMemoryStoresCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // ListMemoryStoresInput
 *   limit: Number("int"),
 *   cursor: "STRING_VALUE",
 * };
 * const command = new ListMemoryStoresCommand(input);
 * const response = await client.send(command);
 * // { // ListMemoryStoresOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   items: [ // MemoryStoreSummaryList // required
 * //     { // MemoryStoreSummary
 * //       id: "STRING_VALUE", // required
 * //       name: "STRING_VALUE", // required
 * //     },
 * //   ],
 * //   nextCursor: "STRING_VALUE",
 * // };
 *
 * ```
 *
 * @param ListMemoryStoresCommandInput - {@link ListMemoryStoresCommandInput}
 * @returns {@link ListMemoryStoresCommandOutput}
 * @see {@link ListMemoryStoresCommandInput} for command's `input` shape.
 * @see {@link ListMemoryStoresCommandOutput} for command's `response` shape.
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
 * @example The workspace's memory stores
 * ```javascript
 * //
 * const input = { /* empty *\/ };
 * const command = new ListMemoryStoresCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   items: [
 *     {
 *       id: "harbour_freight_staff-a1B2c3D4e5",
 *       name: "Harbour Freight staff"
 *     }
 *   ]
 * }
 * *\/
 * ```
 *
 * @example A caller without permission to edit agents
 * ```javascript
 * //
 * const input = { /* empty *\/ };
 * const command = new ListMemoryStoresCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class ListMemoryStoresCommand extends command<ListMemoryStoresCommandInput, ListMemoryStoresCommandOutput>(
  _ep0,
  _mw0,
  "ListMemoryStores",
  ListMemoryStores$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: ListMemoryStoresInput;
      output: ListMemoryStoresOutput;
    };
    sdk: {
      input: ListMemoryStoresCommandInput;
      output: ListMemoryStoresCommandOutput;
    };
  };
}
