// smithy-typescript generated code
import type { CustomFilters } from "@caitlyn-ai/sdk-core";
import type { DocumentType as __DocumentType, StreamingBlobTypes } from "@smithy/types";

import type {
  CaitlynSupportAccess,
  ClearableCostSettingsField,
  ClearableKnowledgeBaseField,
  ClearableWorkspaceField,
  CostDisplay,
  IngestionBatchStatus,
  KnowledgeBaseStatus,
  ModelReasoning,
  OperationKind,
  OperationStatus,
  OperationTargetType,
  PolicyVerdict,
  ReasoningEffort,
  UnattendedRunStatus,
  UploadStatus,
  VoiceQuality,
  WorkspaceRole,
  WorkspaceStatus,
} from "./enums";
import type {
  AnalyticsSettings,
  AnalyticsSettingsChanges,
  Artefact,
  Citation,
  ContextItem,
  Document,
  IngestionBatch,
  IngestionBatchItem,
  IngestionPolicy,
  KnowledgeBase,
  KnowledgeBaseFeatures,
  Message,
  Operation,
  OrganisationSummary,
  RetrievalDefaults,
  RunAttachment,
  TriggerFieldValue,
  TriggerOwner,
  TriggerSchedule,
  TriggerWebhook,
  UnattendedRun,
  UnattendedRunTrigger,
  UploadPolicy,
} from "./models_0";

/**
 * @public
 */
export interface UpdateIngestionBatchItemOutput {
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
   * The item's new ETag.
   * @public
   */
  etag: string;

  /**
   * The item, resolved. It is the whole response body.
   * @public
   */
  item: IngestionBatchItem;
}

/**
 * @public
 */
export interface ListIngestionBatchesInput {
  /**
   * The most batches to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;

  /**
   * The knowledge base whose batches to list.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Only batches with this status.
   * @public
   */
  status?: IngestionBatchStatus | undefined;
}

/**
 * @public
 */
export interface ListIngestionBatchesOutput {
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
   * This page of batches, newest first.
   * @public
   */
  items: IngestionBatch[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface StartIngestionBatchInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch to start.
   * @public
   */
  ingestionBatchId: string;

  /**
   * The batch's ETag, as read after planning. When given, a batch that changed since is
   * refused with 412; when absent, the batch starts as it stands.
   * @public
   */
  ifMatch?: string | undefined;
}

/**
 * @public
 */
export interface StartIngestionBatchOutput {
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
   * The batch's new ETag.
   * @public
   */
  etag: string;

  /**
   * The batch, now `running`.
   * @public
   */
  batch: IngestionBatch;

  /**
   * The policy every item that needs bytes is uploaded with. Absent when no item needs bytes.
   * @public
   */
  uploadPolicy?: UploadPolicy | undefined;
}

/**
 * @public
 */
export interface UpdateIngestionBatchInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch to change.
   * @public
   */
  ingestionBatchId: string;

  /**
   * The batch's current ETag. A stale value is refused with 412. The SDKs will not send a call
   * without it; a raw HTTP request that leaves it out is refused with 428.
   * @public
   */
  ifMatch: string;

  /**
   * The rules that resolve each item's outcome, replacing the batch's.
   * @public
   */
  policy?: IngestionPolicy | undefined;
}

/**
 * @public
 */
export interface UpdateIngestionBatchOutput {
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
   * The batch's new ETag.
   * @public
   */
  etag: string;

  /**
   * The batch, changed. It is the whole response body.
   * @public
   */
  batch: IngestionBatch;
}

/**
 * @public
 */
export interface ListKnowledgeBasesInput {
  /**
   * The most knowledge bases to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;

  /**
   * Only knowledge bases in this state.
   * @public
   */
  status?: KnowledgeBaseStatus | undefined;
}

/**
 * @public
 */
export interface ListKnowledgeBasesOutput {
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
   * This page of knowledge bases.
   * @public
   */
  items: KnowledgeBase[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface CancelOperationInput {
  /**
   * The knowledge base the Operation's work is on.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The Operation to cancel.
   * @public
   */
  operationId: string;
}

/**
 * @public
 */
export interface CancelOperationOutput {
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
   * The Operation as it stands after the request. It is the whole response body.
   * @public
   */
  operation: Operation;
}

/**
 * @public
 */
export interface GetOperationInput {
  /**
   * The knowledge base the Operation's work is on.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The Operation to get.
   * @public
   */
  operationId: string;
}

/**
 * @public
 */
export interface GetOperationOutput {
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
   * The Operation as it stands now. It is the whole response body.
   * @public
   */
  operation: Operation;
}

/**
 * @public
 */
export interface ListOperationsInput {
  /**
   * The most Operations to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;

  /**
   * The knowledge base whose Operations to list.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Only Operations on this kind of thing.
   * @public
   */
  targetType?: OperationTargetType | undefined;

  /**
   * Only Operations on this thing.
   * @public
   */
  targetId?: string | undefined;

  /**
   * Only Operations of this kind.
   * @public
   */
  kind?: OperationKind | undefined;

  /**
   * Only Operations with this status.
   * @public
   */
  status?: OperationStatus | undefined;
}

/**
 * @public
 */
export interface ListOperationsOutput {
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
   * This page of Operations, newest first.
   * @public
   */
  items: Operation[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface WatchOperationInput {
  /**
   * The knowledge base the Operation's work is on.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The Operation to watch.
   * @public
   */
  operationId: string;

  /**
   * The `id` of the last event received. Absent means from the Operation as it is now.
   * @public
   */
  lastEventId?: string | undefined;
}

/**
 * @public
 */
export interface WatchOperationOutput {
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
   * The Operation's changes, as a stream of `OperationEvent` events.
   * @public
   */
  events: StreamingBlobTypes;
}

/**
 * @public
 */
export interface SearchKnowledgeBaseInput {
  /**
   * The knowledge base to search.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * What to search for, in the reader's own words.
   * @public
   */
  q: string;

  /**
   * The most passages to return, from 1 to 50. Defaults to the knowledge base's
   * `retrieval.resultsPerSearch`.
   * @public
   */
  limit?: number | undefined;

  /**
   * The lowest retrieval similarity a passage needs, from 0 to 1, as the knowledge base's
   * `retrieval.minimumMatch`, which is the default. Compared before scores are rescaled.
   * @public
   */
  minimumScore?: number | undefined;

  /**
   * When true, checks the request, filters included, and returns no passages.
   * @public
   */
  validateOnly?: boolean | undefined;

  /**
   * Filters on the knowledge base's metadata fields; GetKnowledgeBaseFilterRules lists them.
   * @public
   */
  filters?: CustomFilters | undefined;
}

/**
 * A passage of a document that matched a search.
 * @public
 */
export interface Passage {
  /**
   * The passage as it was indexed.
   * @public
   */
  text: string;

  /**
   * How well the passage matched, from 0 to 1, rescaled within this response. Not comparable
   * with `minimumScore` or across responses.
   * @public
   */
  score: number;

  /**
   * The document the passage comes from.
   * @public
   */
  document: Document;

  /**
   * The passage's metadata values, keyed by field key: its own value for a passage-level field
   * and its document's for a document-level one. Custom filters name these keys
   * (`filter[metadata.<key>][<operator>]`). Absent when the passage has none.
   * @public
   */
  metadata?: Record<string, __DocumentType> | undefined;

  /**
   * The number of the document version the passage was read from.
   * @public
   */
  documentVersion?: number | undefined;

  /**
   * The headings the passage sits under, outermost first, without the document's title. Empty
   * when it sits under none.
   * @public
   */
  headings: string[];

  /**
   * Where the passage comes from, complete on its own: the document, the page, the words to
   * find and the address to link to.
   * @public
   */
  citation: Citation;
}

/**
 * @public
 */
export interface SearchKnowledgeBaseOutput {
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
   * The passages, best first.
   * @public
   */
  items: Passage[];
}

/**
 * The settings a caller sets on a knowledge base, shared by its create and update.
 * @public
 */
export interface UpdateKnowledgeBaseInput {
  /**
   * The knowledge base's name, 1 to 128 characters.
   * @public
   */
  name?: string | undefined;

  /**
   * What the knowledge base holds, in words for the people who use it.
   * @public
   */
  description?: string | undefined;

  /**
   * What the knowledge base holds, in the words an agent reads to decide when to search it.
   * @public
   */
  agentDescription?: string | undefined;

  /**
   * The search settings an agent uses unless its binding says otherwise.
   * @public
   */
  retrieval?: RetrievalDefaults | undefined;

  /**
   * Optional search and viewing features.
   * @public
   */
  features?: KnowledgeBaseFeatures | undefined;

  /**
   * The knowledge base to change.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The knowledge base's current ETag. A stale value is refused with 412. The SDKs will not
   * send a call without it; a raw HTTP request that leaves it out is refused with 428.
   * @public
   */
  ifMatch: string;

  /**
   * Members to return to their default.
   * @public
   */
  clear?: ClearableKnowledgeBaseField[] | undefined;
}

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
export interface GetOrganisationCostSettingsInput {}

/**
 * How an organisation sees what its AI use costs.
 * @public
 */
export interface OrganisationCostSettings {
  /**
   * The cost settings' ETag, as in the `ETag` header. A caller who may not change the settings is
   * given one that covers `display` only, which `UpdateOrganisationCostSettings` does not accept.
   * @public
   */
  etag: string;

  /**
   * How people in the organisation see what AI use costs, in every workspace.
   * @public
   */
  display: CostDisplay;

  /**
   * What the organisation expects to spend on AI in a month. Usage is shown as a share of it.
   * Absent means Caitlyn's standard plan applies. It is kept while costs are shown another way.
   * Sent only to a caller who may change the cost settings.
   * @public
   */
  monthlyPlanUsd?: number | undefined;

  /**
   * Caitlyn's standard monthly plan, which applies while monthlyPlanUsd is absent. Read-only.
   * Sent only to a caller who may change the cost settings.
   * @public
   */
  standardMonthlyPlanUsd?: number | undefined;
}

/**
 * @public
 */
export interface GetOrganisationCostSettingsOutput {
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
   * The cost settings' ETag; send it as `If-Match` to change them.
   * @public
   */
  etag: string;

  /**
   * How costs are shown, and the monthly plan. It is the whole response body.
   * @public
   */
  costSettings: OrganisationCostSettings;
}

/**
 * @public
 */
export interface UpdateOrganisationCostSettingsInput {
  /**
   * The cost settings' current ETag. A stale value is refused with 412. The SDKs will not send
   * a call without it; a raw HTTP request that leaves it out is refused with 428.
   * @public
   */
  ifMatch: string;

  /**
   * How people in the organisation see what AI use costs from now on, in every workspace.
   * @public
   */
  display?: CostDisplay | undefined;

  /**
   * What the organisation expects to spend on AI in a month. Clear it to use Caitlyn's standard
   * plan. It is kept while costs are shown another way.
   * @public
   */
  monthlyPlanUsd?: number | undefined;

  /**
   * Members to return to their default.
   * @public
   */
  clear?: ClearableCostSettingsField[] | undefined;
}

/**
 * @public
 */
export interface UpdateOrganisationCostSettingsOutput {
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
   * The cost settings' new ETag.
   * @public
   */
  etag: string;

  /**
   * The cost settings, changed. They are the whole response body.
   * @public
   */
  costSettings: OrganisationCostSettings;
}

/**
 * @public
 */
export interface GetOrganisationInput {}

/**
 * A summary of an organisation's Initiatives register.
 * @public
 */
export interface InitiativesRegisterSummary {
  /**
   * The workspaces the register does not govern; every other workspace in the organisation is
   * governed. Empty when it governs them all.
   * @public
   */
  ungovernedWorkspaces: string[];
}

/**
 * A workspace, by its hostname.
 * @public
 */
export interface WorkspaceSummary {
  /**
   * The hostname that names the workspace.
   * @public
   */
  hostname: string;
}

/**
 * An organisation: the customer, which owns one or more workspaces.
 * @public
 */
export interface OrganisationDetails {
  /**
   * The identifier calls about the organisation take.
   * @public
   */
  id: string;

  /**
   * What people see the organisation called.
   * @public
   */
  name: string;

  /**
   * The organisation's primary workspace, where organisation-wide settings are changed.
   * @public
   */
  primaryWorkspace: WorkspaceSummary;

  /**
   * A summary of the organisation's Initiatives register. Present when the register is set up,
   * and only for a caller who can change the workspace.
   * @public
   */
  initiatives?: InitiativesRegisterSummary | undefined;
}

/**
 * @public
 */
export interface GetOrganisationOutput {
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
   * The organisation's name, its primary workspace and its register summary. It is the whole
   * response body.
   * @public
   */
  organisation: OrganisationDetails;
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

/**
 * @public
 */
export interface GetWorkspaceInput {}

/**
 * Caitlyn support settings.
 * @public
 */
export interface CaitlynSupportSettings {
  /**
   * Whether Caitlyn's support staff who sign in to the workspace keep their staff roles there.
   * @public
   */
  access?: CaitlynSupportAccess | undefined;
}

/**
 * The agent a workspace opens with, and its version.
 * @public
 */
export interface DefaultAgent {
  /**
   * The agent; GetAgent reads it.
   * @public
   */
  id: string;

  /**
   * The version: `live`, `draft`, or a version's name or ID.
   * @public
   */
  version: string;
}

/**
 * Origins added to a workspace's content security policy. Each is an origin with no path, and may
 * start its hostname with `*.` to cover its subdomains; anything else is refused with
 * `ORIGIN_NOT_VALID`, except a source the list already holds, which may be sent back as it was read.
 * A read shows the lists in force: a cleared list returns to the platform's, and an empty list adds
 * none. Sending a list stores it as the workspace's own, even one read from the platform; clear it to
 * follow the platform's again.
 * @public
 */
export interface ContentSecuritySettings {
  /**
   * Origins the pages may connect to (`connect-src`).
   * @public
   */
  connectSources?: string[] | undefined;

  /**
   * Origins that may embed the pages in a frame (`frame-ancestors`).
   * @public
   */
  frameAncestors?: string[] | undefined;

  /**
   * Origins the pages may load audio and video from (`media-src`).
   * @public
   */
  mediaSources?: string[] | undefined;

  /**
   * Origins the pages may load scripts from (`script-src`).
   * @public
   */
  scriptSources?: string[] | undefined;
}

/**
 * Where a workspace's pages may be embedded and what they may load.
 * @public
 */
export interface EmbeddingSettings {
  /**
   * The origins whose pages may be shown in a frame when someone opens a citation; each also
   * covers its subdomains. A citation on any other origin opens in a new tab. A bare hostname is
   * taken as `https://`; anything with a path is refused with `ORIGIN_NOT_VALID`. A read shows the
   * list in force: a cleared or empty list returns to the platform's. Sending a list stores it as
   * the workspace's own, even one read from the platform; clear it to follow the platform's again.
   * @public
   */
  citationFrameHosts?: string[] | undefined;

  /**
   * Origins added to the workspace's content security policy, beyond what Caitlyn itself needs.
   * @public
   */
  contentSecurity?: ContentSecuritySettings | undefined;
}

/**
 * The Caitlyn instance a workspace runs on.
 * @public
 */
export interface WorkspaceInstance {
  /**
   * The AWS Region the instance runs in.
   * @public
   */
  region: string;

  /**
   * The Caitlyn release the instance runs.
   * @public
   */
  release: string;
}

/**
 * A workspace: the place people use Caitlyn, named by its hostname.
 * @public
 */
export interface WorkspaceDetails {
  /**
   * The workspace's ETag, as in the `ETag` header.
   * @public
   */
  etag: string;

  /**
   * The hostname that names the workspace.
   * @public
   */
  hostname: string;

  /**
   * Other hostnames that reach the same workspace. Empty when there are none.
   * @public
   */
  additionalHostnames: string[];

  /**
   * The workspace's place in its organisation.
   * @public
   */
  role: WorkspaceRole;

  /**
   * Whether the workspace is ready to use. Open: new values may be added.
   * @public
   */
  status: WorkspaceStatus;

  /**
   * The organisation the workspace belongs to.
   * @public
   */
  organisation: OrganisationSummary;

  /**
   * The Caitlyn instance the workspace runs on.
   * @public
   */
  instance: WorkspaceInstance;

  /**
   * The time zone the workspace's dates are read in, as an IANA name. Absent when none was set.
   * @public
   */
  timeZone?: string | undefined;

  /**
   * The agent people talk to when they open the workspace without choosing one. Absent when there
   * is none.
   * @public
   */
  defaultAgent?: DefaultAgent | undefined;

  /**
   * Whether Caitlyn's support staff who sign in to the workspace keep their staff roles there.
   * Present only for a caller who can change the workspace.
   * @public
   */
  caitlynSupport?: CaitlynSupportSettings | undefined;

  /**
   * Where the workspace's pages may be embedded and what they may load. Present only for a caller
   * who can change the workspace.
   * @public
   */
  embedding?: EmbeddingSettings | undefined;

  /**
   * The workspace's analytics. Present only for a caller who can change the workspace.
   * @public
   */
  analytics?: AnalyticsSettings | undefined;
}

/**
 * @public
 */
export interface GetWorkspaceOutput {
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
   * The workspace's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The workspace's hostnames, organisation, instance and settings. It is the whole response
   * body.
   * @public
   */
  workspace: WorkspaceDetails;
}

/**
 * @public
 */
export interface UpdateWorkspaceInput {
  /**
   * The workspace's current ETag. A stale value is refused with 412. The SDKs will not send a
   * call without it; a raw HTTP request that leaves it out is refused with 428.
   * @public
   */
  ifMatch: string;

  /**
   * The agent people talk to when they open the workspace without choosing one. An agent that
   * is not in this workspace is refused with `AGENT_NOT_FOUND`, and a version it does not have
   * with `AGENT_VERSION_NOT_FOUND`. `live` is taken even before the agent has a live version: it
   * means whichever version is live. Clear it to have no default.
   * @public
   */
  defaultAgent?: DefaultAgent | undefined;

  /**
   * Whether Caitlyn's support staff who sign in to the workspace keep their staff roles there.
   * @public
   */
  caitlynSupport?: CaitlynSupportSettings | undefined;

  /**
   * Where the workspace's pages may be embedded and what they may load.
   * @public
   */
  embedding?: EmbeddingSettings | undefined;

  /**
   * The workspace's analytics.
   * @public
   */
  analytics?: AnalyticsSettingsChanges | undefined;

  /**
   * Members to return to their default, as paths.
   * @public
   */
  clear?: ClearableWorkspaceField[] | undefined;
}

/**
 * @public
 */
export interface UpdateWorkspaceOutput {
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
   * The workspace's new ETag.
   * @public
   */
  etag: string;

  /**
   * The workspace, changed. It is the whole response body.
   * @public
   */
  workspace: WorkspaceDetails;
}
