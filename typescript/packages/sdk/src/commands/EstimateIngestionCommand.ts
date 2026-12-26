// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { EstimateIngestionInput, EstimateIngestionOutput } from "../models/models_0";
import { EstimateIngestion$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link EstimateIngestionCommand}.
 */
export interface EstimateIngestionCommandInput extends EstimateIngestionInput {}
/**
 * @public
 *
 * The output of {@link EstimateIngestionCommand}.
 */
export interface EstimateIngestionCommandOutput extends EstimateIngestionOutput, __MetadataBearer {}

/**
 * Estimates what adding documents would take and cost, before anything is uploaded.
 *
 * Describe each file (its name, type and size, with any hints the client could read). The SDKs call
 * this for `kb.documents.create.estimate(file)` and `kb.ingestion.sync.estimate(…)`.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, EstimateIngestionCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, EstimateIngestionCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // EstimateIngestionInput
 *   knowledgeBaseId: "STRING_VALUE", // required
 *   documents: [ // UploadDescriptionList // required
 *     { // UploadDescription
 *       name: "STRING_VALUE", // required
 *       contentType: "STRING_VALUE", // required
 *       byteSize: Number("long"), // required
 *       hints: { // IngestionHints
 *         pageCount: Number("long"),
 *         textPageCount: Number("long"),
 *         graphicPageCount: Number("long"),
 *         scannedPageCount: Number("long"),
 *         pictureCount: Number("long"),
 *         mediaSeconds: Number("long"),
 *         characterCount: Number("long"),
 *       },
 *     },
 *   ],
 * };
 * const command = new EstimateIngestionCommand(input);
 * const response = await client.send(command);
 * // { // EstimateIngestionOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   documentCount: Number("long"), // required
 * //   pageCount: Number("long"),
 * //   mediaSeconds: Number("long"),
 * //   unknownLengthDocumentCount: Number("long"),
 * //   durationSeconds: { // NumberRange
 * //     low: Number("double"), // required
 * //     high: Number("double"), // required
 * //   },
 * //   cost: { // Cost
 * //     low: Number("double"), // required
 * //     high: Number("double"), // required
 * //     unit: "usd" || "percent_of_plan", // required
 * //   },
 * //   details: "DOCUMENT_VALUE",
 * // };
 *
 * ```
 *
 * @param EstimateIngestionCommandInput - {@link EstimateIngestionCommandInput}
 * @returns {@link EstimateIngestionCommandOutput}
 * @see {@link EstimateIngestionCommandInput} for command's `input` shape.
 * @see {@link EstimateIngestionCommandOutput} for command's `response` shape.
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
 * @example What adding one PDF would take
 * ```javascript
 * //
 * const input = {
 *   documents: [
 *     {
 *       byteSize: 482113,
 *       contentType: "application/pdf",
 *       hints: {
 *         pageCount: 14,
 *         textPageCount: 14
 *       },
 *       name: "leave-policy.pdf"
 *     }
 *   ],
 *   knowledgeBaseId: "KB4T7YQ2WL"
 * };
 * const command = new EstimateIngestionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   cost: {
 *     high: 0.08,
 *     low: 0.05,
 *     unit: "usd"
 *   },
 *   documentCount: 1,
 *   durationSeconds: {
 *     high: 110,
 *     low: 60
 *   },
 *   pageCount: 14
 * }
 * *\/
 * ```
 *
 * @example A knowledge base that does not exist, or that the caller may not see
 * ```javascript
 * //
 * const input = {
 *   documents: [
 *     {
 *       byteSize: 1,
 *       contentType: "application/pdf",
 *       name: "a.pdf"
 *     }
 *   ],
 *   knowledgeBaseId: "KBNOPE0000"
 * };
 * const command = new EstimateIngestionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class EstimateIngestionCommand extends command<EstimateIngestionCommandInput, EstimateIngestionCommandOutput>(
  _ep0,
  _mw0,
  "EstimateIngestion",
  EstimateIngestion$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: EstimateIngestionInput;
      output: EstimateIngestionOutput;
    };
    sdk: {
      input: EstimateIngestionCommandInput;
      output: EstimateIngestionCommandOutput;
    };
  };
}
