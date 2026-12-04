// smithy-typescript generated code
import type { DocumentType as __DocumentType, StreamingBlobTypes } from "@smithy/types";

import type {
  ModelReasoning,
  PolicyVerdict,
  ReasoningEffort,
  UnattendedRunStatus,
  UploadStatus,
  VoiceQuality,
} from "./enums";
import type {
  Artefact,
  ContextItem,
  KnowledgeBase,
  Message,
  RunAttachment,
  TriggerFieldValue,
  TriggerOwner,
  TriggerSchedule,
  TriggerWebhook,
  UnattendedRun,
  UnattendedRunTrigger,
} from "./models_0";

/**
 * @public
 */
export interface UpdateKnowledgeBaseOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The knowledge base's new ETag.
   * @public
   */
  etag: string;

  /**
   * The knowledge base, changed. It is the whole response body.
   * @public
   */
  knowledgeBase: KnowledgeBase;
}

/**
 * @public
 */
export interface WatchKnowledgeBaseInput {
  /**
   * The knowledge base to watch.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Only this document's events.
   * @public
   */
  document?: string | undefined;

  /**
   * Only events about this folder and what is in it, for example `/hr/`.
   * @public
   */
  folder?: string | undefined;

  /**
   * Only this ingestion batch's events, and its documents'.
   * @public
   */
  batch?: string | undefined;
}

/**
 * @public
 */
export interface WatchKnowledgeBaseOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The events, as a stream of `KnowledgeBaseEvent` events.
   * @public
   */
  events: StreamingBlobTypes;
}

/**
 * @public
 */
export interface ListGuardrailsInput {
  /**
   * The most guardrails to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * A guardrail an agent version can screen attached documents with.
 * @public
 */
export interface GuardrailSummary {
  /**
   * The guardrail's identifier, as `contentSafety.guardrail` names it.
   * @public
   */
  id: string;

  /**
   * The guardrail's name, as people see it.
   * @public
   */
  name: string;

  /**
   * The guardrail version that screens documents.
   * @public
   */
  version: string;
}

/**
 * @public
 */
export interface ListGuardrailsOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of guardrails.
   * @public
   */
  items: GuardrailSummary[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ListMemoryStoresInput {
  /**
   * The most memory stores to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * A memory store an agent can remember people in.
 * @public
 */
export interface MemoryStoreSummary {
  /**
   * The memory store's identifier, as an agent configuration names it.
   * @public
   */
  id: string;

  /**
   * The memory store's name, as people see it.
   * @public
   */
  name: string;
}

/**
 * @public
 */
export interface ListMemoryStoresOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of memory stores.
   * @public
   */
  items: MemoryStoreSummary[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ListModelsInput {
  /**
   * The most models to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * A model an agent can use, and the settings it accepts.
 * @public
 */
export interface ModelSummary {
  /**
   * The model's identifier, as an agent configuration names it.
   * @public
   */
  id: string;

  /**
   * The model's name, as people see it.
   * @public
   */
  name: string;

  /**
   * Whether the model reasons before it answers, and whether an agent's `reasoning` setting can
   * change that.
   * @public
   */
  reasoning: ModelReasoning;

  /**
   * The reasoning effort levels it offers. Empty when it offers none.
   * @public
   */
  effortLevels?: ReasoningEffort[] | undefined;

  /**
   * Whether it accepts `temperature`.
   * @public
   */
  acceptsTemperature: boolean;

  /**
   * Whether it accepts `topP`.
   * @public
   */
  acceptsTopP: boolean;

  /**
   * Whether it accepts `topK`.
   * @public
   */
  acceptsTopK: boolean;

  /**
   * The most tokens it can write in one answer.
   * @public
   */
  maxOutputTokens: number;
}

/**
 * @public
 */
export interface ListModelsOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of models.
   * @public
   */
  items: ModelSummary[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ListToolsInput {
  /**
   * The most tools to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * One of Caitlyn's own tools.
 * @public
 */
export interface ToolSummary {
  /**
   * The tool's name, as a phase names it.
   * @public
   */
  name: string;

  /**
   * What the tool does, in the words the agent reads unless a phase gives its own.
   * @public
   */
  description: string;
}

/**
 * @public
 */
export interface ListToolsOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of tools.
   * @public
   */
  items: ToolSummary[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ListVoicesInput {
  /**
   * The most voices to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * A cloud voice an agent can speak in.
 * @public
 */
export interface VoiceSummary {
  /**
   * The voice's identifier, as an agent configuration names it.
   * @public
   */
  id: string;

  /**
   * The voice's name, as people see it.
   * @public
   */
  name: string;

  /**
   * The language and accent it speaks, as a BCP 47 tag, for example `en-NZ`.
   * @public
   */
  language: string;

  /**
   * The qualities it comes in.
   * @public
   */
  qualities: VoiceQuality[];
}

/**
 * @public
 */
export interface ListVoicesOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of voices.
   * @public
   */
  items: VoiceSummary[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface CancelUnattendedRunInput {
  /**
   * The run to cancel.
   * @public
   */
  unattendedRunId: string;
}

/**
 * @public
 */
export interface CancelUnattendedRunOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The run as it stands; it ends `cancelled` shortly after. It is the whole response body.
   * @public
   */
  unattendedRun: UnattendedRun;
}

/**
 * @public
 */
export interface DeleteUnattendedRunInput {
  /**
   * The run to delete.
   * @public
   */
  unattendedRunId: string;
}

/**
 * @public
 */
export interface DeleteUnattendedRunOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;
}

/**
 * @public
 */
export interface GetUnattendedRunInput {
  /**
   * The run to get.
   * @public
   */
  unattendedRunId: string;
}

/**
 * @public
 */
export interface GetUnattendedRunOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The run's ETag; send it as `If-Match` to rename it.
   * @public
   */
  etag: string;

  /**
   * The run as it stands now. It is the whole response body.
   * @public
   */
  unattendedRun: UnattendedRun;
}

/**
 * @public
 */
export interface ListUnattendedRunPolicyReviewsInput {
  /**
   * The run whose policy reviews to list.
   * @public
   */
  unattendedRunId: string;

  /**
   * The most policy reviews to return, from 1 to 100. Defaults to 50.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * What a review found for one rule.
 * @public
 */
export interface PolicyFinding {
  /**
   * The rule the finding is about, as `<policy>/<rule>`.
   * @public
   */
  rule: string;

  /**
   * Whether the document met the rule.
   * @public
   */
  verdict: PolicyVerdict;

  /**
   * The finding, in words.
   * @public
   */
  summary?: string | undefined;
}

/**
 * A review of a document against a policy, as a run wrote it: one finding per rule.
 * @public
 */
export interface PolicyReviewSummary {
  /**
   * The review's identifier among the run's policy reviews: the artefact the review was written as.
   * @public
   */
  id: string;

  /**
   * The artefact the review's report is in.
   * @public
   */
  artefactId?: string | undefined;

  /**
   * The review's title.
   * @public
   */
  title?: string | undefined;

  /**
   * What the review found, one entry per rule it judged.
   * @public
   */
  findings: PolicyFinding[];

  /**
   * When the run wrote it.
   * @public
   */
  createdAt: Date;
}

/**
 * @public
 */
export interface ListUnattendedRunPolicyReviewsOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of policy reviews, oldest first.
   * @public
   */
  items: PolicyReviewSummary[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ListUnattendedRunsInput {
  /**
   * Only the runs of this agent.
   * @public
   */
  agentId?: string | undefined;

  /**
   * Only runs with this status.
   * @public
   */
  status?: UnattendedRunStatus | undefined;

  /**
   * Only the runs this trigger started.
   * @public
   */
  triggerId?: string | undefined;

  /**
   * Only the runs that used this version of the agent `agentId` names: a version's ID or name, `draft`,
   * or `live` for the version that is live now. Give it with `agentId`; a version other than
   * live needs its version access grant, as reading the version does. `live` on an agent with
   * no live version is 404 `NO_LIVE_VERSION`.
   * @public
   */
  agentVersion?: string | undefined;

  /**
   * Only the runs a trigger started (`true`), or only those a person or an API client started
   * (`false`). To narrow it to one trigger, give `triggerId` instead.
   * @public
   */
  startedByTrigger?: boolean | undefined;

  /**
   * Only the runs started from this conversation's agent, and their replays: what an app shows
   * beside the conversation. Reading these needs read access to the conversation, not to the
   * runs screen.
   * @public
   */
  hostConversationId?: string | undefined;

  /**
   * Only the runs started again from this run with ReplayUnattendedRun, newest first. Use it to
   * find the run that replaced an interrupted one.
   * @public
   */
  replayedFrom?: string | undefined;

  /**
   * Only runs started at or after this time.
   * @public
   */
  earliestStartedAt?: Date | undefined;

  /**
   * Only runs started before this time.
   * @public
   */
  latestStartedAt?: Date | undefined;

  /**
   * The most runs to return, from 1 to 100. Defaults to 50.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * @public
 */
export interface ListUnattendedRunsOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of runs, newest first.
   * @public
   */
  items: UnattendedRun[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ReplayUnattendedRunInput {
  /**
   * The run to repeat.
   * @public
   */
  unattendedRunId: string;

  /**
   * Makes the request safe to retry: the same key returns the run it started.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The version to run: `live`, `draft`, or a version's ID or name. Absent means the version the
   * earlier run used. Ignored for a run another agent started (one with a `host`): it is started again as
   * that agent started it, for the same conversation.
   * @public
   */
  version?: string | undefined;

  /**
   * Whether the new run sends its version's email when it ends and nobody is watching. Absent:
   * the earlier run's choice.
   * @public
   */
  sendEmail?: boolean | undefined;
}

/**
 * @public
 */
export interface ReplayUnattendedRunOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The new run, as `/api/v3/unattended-runs/\{unattendedRunId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The new run. It is the whole response body.
   * @public
   */
  unattendedRun: UnattendedRun;
}

/**
 * @public
 */
export interface GetUnattendedRunArtefactDownloadInput {
  /**
   * The run that produced the artefact.
   * @public
   */
  unattendedRunId: string;

  /**
   * The artefact to download.
   * @public
   */
  artefactId: string;
}

/**
 * @public
 */
export interface GetUnattendedRunArtefactDownloadOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The address of the bytes. It needs no credential.
   * @public
   */
  url: string;

  /**
   * When the address stops working.
   * @public
   */
  expiresAt: Date;
}

/**
 * @public
 */
export interface ListUnattendedRunArtefactsInput {
  /**
   * The run whose artefacts to list.
   * @public
   */
  unattendedRunId: string;

  /**
   * The most artefacts to return, from 1 to 100. Defaults to 50.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * @public
 */
export interface ListUnattendedRunArtefactsOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of artefacts, oldest first.
   * @public
   */
  items: Artefact[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface GetUnattendedRunAttachmentDownloadInput {
  /**
   * The run the document was attached to.
   * @public
   */
  unattendedRunId: string;

  /**
   * The attachment to download.
   * @public
   */
  attachmentId: string;
}

/**
 * @public
 */
export interface GetUnattendedRunAttachmentDownloadOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The address of the bytes. It needs no credential.
   * @public
   */
  url: string;

  /**
   * When the address stops working.
   * @public
   */
  expiresAt: Date;
}

/**
 * @public
 */
export interface ListUnattendedRunAttachmentsInput {
  /**
   * The run whose attachments to list.
   * @public
   */
  unattendedRunId: string;

  /**
   * The most attachments to return, from 1 to 100. Defaults to 50.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * @public
 */
export interface ListUnattendedRunAttachmentsOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of attachments, in the order they were attached.
   * @public
   */
  items: RunAttachment[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ListUnattendedRunMessagesInput {
  /**
   * The run whose messages to list.
   * @public
   */
  unattendedRunId: string;

  /**
   * The most messages to return, from 1 to 100. Defaults to 50.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * @public
 */
export interface ListUnattendedRunMessagesOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of messages, oldest first.
   * @public
   */
  items: Message[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface UpdateUnattendedRunInput {
  /**
   * The run to rename.
   * @public
   */
  unattendedRunId: string;

  /**
   * The run's current ETag. A stale value is refused with 412; a missing one with 428.
   * @public
   */
  ifMatch: string;

  /**
   * The run's new title.
   * @public
   */
  title: string;
}

/**
 * @public
 */
export interface UpdateUnattendedRunOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The run's new ETag.
   * @public
   */
  etag: string;

  /**
   * The run with its new title. It is the whole response body.
   * @public
   */
  unattendedRun: UnattendedRun;
}

/**
 * @public
 */
export interface WatchUnattendedRunInput {
  /**
   * The run to watch.
   * @public
   */
  unattendedRunId: string;

  /**
   * The `id` of the last event received. Absent means from the run as it stands. A run event's ID
   * (`<answer cursor>.run.<event id>`) resumes the answer from the cursor before its last `.run.`.
   * @public
   */
  lastEventId?: string | undefined;
}

/**
 * @public
 */
export interface WatchUnattendedRunOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The run's events, as a stream of `UnattendedRunEvent` events.
   * @public
   */
  events: StreamingBlobTypes;
}

/**
 * @public
 */
export interface DeleteUnattendedRunTriggerInput {
  /**
   * The trigger to delete.
   * @public
   */
  unattendedRunTriggerId: string;
}

/**
 * @public
 */
export interface DeleteUnattendedRunTriggerOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;
}

/**
 * @public
 */
export interface GetUnattendedRunTriggerInput {
  /**
   * The trigger to get.
   * @public
   */
  unattendedRunTriggerId: string;
}

/**
 * @public
 */
export interface GetUnattendedRunTriggerOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The trigger's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The trigger: its agent, its schedule or webhook address (never its secret), and when it
   * fires next. It is the whole response body.
   * @public
   */
  unattendedRunTrigger: UnattendedRunTrigger;
}

/**
 * @public
 */
export interface ListUnattendedRunTriggersInput {
  /**
   * Only the triggers of this agent.
   * @public
   */
  agentId?: string | undefined;

  /**
   * The most triggers to return, from 1 to 100. Defaults to 50.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;
}

/**
 * @public
 */
export interface ListUnattendedRunTriggersOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * This page of triggers, newest first.
   * @public
   */
  items: UnattendedRunTrigger[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface RotateUnattendedRunTriggerInput {
  /**
   * The webhook trigger whose secret to replace.
   * @public
   */
  unattendedRunTriggerId: string;
}

/**
 * @public
 */
export interface RotateUnattendedRunTriggerOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The trigger's new ETag.
   * @public
   */
  etag: string;

  /**
   * The trigger, with its new secret. It is the whole response body.
   * @public
   */
  unattendedRunTrigger: UnattendedRunTrigger;
}

/**
 * @public
 */
export interface SendUnattendedRunTriggerDeliveryInput {
  /**
   * The trigger the delivery is for.
   * @public
   */
  unattendedRunTriggerId: string;

  /**
   * The delivery's unique identifier. Sent again, it returns the run it started.
   * @public
   */
  webhookId: string;

  /**
   * When the delivery was signed, in seconds since 1970, as Standard Webhooks sends it.
   * @public
   */
  webhookSignedSeconds: string;

  /**
   * The delivery's signatures, as Standard Webhooks describes (`v1,<base64>`, space-separated).
   * @public
   */
  webhookSignature: string;

  /**
   * The delivery's JSON body, added to the run's context.
   * @public
   */
  body?: __DocumentType | undefined;
}

/**
 * @public
 */
export interface SendUnattendedRunTriggerDeliveryOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The run the delivery started. It is the whole response body.
   * @public
   */
  unattendedRun: UnattendedRun;
}

/**
 * @public
 */
export interface UpdateUnattendedRunTriggerInput {
  /**
   * The trigger to change.
   * @public
   */
  unattendedRunTriggerId: string;

  /**
   * The trigger's current ETag. A stale value is refused with 412; a missing one with 428.
   * @public
   */
  ifMatch: string;

  /**
   * The trigger's new name.
   * @public
   */
  title?: string | undefined;

  /**
   * What each run is asked to do from now on.
   * @public
   */
  message?: string | undefined;

  /**
   * Whether each run the trigger starts from now on sends its version's email when it ends and
   * nobody is watching.
   * @public
   */
  sendEmail?: boolean | undefined;

  /**
   * The structured context each run starts with from now on.
   * @public
   */
  context?: ContextItem[] | undefined;

  /**
   * Whether the trigger fires.
   * @public
   */
  enabled?: boolean | undefined;

  /**
   * The new schedule, for a `schedule` trigger.
   * @public
   */
  schedule?: TriggerSchedule | undefined;

  /**
   * The new delivery limit, for a `webhook` trigger.
   * @public
   */
  webhook?: TriggerWebhook | undefined;

  /**
   * The start fields each run begins with. Replaces them all; checked as on create.
   * @public
   */
  fields?: Record<string, TriggerFieldValue> | undefined;

  /**
   * The trigger's new owner: yourself, or another person whose access is within your own.
   * @public
   */
  owner?: TriggerOwner | undefined;
}

/**
 * @public
 */
export interface UpdateUnattendedRunTriggerOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The trigger's new ETag.
   * @public
   */
  etag: string;

  /**
   * The trigger as it now is. It is the whole response body.
   * @public
   */
  unattendedRunTrigger: UnattendedRunTrigger;
}

/**
 * The agent version a run will be started on, for an upload reserved for it.
 * @public
 */
export interface UnattendedRunUploadPurpose {
  /**
   * The agent the run will be of; its attachment settings decide whether the file is accepted.
   * @public
   */
  agentId: string;

  /**
   * The version the run will be started on: `live`, `draft`, or a version's ID or name.
   * @public
   */
  version: string;
}

/**
 * What an upload is for. At most one member is set.
 * @public
 */
export interface UploadPurpose {
  /**
   * True when the file is an agent's avatar picture: a PNG, JPEG or WebP image of at most 1 MB,
   * checked when the upload is reserved. Use the upload as `avatar.mark.pictureUploadId` on
   * CreateAgent or UpdateAgent.
   * @public
   */
  agentAvatar?: boolean | undefined;

  /**
   * The conversation the file will be attached to. The caller must be able to send to it (its
   * update grant, as SendMessage needs); otherwise the call is refused with 404, as for a
   * conversation it may not see. Its agent's attachment settings (whether it takes attachments, how
   * many, how large and which types) are checked before the upload is reserved, and a file they
   * refuse is refused with 400 `ATTACHMENTS_NOT_ACCEPTED` or `VALIDATION_FAILED`.
   * @public
   */
  conversationId?: string | undefined;

  /**
   * The agent version whose unattended run will start with the file: for CreateUnattendedRun's or
   * CreateUnattendedRunTrigger's `attachments`. The caller needs `unattended-runs.create` (otherwise
   * 403) and the agent's read grant and, for a version other than live, its version access
   * (otherwise 404).
   * The version's attachment settings are checked before the upload is reserved, as for a
   * conversation.
   * @public
   */
  unattendedRun?: UnattendedRunUploadPurpose | undefined;
}

/**
 * @public
 */
export interface CreateUploadInput {
  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The file's name on the caller's machine.
   * @public
   */
  fileName: string;

  /**
   * The file's media type.
   * @public
   */
  contentType: string;

  /**
   * The file's size in bytes, at most 2 GB (2,147,483,648 bytes). A larger file is refused
   * with 413 `PAYLOAD_TOO_LARGE`.
   * @public
   */
  byteSize: number;

  /**
   * The base64-encoded SHA-256 of the file's bytes. The upload URL accepts only these bytes.
   * @public
   */
  sha256: string;

  /**
   * What the upload is for, when that decides whether it is accepted. Absent means a document.
   * @public
   */
  purpose?: UploadPurpose | undefined;

  /**
   * How long the upload URL works: from a minute to an hour, and 15 minutes when absent. A short
   * lifetime lets a test reach an expired upload within seconds.
   * @public
   */
  expiresInSeconds?: number | undefined;
}

/**
 * @public
 */
export interface CreateUploadOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The upload, as `/api/v3/uploads/\{uploadId\}`: read its status with GetUpload.
   * @public
   */
  location?: string | undefined;

  /**
   * The upload's identifier, passed to the operation that uses it.
   * @public
   */
  id: string;

  /**
   * Where to send the bytes. Expires at `expiresAt`.
   * @public
   */
  uploadUrl: string;

  /**
   * The HTTP method to send the bytes with, usually `PUT`.
   * @public
   */
  uploadMethod: string;

  /**
   * Headers that must be sent with the bytes, exactly as given.
   * @public
   */
  requiredHeaders: Record<string, string>;

  /**
   * When the upload URL stops working.
   * @public
   */
  expiresAt: Date;

  /**
   * Where the upload is in its lifecycle.
   * @public
   */
  status: UploadStatus;
}

/**
 * @public
 */
export interface GetUploadInput {
  /**
   * The upload to read.
   * @public
   */
  uploadId: string;
}

/**
 * A short-lived slot for the bytes of one file.
 * @public
 */
export interface Upload {
  /**
   * The identifier the operation that uses the upload takes, for example CreateDocument's
   * `uploadId`.
   * @public
   */
  id: string;

  /**
   * Where the upload is in its lifecycle.
   * @public
   */
  status: UploadStatus;

  /**
   * When the upload URL stops working.
   * @public
   */
  expiresAt: Date;
}

/**
 * @public
 */
export interface GetUploadOutput {
  /**
   * The identifier support uses to find this request. The same value is in every error body;
   * quote it to support.
   * @public
   */
  requestId?: string | undefined;

  /**
   * The server's model version, for example `5.120.0`. The SDKs keep the latest value they have
   * seen and refuse to call operations or send members newer than it.
   * @public
   */
  apiVersion?: string | undefined;

  /**
   * The upload, with its status. It is the whole response body.
   * @public
   */
  upload: Upload;
}
