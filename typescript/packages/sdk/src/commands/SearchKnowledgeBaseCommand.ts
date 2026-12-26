// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { SearchKnowledgeBaseInput, SearchKnowledgeBaseOutput } from "../models/models_1";
import { SearchKnowledgeBase$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link SearchKnowledgeBaseCommand}.
 */
export interface SearchKnowledgeBaseCommandInput extends SearchKnowledgeBaseInput {}
/**
 * @public
 *
 * The output of {@link SearchKnowledgeBaseCommand}.
 */
export interface SearchKnowledgeBaseCommandOutput extends SearchKnowledgeBaseOutput, __MetadataBearer {}

/**
 * Searches one knowledge base and returns its best matching passages.
 *
 * Filters name the knowledge base's metadata fields as `filter[metadata.<key>][<operator>]`, and
 * GetKnowledgeBaseFilterRules lists the fields and operators it accepts. Filters combine with AND.
 * A field the knowledge base doesn't have or doesn't filter on, or an operator its type doesn't
 * take, is refused with 400 `UNKNOWN_FILTER`, and a value that doesn't fit the field with 400
 * `INVALID_FILTER_VALUE`, one field error for each refused filter; none is dropped. A Yes/No field's
 * `eq` `false` also matches documents with no value. Language is not a filter.
 *
 * With `validateOnly`, the request is checked, filters included, and answers 200 with no passages
 * or the 400 it would give. A knowledge base that is still being set up answers with no passages.
 * Passages from documents the caller can't open are left out, and not counted. Not a list: there
 * are no further pages.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, SearchKnowledgeBaseCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, SearchKnowledgeBaseCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // SearchKnowledgeBaseInput
 *   knowledgeBaseId: "STRING_VALUE", // required
 *   q: "STRING_VALUE", // required
 *   limit: Number("int"),
 *   minimumScore: Number("float"),
 *   validateOnly: true || false,
 *   filters: { // CustomFilterParams
 *     "<keys>": "STRING_VALUE",
 *   },
 * };
 * const command = new SearchKnowledgeBaseCommand(input);
 * const response = await client.send(command);
 * // { // SearchKnowledgeBaseOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   items: [ // PassageList // required
 * //     { // Passage
 * //       text: "STRING_VALUE", // required
 * //       score: Number("float"), // required
 * //       document: { // Document
 * //         id: "STRING_VALUE", // required
 * //         knowledgeBaseId: "STRING_VALUE", // required
 * //         name: "STRING_VALUE", // required
 * //         folder: "STRING_VALUE", // required
 * //         status: "pending" || "processing" || "indexed" || "partially_indexed" || "failed" || "deleting", // required
 * //         stage: "STRING_VALUE",
 * //         contentType: "STRING_VALUE",
 * //         byteSize: Number("long"),
 * //         sha256: "STRING_VALUE",
 * //         version: Number("int"),
 * //         versionCount: Number("int"),
 * //         latestVersion: { // LatestVersion
 * //           number: Number("int"), // required
 * //           processingStatus: "pending" || "processing" || "indexed" || "partially_indexed" || "failed" || "deleting", // required
 * //           stage: "STRING_VALUE",
 * //           failure: { // DocumentFailure
 * //             code: "file_unreadable" || "processing_interrupted" || "processing_failed" || "cancelled", // required
 * //             message: "STRING_VALUE", // required
 * //           },
 * //           createdAt: new Date("TIMESTAMP"), // required
 * //         },
 * //         sourceUrl: "STRING_VALUE",
 * //         externalId: "STRING_VALUE",
 * //         metadata: { // DocumentMetadata
 * //           "<keys>": "DOCUMENT_VALUE",
 * //         },
 * //         extraMetadata: { // ExtraMetadata
 * //           "<keys>": "DOCUMENT_VALUE",
 * //         },
 * //         readers: { // Readers
 * //           kind: "inherit" || "public" || "everyone" || "specific", // required
 * //           roles: [ // RoleIdList
 * //             "STRING_VALUE",
 * //           ],
 * //           people: [ // UserIdList
 * //             "STRING_VALUE",
 * //           ],
 * //         },
 * //         inheritedFrom: "STRING_VALUE",
 * //         outOfDate: true || false,
 * //         pageCount: Number("int"),
 * //         durationSeconds: Number("double"),
 * //         processing: { // DocumentProcessing
 * //           kind: "ingest" || "fill_in" || "reprocess" || "reembed", // required
 * //           stage: "pages" || "content" || "pictures" || "transcript" || "frames" || "metadata" || "seams" || "segments" || "passages" || "chunks" || "index" || "document" || "reembed",
 * //           percent: Number("int"), // required
 * //           eta: { // Eta
 * //             seconds: { // NumberRange
 * //               low: Number("double"), // required
 * //               high: Number("double"), // required
 * //             },
 * //           },
 * //           estimate: { // ProcessingEstimate
 * //             durationSeconds: {
 * //               low: Number("double"), // required
 * //               high: Number("double"), // required
 * //             },
 * //             cost: { // Cost
 * //               low: Number("double"), // required
 * //               high: Number("double"), // required
 * //               unit: "usd" || "percent_of_plan", // required
 * //             },
 * //             refined: true || false, // required
 * //           },
 * //           startedAt: new Date("TIMESTAMP"), // required
 * //           updatedAt: new Date("TIMESTAMP"), // required
 * //         },
 * //         createdAt: new Date("TIMESTAMP"), // required
 * //         updatedAt: new Date("TIMESTAMP"), // required
 * //         partialFailures: [ // PartialFailureList
 * //           { // PartialFailure
 * //             targetId: "STRING_VALUE",
 * //             code: "STRING_VALUE", // required
 * //             detail: "STRING_VALUE",
 * //           },
 * //         ],
 * //         failure: {
 * //           code: "file_unreadable" || "processing_interrupted" || "processing_failed" || "cancelled", // required
 * //           message: "STRING_VALUE", // required
 * //         },
 * //         etag: "STRING_VALUE", // required
 * //       },
 * //       metadata: {
 * //         "<keys>": "DOCUMENT_VALUE",
 * //       },
 * //       documentVersion: Number("int"),
 * //       headings: [ // HeadingList // required
 * //         "STRING_VALUE",
 * //       ],
 * //       citation: { // Citation
 * //         number: Number("int"), // required
 * //         documentId: "STRING_VALUE",
 * //         knowledgeBaseId: "STRING_VALUE",
 * //         documentName: "STRING_VALUE",
 * //         pageNumber: Number("int"),
 * //         message: { // CitedMessage
 * //           conversationId: "STRING_VALUE", // required
 * //           messageId: "STRING_VALUE", // required
 * //         },
 * //         anchor: "STRING_VALUE",
 * //         quote: { // CitationQuote
 * //           exact: "STRING_VALUE", // required
 * //           prefix: "STRING_VALUE",
 * //           suffix: "STRING_VALUE",
 * //         },
 * //         sourceUrl: "STRING_VALUE",
 * //       },
 * //     },
 * //   ],
 * // };
 *
 * ```
 *
 * @param SearchKnowledgeBaseCommandInput - {@link SearchKnowledgeBaseCommandInput}
 * @returns {@link SearchKnowledgeBaseCommandOutput}
 * @see {@link SearchKnowledgeBaseCommandInput} for command's `input` shape.
 * @see {@link SearchKnowledgeBaseCommandOutput} for command's `response` shape.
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
 * @example Search for guide pages about uploads
 * ```javascript
 * //
 * const input = {
 *   filters: {
 *     filter[metadata.pageType][eq]: "guide"
 *   },
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   limit: 1,
 *   q: "upload a large file"
 * };
 * const command = new SearchKnowledgeBaseCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   items: [
 *     {
 *       citation: {
 *         anchor: "large-files",
 *         documentId: "doc-3b7f9e21",
 *         documentName: "uploads.md",
 *         knowledgeBaseId: "KB4T7YQ2WL",
 *         number: 1,
 *         quote: {
 *           exact: "Files over 100 MB upload in parts",
 *           suffix: "Start the upload"
 *         },
 *         sourceUrl: "https://docs.example.com/guides/uploads"
 *       },
 *       document: {
 *         createdAt: "2026-11-10T01:02:03.000Z",
 *         etag: `"3"`,
 *         folder: "/guides/",
 *         id: "doc-3b7f9e21",
 *         knowledgeBaseId: "KB4T7YQ2WL",
 *         metadata: {
 *           pageType: "guide"
 *         },
 *         name: "uploads.md",
 *         sourceUrl: "https://docs.example.com/guides/uploads",
 *         status: "indexed",
 *         updatedAt: "2026-11-16T01:02:03.000Z"
 *       },
 *       documentVersion: 3,
 *       headings: [
 *         "Uploads",
 *         "Large files"
 *       ],
 *       metadata: {
 *         pageType: "guide"
 *       },
 *       score: 1,
 *       text: "Files over 100 MB upload in parts. Start the upload, send each part, then finish it."
 *     }
 *   ]
 * }
 * *\/
 * ```
 *
 * @example A filter on a field the knowledge base doesn't have
 * ```javascript
 * //
 * const input = {
 *   filters: {
 *     filter[metadata.pagetype][eq]: "guide"
 *   },
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   q: "refunds"
 * };
 * const command = new SearchKnowledgeBaseCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example A filter value that doesn't fit its field
 * ```javascript
 * //
 * const input = {
 *   filters: {
 *     filter[metadata.pageType][eq]: "tutorial"
 *   },
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   q: "refunds"
 * };
 * const command = new SearchKnowledgeBaseCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example A caller that may not read documents
 * ```javascript
 * //
 * const input = {
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   q: "refunds"
 * };
 * const command = new SearchKnowledgeBaseCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example A knowledge base that does not exist, or that the caller may not see
 * ```javascript
 * //
 * const input = {
 *   knowledgeBaseId: "KB0000000000",
 *   q: "refunds"
 * };
 * const command = new SearchKnowledgeBaseCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example Too many searches in a minute
 * ```javascript
 * //
 * const input = {
 *   knowledgeBaseId: "KB4T7YQ2WL",
 *   q: "refunds"
 * };
 * const command = new SearchKnowledgeBaseCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class SearchKnowledgeBaseCommand extends command<SearchKnowledgeBaseCommandInput, SearchKnowledgeBaseCommandOutput>(
  _ep0,
  _mw0,
  "SearchKnowledgeBase",
  SearchKnowledgeBase$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: SearchKnowledgeBaseInput;
      output: SearchKnowledgeBaseOutput;
    };
    sdk: {
      input: SearchKnowledgeBaseCommandInput;
      output: SearchKnowledgeBaseCommandOutput;
    };
  };
}
