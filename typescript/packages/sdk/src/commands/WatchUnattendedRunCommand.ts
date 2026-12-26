// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer, StreamingBlobPayloadOutputTypes } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { WatchUnattendedRunInput, WatchUnattendedRunOutput } from "../models/models_1";
import { WatchUnattendedRun$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link WatchUnattendedRunCommand}.
 */
export interface WatchUnattendedRunCommandInput extends WatchUnattendedRunInput {}
/**
 * @public
 *
 * The output of {@link WatchUnattendedRunCommand}.
 */
export interface WatchUnattendedRunCommandOutput extends Omit<WatchUnattendedRunOutput, "events">, __MetadataBearer {
  events: StreamingBlobPayloadOutputTypes;
}

/**
 * Watches an unattended run: how it stands, the answer being written, and each change of status,
 * until the run ends.
 *
 * Every connection starts with `snapshot`: the run as it stands, with no event ID, so it never moves
 * the caller's cursor. While the run is writing an answer, the answer's events follow, with the IDs a
 * conversation's watch gives them, so a reconnect with `Last-Event-ID` carries on without repeating
 * text; an answer too long to replay is sent as `stream.reset`, and read with
 * ListUnattendedRunMessages. Each change of status is `unattended_run.status_changed`, carrying the
 * whole run. Once the run has ended, `unattended_run.ended` carries the finished run and the stream
 * ends; a run that had already ended gets it straight after the snapshot.
 *
 * Every run event (`unattended_run.status_changed`, `unattended_run.progress_changed`,
 * `unattended_run.ended`) carries an event ID of its own, `<answer cursor>.run.<event id>`: the ID of
 * the last answer event before it, then a UUID version 7 unique across connections. Before any answer
 * event the ID is `run.<event id>`. The run events need IDs because under the SSE standard (WHATWG,
 * "last event ID buffer") an event with no `id:` is reported with the previous event's ID, so a client
 * that drops repeated IDs would drop a run event sent after an answer event. A `Last-Event-ID` holding
 * a run event's ID resumes the answer from the cursor before its last `.run.`; an empty cursor is the
 * same as none. Run events are never replayed: each connection's snapshot carries the run as it
 * stands, its progress included.
 *
 * A watch counts as its caller being there, so the run's email is not sent to them, only when the
 * caller is one of the people the run is for (the host conversation's owner, and whoever replayed the
 * run from it), signed in and watching through that conversation. Each counts only for themselves.
 * Anyone else the conversation is shared with may watch, but does not count.
 *
 * A failed run ends the stream with `unattended_run.ended` like any other: its `failure` says why. The
 * stream never sends `message.failed`, so a run that failed is data, not an error. The SDKs' `run.wait()`
 * is built on this watch, and returns the run whatever its status.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, WatchUnattendedRunCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, WatchUnattendedRunCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // WatchUnattendedRunInput
 *   unattendedRunId: "STRING_VALUE", // required
 *   lastEventId: "STRING_VALUE",
 * };
 * const command = new WatchUnattendedRunCommand(input);
 * const response = await client.send(command);
 * // consume or destroy the stream to free the socket.
 * const bytes = await response.events.transformToByteArray();
 * // const str = await response.events.transformToString();
 * // response.events.destroy(); // only applicable to Node.js Readable streams.
 *
 * // { // WatchUnattendedRunOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   events: "<SdkStream>", // see \@smithy/types -> StreamingBlobPayloadOutputTypes // required
 * // };
 *
 * ```
 *
 * @param WatchUnattendedRunCommandInput - {@link WatchUnattendedRunCommandInput}
 * @returns {@link WatchUnattendedRunCommandOutput}
 * @see {@link WatchUnattendedRunCommandInput} for command's `input` shape.
 * @see {@link WatchUnattendedRunCommandOutput} for command's `response` shape.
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
 * @example Follow a run until it ends
 * ```javascript
 * // The events arrive as a stream; the example shows only the request.
 * const input = {
 *   unattendedRunId: "0193a6f2-9b1c-7d2e-8f30-415263748596"
 * };
 * const command = new WatchUnattendedRunCommand(input);
 * const response = await client.send(command);
 * // consume or destroy the stream to free the socket.
 * const bytes = await response.events.transformToByteArray();
 * // const str = await response.events.transformToString();
 * // response.events.destroy(); // only applicable to Node.js Readable streams.
 *
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example A run that does not exist, or that the caller may not see
 * ```javascript
 * //
 * const input = {
 *   unattendedRunId: "0193a6f2-0000-7000-8000-000000000000"
 * };
 * const command = new WatchUnattendedRunCommand(input);
 * const response = await client.send(command);
 * // consume or destroy the stream to free the socket.
 * const bytes = await response.events.transformToByteArray();
 * // const str = await response.events.transformToString();
 * // response.events.destroy(); // only applicable to Node.js Readable streams.
 *
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class WatchUnattendedRunCommand extends command<WatchUnattendedRunCommandInput, WatchUnattendedRunCommandOutput>(
  _ep0,
  _mw0,
  "WatchUnattendedRun",
  WatchUnattendedRun$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: WatchUnattendedRunInput;
      output: WatchUnattendedRunOutput;
    };
    sdk: {
      input: WatchUnattendedRunCommandInput;
      output: WatchUnattendedRunCommandOutput;
    };
  };
}
