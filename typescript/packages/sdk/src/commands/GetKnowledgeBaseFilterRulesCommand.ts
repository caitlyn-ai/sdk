// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { GetKnowledgeBaseFilterRulesInput, GetKnowledgeBaseFilterRulesOutput } from "../models/models_0";
import { GetKnowledgeBaseFilterRules$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link GetKnowledgeBaseFilterRulesCommand}.
 */
export interface GetKnowledgeBaseFilterRulesCommandInput extends GetKnowledgeBaseFilterRulesInput {}
/**
 * @public
 *
 * The output of {@link GetKnowledgeBaseFilterRulesCommand}.
 */
export interface GetKnowledgeBaseFilterRulesCommandOutput extends GetKnowledgeBaseFilterRulesOutput, __MetadataBearer {}

/**
 * Gets the custom filters a knowledge base's search accepts.
 *
 * One entry for each metadata field search can filter on, keyed `metadata.<key>`, with the
 * operators its type takes and how each value is checked. A value is trimmed unless the operator's
 * `exact` is true, then matched against `allowedValues` without regard to letter case, or against
 * `pattern`; an `in` value is split at `separator` first. The server may still refuse a value that
 * passes where its own check is finer, such as a date that isn't on the calendar.
 *
 * Search can't filter on a field whose key isn't letters, digits and `_` starting with a letter, or
 * is longer than 64 characters, so such a field isn't listed.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, GetKnowledgeBaseFilterRulesCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, GetKnowledgeBaseFilterRulesCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // GetKnowledgeBaseFilterRulesInput
 *   knowledgeBaseId: "STRING_VALUE", // required
 * };
 * const command = new GetKnowledgeBaseFilterRulesCommand(input);
 * const response = await client.send(command);
 * // { // GetKnowledgeBaseFilterRulesOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   rules: { // FilterRules
 * //     fields: [ // FilterFieldRuleList // required
 * //       { // FilterFieldRule
 * //         key: "STRING_VALUE", // required
 * //         custom: true || false,
 * //         name: "STRING_VALUE",
 * //         description: "STRING_VALUE",
 * //         type: "text" || "list" || "date" || "number" || "boolean", // required
 * //         operators: [ // FilterOperatorRuleList // required
 * //           { // FilterOperatorRule
 * //             operator: "eq" || "ne" || "in" || "lt" || "lte" || "gt" || "gte" || "startsWith" || "exists", // required
 * //             allowedValues: [ // FilterAllowedValueList
 * //               "STRING_VALUE",
 * //             ],
 * //             pattern: "STRING_VALUE",
 * //             minLength: Number("int"),
 * //             maxLength: Number("int"),
 * //             separator: "STRING_VALUE",
 * //             exact: true || false,
 * //           },
 * //         ],
 * //         choices: [ // MetadataChoiceList
 * //           { // MetadataChoice
 * //             key: "STRING_VALUE", // required
 * //             value: "STRING_VALUE", // required
 * //           },
 * //         ],
 * //         valueFormat: "version" || "reference",
 * //       },
 * //     ],
 * //   },
 * // };
 *
 * ```
 *
 * @param GetKnowledgeBaseFilterRulesCommandInput - {@link GetKnowledgeBaseFilterRulesCommandInput}
 * @returns {@link GetKnowledgeBaseFilterRulesCommandOutput}
 * @see {@link GetKnowledgeBaseFilterRulesCommandInput} for command's `input` shape.
 * @see {@link GetKnowledgeBaseFilterRulesCommandOutput} for command's `response` shape.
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
 * @example Read a knowledge base's filter rules
 * ```javascript
 * //
 * const input = {
 *   knowledgeBaseId: "KB4T7YQ2WL"
 * };
 * const command = new GetKnowledgeBaseFilterRulesCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   rules: {
 *     fields: [
 *       {
 *         choices: [
 *           {
 *             key: "guide",
 *             value: "Guide"
 *           },
 *           {
 *             key: "reference",
 *             value: "Reference"
 *           }
 *         ],
 *         custom: true,
 *         key: "metadata.pageType",
 *         name: "Page type",
 *         operators: [
 *           {
 *             allowedValues: [
 *               "guide",
 *               "Guide",
 *               "reference",
 *               "Reference"
 *             ],
 *             operator: "eq"
 *           },
 *           {
 *             allowedValues: [
 *               "guide",
 *               "Guide",
 *               "reference",
 *               "Reference"
 *             ],
 *             operator: "ne"
 *           },
 *           {
 *             allowedValues: [
 *               "guide",
 *               "Guide",
 *               "reference",
 *               "Reference"
 *             ],
 *             operator: "in",
 *             separator: ","
 *           },
 *           {
 *             allowedValues: [
 *               "true",
 *               "false"
 *             ],
 *             exact: true,
 *             operator: "exists"
 *           }
 *         ],
 *         type: "text"
 *       },
 *       {
 *         custom: true,
 *         key: "metadata.deprecated",
 *         name: "Deprecated",
 *         operators: [
 *           {
 *             allowedValues: [
 *               "true",
 *               "false"
 *             ],
 *             operator: "eq"
 *           }
 *         ],
 *         type: "boolean"
 *       }
 *     ]
 *   }
 * }
 * *\/
 * ```
 *
 * @example A knowledge base that does not exist, or that the caller may not see
 * ```javascript
 * //
 * const input = {
 *   knowledgeBaseId: "KB0000000000"
 * };
 * const command = new GetKnowledgeBaseFilterRulesCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class GetKnowledgeBaseFilterRulesCommand extends command<GetKnowledgeBaseFilterRulesCommandInput, GetKnowledgeBaseFilterRulesCommandOutput>(
  _ep0,
  _mw0,
  "GetKnowledgeBaseFilterRules",
  GetKnowledgeBaseFilterRules$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: GetKnowledgeBaseFilterRulesInput;
      output: GetKnowledgeBaseFilterRulesOutput;
    };
    sdk: {
      input: GetKnowledgeBaseFilterRulesCommandInput;
      output: GetKnowledgeBaseFilterRulesCommandOutput;
    };
  };
}
