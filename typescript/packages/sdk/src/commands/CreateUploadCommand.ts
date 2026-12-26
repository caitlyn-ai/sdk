// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { CreateUploadInput, CreateUploadOutput } from "../models/models_1";
import { CreateUpload$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link CreateUploadCommand}.
 */
export interface CreateUploadCommandInput extends CreateUploadInput {}
/**
 * @public
 *
 * The output of {@link CreateUploadCommand}.
 */
export interface CreateUploadCommandOutput extends CreateUploadOutput, __MetadataBearer {}

/**
 * Reserves a short-lived slot for a file's bytes and returns a presigned URL bound to their
 * checksum.
 *
 * Send the bytes with `uploadMethod` to `uploadUrl`, with every header in `requiredHeaders`,
 * before `expiresAt`; then pass the upload's `id` to the operation that uses it. Files can be at
 * most 2 GB. For an attachment, name the conversation in `purpose`: the conversation's attachment
 * settings are checked here, before the bytes travel. The SDKs' `core.uploads.send(file)` does all of
 * this, and their document and attachment helpers call it for you. Many files at once go through an
 * ingestion batch instead, which signs one upload policy for them all.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, CreateUploadCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, CreateUploadCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // CreateUploadInput
 *   idempotencyKey: "STRING_VALUE",
 *   fileName: "STRING_VALUE", // required
 *   contentType: "STRING_VALUE", // required
 *   byteSize: Number("long"), // required
 *   sha256: "STRING_VALUE", // required
 *   purpose: { // UploadPurpose
 *     agentAvatar: true || false,
 *     conversationId: "STRING_VALUE",
 *     unattendedRun: { // UnattendedRunUploadPurpose
 *       agentId: "STRING_VALUE", // required
 *       version: "STRING_VALUE", // required
 *     },
 *   },
 *   expiresInSeconds: Number("int"),
 * };
 * const command = new CreateUploadCommand(input);
 * const response = await client.send(command);
 * // { // CreateUploadOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   location: "STRING_VALUE",
 * //   id: "STRING_VALUE", // required
 * //   uploadUrl: "STRING_VALUE", // required
 * //   uploadMethod: "STRING_VALUE", // required
 * //   requiredHeaders: { // HeaderMap // required
 * //     "<keys>": "STRING_VALUE",
 * //   },
 * //   expiresAt: new Date("TIMESTAMP"), // required
 * //   status: "awaiting_bytes" || "received" || "consumed" || "expired", // required
 * // };
 *
 * ```
 *
 * @param CreateUploadCommandInput - {@link CreateUploadCommandInput}
 * @returns {@link CreateUploadCommandOutput}
 * @see {@link CreateUploadCommandInput} for command's `input` shape.
 * @see {@link CreateUploadCommandOutput} for command's `response` shape.
 * @see {@link CaitlynClientResolvedConfig | config} for CaitlynClient's `config` shape.
 *
 * @throws {@link ConflictError} (client fault)
 *  The resource's state does not allow the request, a unique name is taken, or a request with the
 * same idempotency key is still in progress. An agent version that live points at, or that a share
 * link, a domain or a live avatar uses (`VERSION_IN_USE`), cannot be deleted or archived, and one an
 * unattended run trigger uses cannot be deleted (`VERSION_IN_USE`); one that
 * live history names (`VERSION_IN_HISTORY`) or that has been published (`VERSION_PUBLISHED`) cannot
 * be deleted or edited; an archived version cannot be published until it is restored
 * (`VERSION_ARCHIVED`); and a version that has never been published cannot be archived
 * (`VERSION_NOT_PUBLISHED`). A
 * document still being ingested takes no new version (`DOCUMENT_INGESTION_IN_PROGRESS`), and an
 * ingestion batch with unresolved items cannot start (`INGESTION_BATCH_UNRESOLVED`).
 * `TARGET_IN_USE` refuses a write to a path an ingestion batch has reserved for a new document
 * (CreateDocument, or UpdateDocument renaming or moving a document onto it) while the batch holds
 * the path; once the batch's reservation has lapsed, the path is free and the write goes ahead. It
 * is also an ingestion batch item's failure when the document its plan found changed, or something
 * else took it, before the batch could act on it. `DOCUMENT_INGESTION_IN_PROGRESS` and
 * `TARGET_IN_USE` answers carry `Retry-After`: for `TARGET_IN_USE`, the seconds left on the batch's
 * reservation. A document whose versions are not numbered yet cannot have one deleted by number
 * (`VERSIONS_NOT_NUMBERED`). A trigger that cannot start a run now refuses its delivery, and a change
 * that resumes it, with `TRIGGER_CANNOT_START`: its client was revoked, or the authority it was set up
 * with can no longer start these runs (and the trigger is paused); the detail says which.
 * An unattended run that has been reported `interrupted` but whose server came back and is still
 * writing to it cannot be deleted until it stops (`RUN_STILL_WRITING`).
 *
 * @throws {@link PayloadTooLargeError} (client fault)
 *  The body, a file or the send `context` is over its documented limit.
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
 * @example Reserve an upload for a PDF
 * ```javascript
 * //
 * const input = {
 *   byteSize: 482113,
 *   contentType: "application/pdf",
 *   fileName: "leave-policy.pdf",
 *   idempotencyKey: "9b1d4e2a-7c3f-4a8e-b5d6-0e1f2a3b4c5d",
 *   sha256: "n4bQgYhMfWWaL+qgxVrQFaO/TxsrC4Is0V1sFbDwCgg="
 * };
 * const command = new CreateUploadCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   expiresAt: "2026-11-10T01:17:03.000Z",
 *   id: "0193a6f2-1111-7a2b-8c3d-4e5f60718293",
 *   location: "/api/v3/uploads/0193a6f2-1111-7a2b-8c3d-4e5f60718293",
 *   requiredHeaders: {
 *     Content-Type: "application/pdf",
 *     x-amz-checksum-sha256: "n4bQgYhMfWWaL+qgxVrQFaO/TxsrC4Is0V1sFbDwCgg="
 *   },
 *   status: "awaiting_bytes",
 *   uploadMethod: "PUT",
 *   uploadUrl: "https://uploads.example.com/0193a6f2-1111-7a2b-8c3d-4e5f60718293?signature=abc"
 * }
 * *\/
 * ```
 *
 * @example A file over the size limit
 * ```javascript
 * //
 * const input = {
 *   byteSize: 9000000000,
 *   contentType: "application/zip",
 *   fileName: "archive.zip",
 *   sha256: "n4bQgYhMfWWaL+qgxVrQFaO/TxsrC4Is0V1sFbDwCgg="
 * };
 * const command = new CreateUploadCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example An attachment for a conversation whose agent takes none
 * ```javascript
 * //
 * const input = {
 *   byteSize: 482113,
 *   contentType: "application/pdf",
 *   fileName: "q3.pdf",
 *   purpose: {
 *     conversationId: "0193a6f2-7c4e-7b1a-9d2e-3f5a8c1b0e47"
 *   },
 *   sha256: "n4bQgYhMfWWaL+qgxVrQFaO/TxsrC4Is0V1sFbDwCgg="
 * };
 * const command = new CreateUploadCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class CreateUploadCommand extends command<CreateUploadCommandInput, CreateUploadCommandOutput>(
  _ep0,
  _mw0,
  "CreateUpload",
  CreateUpload$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: CreateUploadInput;
      output: CreateUploadOutput;
    };
    sdk: {
      input: CreateUploadCommandInput;
      output: CreateUploadCommandOutput;
    };
  };
}
