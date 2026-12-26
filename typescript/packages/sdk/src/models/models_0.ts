// smithy-typescript generated code
import type { DocumentType as __DocumentType, StreamingBlobTypes } from "@smithy/types";

import type {
  AccessAction,
  AgentIconName,
  AttributionCheckMode,
  AvatarColour,
  ClearableAgentField,
  ClearableDocumentField,
  ClearableDraftField,
  ConflictRule,
  ConversationSharing,
  ConversationStatus,
  CostUnit,
  CredentialKind,
  DocumentDeleteStatus,
  DocumentFailureCode,
  DocumentStatus,
  DocumentVersionStatus,
  EmailBlockKind,
  EngineInput,
  FieldLevel,
  FieldSourceKind,
  FieldType,
  FilterOperator,
  FilterValueFormat,
  HistoryChangeKind,
  IngestionBatchFailureCode,
  IngestionBatchStatus,
  IngestionItemAction,
  IngestionItemOutcome,
  IngestionItemReason,
  IngestionItemResolution,
  IngestionItemStatus,
  InputAnswerAction,
  InputRequestStatus,
  ItemCreateStatus,
  KnowledgeBaseStatus,
  LiveAvatarProvider,
  MessageRole,
  MovedRule,
  OperationKind,
  OperationStatus,
  OperationTargetType,
  PartialDates,
  PhaseEndType,
  PhaseFieldKind,
  PhaseFieldType,
  PhaseKind,
  ProcessingKind,
  ProcessingStep,
  ProgressUnit,
  ReadersKind,
  ReasoningEffort,
  RecipientAddressesWhen,
  RemoveRule,
  ResultEvaluationMethod,
  SearchMode,
  SearchType,
  SpeechToTextProvider,
  StartMode,
  ToolArgumentsOmission,
  ToolResultOmission,
  ToolStatus,
  ToolUse,
  TransitionKind,
  TransitionMatchSource,
  UnattendedProgressSource,
  UnattendedRunEmailValue,
  UnattendedRunFailureCode,
  UnattendedRunStarterType,
  UnattendedRunStatus,
  UnattendedRunTriggerKind,
  UnattendedRunTriggerPausedReason,
  UnchangedRule,
  UploadCompletionStatus,
  VersionResult,
  VersionSource,
  VersionStatus,
  VoiceProvider,
  VoiceQuality,
} from "./enums";

/**
 * Who may read a folder's or a document's contents.
 * @public
 */
export interface Readers {
  /**
   * How the readers are decided. With `specific`, `roles` and `people` say who.
   * @public
   */
  kind: ReadersKind;

  /**
   * For `specific`: the roles that may read it.
   * @public
   */
  roles?: string[] | undefined;

  /**
   * For `specific`: the people who may read it.
   * @public
   */
  people?: string[] | undefined;
}

/**
 * What one role may do with a knowledge base.
 * @public
 */
export interface RoleAccess {
  /**
   * The role this grant is for.
   * @public
   */
  roleId: string;

  /**
   * The role's name, as people see it. Returned; ignored when sent.
   * @public
   */
  name?: string | undefined;

  /**
   * What the role may do with the knowledge base.
   * @public
   */
  can: AccessAction[];
}

/**
 * Who may use a knowledge base, or who may read a folder or a document in it.
 * @public
 */
export interface Access {
  /**
   * For the knowledge base: each role's grants. A role left out has none.
   * @public
   */
  roles?: RoleAccess[] | undefined;

  /**
   * For a folder or a document: who may read it.
   * @public
   */
  readers?: Readers | undefined;

  /**
   * The access's ETag; send it as `If-Match` to set it.
   * @public
   */
  etag: string;

  /**
   * For a folder or a document whose readers are inherited: the folder they come from.
   * @public
   */
  inheritedFrom?: string | undefined;
}

/**
 * @public
 */
export interface GetAccessInput {
  /**
   * The knowledge base whose access is read, or that holds the folder or document.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * A folder in it, for example `/hr/investigations/`. Filled from `kb.folders(path)`.
   * @public
   */
  folder?: string | undefined;

  /**
   * A document in it. Filled from `kb.documents(id)`.
   * @public
   */
  document?: string | undefined;
}

/**
 * @public
 */
export interface GetAccessOutput {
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
   * The access's ETag; send it as `If-Match` to set it.
   * @public
   */
  etag: string;

  /**
   * The access as it stands now. It is the whole response body.
   * @public
   */
  access: Access;
}

/**
 * One problem with one request member, query parameter or header.
 * @public
 */
export interface FieldError {
  /**
   * A JSON Pointer (RFC 6901) into the request body, for example `/context/0/label`. Absent when
   * the problem is with a query parameter or header.
   * @public
   */
  pointer?: string | undefined;

  /**
   * The query parameter or header at fault, for example `filter[staus][eq]`. Absent when the
   * problem is in the body.
   * @public
   */
  parameter?: string | undefined;

  /**
   * The code for this field's problem, from the same catalogue as the response's own code.
   * @public
   */
  code: string;

  /**
   * What is wrong with the field, written for the integrator.
   * @public
   */
  detail?: string | undefined;
}

/**
 * @public
 */
export interface PutAccessInput {
  /**
   * For the knowledge base: each role's grants. A role left out has none.
   * @public
   */
  roles?: RoleAccess[] | undefined;

  /**
   * For a folder or a document: who may read it.
   * @public
   */
  readers?: Readers | undefined;

  /**
   * The knowledge base whose access is set, or that holds the folder or document.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * A folder in it. Filled from `kb.folders(path)`.
   * @public
   */
  folder?: string | undefined;

  /**
   * A document in it. Filled from `kb.documents(id)`.
   * @public
   */
  document?: string | undefined;

  /**
   * The access's ETag. When given, access that changed since is refused with 412; when absent,
   * the write is unconditional.
   * @public
   */
  ifMatch?: string | undefined;
}

/**
 * @public
 */
export interface PutAccessOutput {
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
   * The access's new ETag.
   * @public
   */
  etag: string;

  /**
   * The access, set. It is the whole response body.
   * @public
   */
  access: Access;
}

/**
 * A person or an API client that made a change.
 * @public
 */
export interface Actor {
  /**
   * The person, when a person made the change.
   * @public
   */
  userId?: string | undefined;

  /**
   * The API client, when one made the change or a person made it through one.
   * @public
   */
  apiClientId?: string | undefined;

  /**
   * The person's or API client's name, as people saw it when the change was made.
   * @public
   */
  displayName: string;
}

/**
 * What an agent's avatar shows. Exactly one member is present.
 * @public
 */
export interface AgentMark {
  /**
   * A named icon from the platform's set.
   * @public
   */
  icon?: AgentIconName | undefined;

  /**
   * The uploaded picture's address, to show as an image. It may stop working after a time; read the
   * agent again for a fresh one.
   * @public
   */
  pictureUrl?: string | undefined;
}

/**
 * How an agent looks.
 * @public
 */
export interface AgentAvatar {
  /**
   * The colour behind the avatar's icon, picture or initials.
   * @public
   */
  colour?: AvatarColour | undefined;

  /**
   * What the avatar shows: a named icon, or a picture. Absent shows the agent's initials.
   * @public
   */
  mark?: AgentMark | undefined;
}

/**
 * An agent: its name, description, avatar and which version is live.
 * @public
 */
export interface Agent {
  /**
   * The identifier every call about this agent takes; it never changes.
   * @public
   */
  id: string;

  /**
   * What people see the agent called, in the app and in chat. Not versioned.
   * @public
   */
  name: string;

  /**
   * What the agent is for. Not versioned. Where a version's handover readers find no description of
   * their own, they use this one.
   * @public
   */
  description?: string | undefined;

  /**
   * How the agent looks in lists and in the chat. Not versioned.
   * @public
   */
  avatar?: AgentAvatar | undefined;

  /**
   * The name of the version live points at. Absent until the agent's first publish, and when that
   * version has no name.
   * @public
   */
  liveVersion?: string | undefined;

  /**
   * The identifier of the version live points at. Absent until the agent's first publish.
   * @public
   */
  liveVersionId?: string | undefined;

  /**
   * When the agent was created.
   * @public
   */
  createdAt: Date;

  /**
   * When the agent's name, description or avatar last changed.
   * @public
   */
  updatedAt?: Date | undefined;

  /**
   * The agent's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;
}

/**
 * What an agent's avatar should show. Exactly one of `icon` and `pictureUploadId`; both or neither
 * is refused with 400 `VALIDATION_FAILED`.
 * @public
 */
export interface AgentMarkInput {
  /**
   * A named icon from the platform's set.
   * @public
   */
  icon?: AgentIconName | undefined;

  /**
   * An upload holding the picture, reserved with CreateUpload and `purpose: \{agentAvatar: true\}`.
   * Each upload can be used once.
   * @public
   */
  pictureUploadId?: string | undefined;
}

/**
 * How an agent should look, as a caller sets it.
 * @public
 */
export interface AgentAvatarInput {
  /**
   * The colour behind the avatar's icon, picture or initials.
   * @public
   */
  colour?: AvatarColour | undefined;

  /**
   * What the avatar shows: a named icon, or a picture.
   * @public
   */
  mark?: AgentMarkInput | undefined;
}

/**
 * How an agent cites its sources.
 * @public
 */
export interface CitationSettings {
  /**
   * Whether the agent may cite the person's own earlier messages. Defaults to false.
   * @public
   */
  citesUserMessages?: boolean | undefined;
}

/**
 * Images and media in answers.
 * @public
 */
export interface MediaEmbedSettings {
  /**
   * Whether answers show images and media from the passages they cite. Defaults to false.
   * @public
   */
  enabled?: boolean | undefined;

  /**
   * How many search results are kept for media, from 0 to 10. Defaults to 2.
   * @public
   */
  reservedResultCount?: number | undefined;
}

/**
 * How answers are shaped.
 * @public
 */
export interface AnswerSettings {
  /**
   * Whether the agent ends an answer by offering follow-up questions. Defaults to true.
   * @public
   */
  followUpQuestions?: boolean | undefined;

  /**
   * How the agent cites its sources.
   * @public
   */
  citations?: CitationSettings | undefined;

  /**
   * Whether the agent shows images and media from the passages it cites.
   * @public
   */
  mediaEmbeds?: MediaEmbedSettings | undefined;
}

/**
 * Chat attachment settings.
 * @public
 */
export interface AttachmentSettings {
  /**
   * Whether people may attach documents in chat. Defaults to false.
   * @public
   */
  enabled?: boolean | undefined;

  /**
   * The most documents one conversation may hold, from 1 to 10. Defaults to 5.
   * @public
   */
  maxFiles?: number | undefined;

  /**
   * The largest document accepted, in bytes, from 102,400 (100 KB) to 10,485,760 (10 MB).
   * Defaults to 4,718,592 (4.5 MB).
   * @public
   */
  maxByteSize?: number | undefined;

  /**
   * The file extensions accepted. Defaults to `pdf`, `docx`, `txt`, `csv` and `md`.
   * @public
   */
  acceptedTypes?: string[] | undefined;
}

/**
 * One of the workspace's connectors an agent version may use.
 * @public
 */
export interface ConnectorBinding {
  /**
   * Which of the workspace's connectors the version may use. The caller must be able to read the
   * connector; one it cannot read is refused with 404 `NOT_FOUND`.
   * @public
   */
  connectorId: string;
}

/**
 * The guardrail that screens documents attached in chat.
 * @public
 */
export interface ContentSafety {
  /**
   * The ID of an entry in `GET /v3/guardrails`, `default` (the platform default, also used when
   * absent) or `none`. The caller must be able to read the entry; one it cannot read is refused
   * with 404 `NOT_FOUND`.
   * @public
   */
  guardrail?: string | undefined;
}

/**
 * How the chat looks and behaves.
 * @public
 */
export interface ConversationSettings {
  /**
   * The hint in the empty chat box, at most 200 characters. Absent or empty uses the workspace
   * theme's.
   * @public
   */
  inputPlaceholder?: string | undefined;

  /**
   * The time zone dates and "today" are read in, as an IANA name. Defaults to `Pacific/Auckland`.
   * @public
   */
  timeZone?: string | undefined;
}

/**
 * Who the agent is and how it behaves, and the text it follows at particular points in an answer.
 * @public
 */
export interface AgentGuidance {
  /**
   * Who the agent is and whom it serves, at the top of every prompt, at most 4,000 characters.
   * Absent uses the platform's.
   * @public
   */
  identity?: string | undefined;

  /**
   * How the agent behaves, at most 100,000 characters. Always present when read; an empty string
   * means none.
   * @public
   */
  instructions?: string | undefined;

  /**
   * What makes an answer relevant to the people this agent serves, and what it should decline.
   * @public
   */
  relevance?: string | undefined;

  /**
   * A glossary of terms the agent reads the same way every time.
   * @public
   */
  definitions?: string | undefined;

  /**
   * How to turn a question into the topics it searches for.
   * @public
   */
  searchTopics?: string | undefined;

  /**
   * How to judge the passages a search finds, for example "prefer the most recent". Not used with
   * the `reranker` evaluation method.
   * @public
   */
  resultEvaluation?: string | undefined;

  /**
   * What to say when the knowledge bases hold too little to answer. When set, it replaces
   * `instructions` in the reply to a question with no evidence.
   * @public
   */
  limitedEvidence?: string | undefined;
}

/**
 * The poster on a journey page.
 * @public
 */
export interface JourneyPoster {
  /**
   * The words on the poster, such as "Onboarding".
   * @public
   */
  label: string;

  /**
   * Short lines at the foot of the poster, one per line, at most 6.
   * @public
   */
  footer?: string[] | undefined;
}

/**
 * The introduction on a journey page.
 * @public
 */
export interface JourneyIntroduction {
  /**
   * The small label above the title, such as "Getting started". Used on `start` only.
   * @public
   */
  eyebrow?: string | undefined;

  /**
   * The title, such as "Welcome. Let's set up Caitlyn for your organisation."
   * @public
   */
  title: string;

  /**
   * The paragraph under the title. Required on `start`.
   * @public
   */
  lead?: string | undefined;

  /**
   * The button, such as "Begin set-up" or "Continue in your set-up chat".
   * @public
   */
  buttonLabel: string;
}

/**
 * The page shown for a stepped workflow: a poster on one side, and an introduction that changes once
 * some steps are done. Its steps are the phases' `step` settings, numbered in the order their phases
 * are declared; a step is done when its phases complete, or when its `doneWhen` signal says so.
 * @public
 */
export interface JourneySettings {
  /**
   * The poster beside the introduction. Always present when read.
   * @public
   */
  poster?: JourneyPoster | undefined;

  /**
   * What a person sees before they start. Always present when read.
   * @public
   */
  start?: JourneyIntroduction | undefined;

  /**
   * What a person sees once some steps are done or skipped. Always present when read.
   * @public
   */
  resume?: JourneyIntroduction | undefined;
}

/**
 * Native reasoning ("extended thinking") for a model that supports it.
 * @public
 */
export interface ReasoningSettings {
  /**
   * Whether the model reasons before it answers. Defaults to false; a model whose `reasoning` is
   * `always` reasons whatever this says.
   * @public
   */
  enabled?: boolean | undefined;

  /**
   * How much effort the model spends reasoning. Absent uses the model's default. Refused with 400
   * for a level the model does not list in `effortLevels`.
   * @public
   */
  effort?: ReasoningEffort | undefined;
}

/**
 * One job's model and its settings.
 * @public
 */
export interface ModelSettings {
  /**
   * The model, from `GET /v3/models`. Absent uses the job's default.
   * @public
   */
  model?: string | undefined;

  /**
   * Sampling temperature, from 0 to 1. Absent uses the model's default. Refused with 400 for a
   * model that does not accept it (see `acceptsTemperature` in `GET /v3/models`).
   * @public
   */
  temperature?: number | undefined;

  /**
   * Nucleus sampling, from 0 to 1. Absent uses the model's default.
   * @public
   */
  topP?: number | undefined;

  /**
   * Top-K sampling, from 0 to 250. Absent uses the model's default.
   * @public
   */
  topK?: number | undefined;

  /**
   * The most tokens the job may write, from 1 to 16,384. Defaults to 2,048.
   * @public
   */
  maxOutputTokens?: number | undefined;

  /**
   * How many times a failed call to the model is tried, from 1 to 10. Defaults to 3.
   * @public
   */
  maxAttempts?: number | undefined;

  /**
   * Native reasoning, for a model that supports it; refused with 400 for one that does not.
   * @public
   */
  reasoning?: ReasoningSettings | undefined;
}

/**
 * How the passages a search finds are judged.
 * @public
 */
export interface ResultEvaluation {
  /**
   * What judges the search results. Defaults to `reranker`.
   * @public
   */
  method?: ResultEvaluationMethod | undefined;

  /**
   * The most passages each search keeps for evaluation, from 1 to 100. Defaults to 10.
   * @public
   */
  maxSearchResults?: number | undefined;

  /**
   * The most passages kept after evaluation, from 1 to 100, and at most `maxQueries` ×
   * `maxSearchResults`. Defaults to 10.
   * @public
   */
  maxResults?: number | undefined;

  /**
   * For `model`: the model that judges each passage. Unset members fall back to
   * `models.planning`.
   * @public
   */
  judge?: ModelSettings | undefined;

  /**
   * For `reranker`: the reranking model, from `GET /v3/models`. Absent uses the platform's
   * preference.
   * @public
   */
  reranker?: string | undefined;
}

/**
 * One knowledge base an agent searches, and how hard.
 * @public
 */
export interface KnowledgeBaseBinding {
  /**
   * The knowledge base searched. The caller must be able to read it.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * What it holds, so the agent knows when to search it, at most 2,000 characters. Absent uses
   * the knowledge base's own `agentDescription`.
   * @public
   */
  description?: string | undefined;

  /**
   * The most searches the agent may write for this knowledge base per question, from 1 to 20.
   * Defaults to 3.
   * @public
   */
  maxQueries?: number | undefined;

  /**
   * How many passages each search retrieves, from 1 to 50. Defaults to 6.
   * @public
   */
  resultsPerSearch?: number | undefined;

  /**
   * The lowest similarity score a passage needs before it is evaluated, from 0 to 1. Defaults to
   * 0.3.
   * @public
   */
  minimumScore?: number | undefined;

  /**
   * The lowest relevance an evaluated passage needs to reach the answer, from 0 to 1. Defaults to
   * 0.5.
   * @public
   */
  minimumRelevance?: number | undefined;

  /**
   * Whether an audio or video citation shows its transcript beside the player. Absent follows the
   * knowledge base.
   * @public
   */
  transcriptPanel?: boolean | undefined;

  /**
   * How the passages a search finds are judged before they reach the answer. One method per
   * search.
   * @public
   */
  evaluation?: ResultEvaluation | undefined;
}

/**
 * What a live avatar says while an answer is being written.
 * @public
 */
export interface HoldingPhrases {
  /**
   * Phrases that acknowledge the person has finished speaking.
   * @public
   */
  openers?: string[] | undefined;

  /**
   * Groups of phrases, said one group after another while the answer is written.
   * @public
   */
  groups?: string[][] | undefined;

  /**
   * What the avatar says when the answer is taking longer than usual.
   * @public
   */
  stillProcessing?: string | undefined;

  /**
   * What the avatar says to invite the person to clarify when no answer arrived.
   * @public
   */
  followUp?: string | undefined;

  /**
   * Milliseconds between holding phrases, from 1,000 to 60,000.
   * @public
   */
  intervalMs?: number | undefined;

  /**
   * The chance, from 0 to 1, that any one holding phrase is skipped, so the rhythm sounds less
   * mechanical.
   * @public
   */
  skipChance?: number | undefined;
}

/**
 * Pausing a live avatar conversation and carrying on later.
 * @public
 */
export interface PauseAndResume {
  /**
   * What the avatar says when a conversation starts fresh, at most 1,000 characters.
   * @public
   */
  openingIntro: string;

  /**
   * What the avatar says in place of the intro when a paused conversation resumes, at most 500
   * characters.
   * @public
   */
  resumeIntro: string;

  /**
   * Milliseconds a paused conversation stays resumable, from 60,000 to 3,600,000. Defaults to ten
   * minutes.
   * @public
   */
  pausedTimeoutMs?: number | undefined;
}

/**
 * Adjustments to a live avatar's voice.
 * @public
 */
export interface AvatarVoiceTuning {
  /**
   * How fast the avatar speaks, from 0.8 to 1.2. Defaults to 1.
   * @public
   */
  speed?: number | undefined;

  /**
   * Which of the provider's voice models speaks. Absent uses the provider's default.
   * @public
   */
  model?: string | undefined;

  /**
   * How steady the voice is, from 0 to 1. Absent uses the provider's default.
   * @public
   */
  stability?: number | undefined;

  /**
   * How much the voice exaggerates its style, from 0 to 1. Absent uses the provider's default.
   * @public
   */
  style?: number | undefined;
}

/**
 * A live video avatar that speaks for the agent. Its provider's key is referenced by `secretId`,
 * never copied, so publishing or resetting from an old version cannot bring back an old key.
 * @public
 */
export interface LiveAvatarSettings {
  /**
   * Which company's service runs the avatar. Defaults to `heygen`, the only one.
   * @public
   */
  provider?: LiveAvatarProvider | undefined;

  /**
   * The stored secret holding the provider's key. Exported as a template variable. The secret must
   * belong to this workspace, and the caller must be allowed to update the agent's integrations,
   * the permission v2 asks for when it stores the key.
   * @public
   */
  secretId: string;

  /**
   * The version of this agent that answers for the avatar: `live`, or a saved version's ID or
   * name. Absent means this version. `live` follows its moving target, so each publish takes effect
   * without this setting changing; a saved version never moves. `draft` is not accepted:
   * saving a configuration that names it is refused with 400 `VALIDATION_FAILED`.
   * @public
   */
  answerVersion?: string | undefined;

  /**
   * Phrases that hand the conversation to the answering version when the avatar says one, at
   * least one.
   * @public
   */
  triggerPhrases: string[];

  /**
   * Which of the provider's avatars appears.
   * @public
   */
  avatarId: string;

  /**
   * Which of the provider's voices the avatar speaks with.
   * @public
   */
  voiceId: string;

  /**
   * The provider's conversation context.
   * @public
   */
  contextId: string;

  /**
   * The language the avatar speaks, as a BCP 47 tag, for example `en-NZ`.
   * @public
   */
  language: string;

  /**
   * What the avatar says while an answer is being written.
   * @public
   */
  holdingPhrases?: HoldingPhrases | undefined;

  /**
   * When true (the default), the microphone is muted whenever the avatar speaks; when false, only
   * while an answer is being written, so the person can interrupt.
   * @public
   */
  muteWhileSpeaking?: boolean | undefined;

  /**
   * Which service turns what people say into text. Absent uses the platform's.
   * @public
   */
  speechToText?: SpeechToTextProvider | undefined;

  /**
   * Milliseconds of silence before the avatar ends the conversation. 0 never ends it.
   * @public
   */
  inactivityTimeoutMs?: number | undefined;

  /**
   * Which part of the video stays in view on a narrow screen: `left`, `centre`, `right`, or a whole
   * percentage from the left edge, such as `40`.
   * @public
   */
  videoAlignment?: string | undefined;

  /**
   * Adjustments to the provider's voice.
   * @public
   */
  voiceTuning?: AvatarVoiceTuning | undefined;

  /**
   * When set, people can pause the conversation and carry on later.
   * @public
   */
  pauseAndResume?: PauseAndResume | undefined;
}

/**
 * Whether, and how, the agent remembers people between conversations.
 * @public
 */
export interface MemorySettings {
  /**
   * Whether the agent remembers. Defaults to false.
   * @public
   */
  enabled?: boolean | undefined;

  /**
   * The memory store, from `GET /v3/memory-stores`. Required when `enabled`, or when either
   * `remembers` switch is on. The store must be active. The caller must be able to read the store.
   * @public
   */
  memoryStoreId?: string | undefined;

  /**
   * The lowest relevance a memory needs to be recalled, from 0 to 1. Defaults to 0.4.
   * @public
   */
  minimumRelevance?: number | undefined;

  /**
   * The most memories recalled for one answer, from 1 to 100. Defaults to 10.
   * @public
   */
  maxResults?: number | undefined;

  /**
   * Whether the agent remembers what people prefer. Defaults to false. The memory store must
   * remember preferences.
   * @public
   */
  remembersPreferences?: boolean | undefined;

  /**
   * Whether the agent remembers summaries of earlier conversations. Defaults to false. The memory
   * store must remember summaries.
   * @public
   */
  remembersSummaries?: boolean | undefined;
}

/**
 * The answer job's model and its settings.
 * @public
 */
export interface AnswerModelSettings {
  /**
   * The model, from `GET /v3/models`. Absent uses the job's default.
   * @public
   */
  model?: string | undefined;

  /**
   * Sampling temperature, from 0 to 1. Absent uses the model's default. Refused with 400 for a
   * model that does not accept it (see `acceptsTemperature` in `GET /v3/models`).
   * @public
   */
  temperature?: number | undefined;

  /**
   * Nucleus sampling, from 0 to 1. Absent uses the model's default.
   * @public
   */
  topP?: number | undefined;

  /**
   * Top-K sampling, from 0 to 250. Absent uses the model's default.
   * @public
   */
  topK?: number | undefined;

  /**
   * The most tokens the job may write, from 1 to 16,384. Defaults to 2,048.
   * @public
   */
  maxOutputTokens?: number | undefined;

  /**
   * How many times a failed call to the model is tried, from 1 to 10. Defaults to 3.
   * @public
   */
  maxAttempts?: number | undefined;

  /**
   * Native reasoning, for a model that supports it; refused with 400 for one that does not.
   * @public
   */
  reasoning?: ReasoningSettings | undefined;

  /**
   * How many times an answer that ran out of output may be continued, from 0 to 5. Defaults to
   * 0, which is off.
   * @public
   */
  maxContinuations?: number | undefined;
}

/**
 * The model that names conversations.
 * @public
 */
export interface TitleModelSettings {
  /**
   * The model, from `GET /v3/models`. Absent uses a small, fast model.
   * @public
   */
  model?: string | undefined;

  /**
   * The most tokens a title may take, from 1 to 512. Defaults to 32.
   * @public
   */
  maxOutputTokens?: number | undefined;

  /**
   * How many times a failed call to the model is tried, from 1 to 10. Defaults to 2.
   * @public
   */
  maxAttempts?: number | undefined;
}

/**
 * The model for each job in an answer. A job left unset uses its default.
 * @public
 */
export interface AgentModels {
  /**
   * Writes the answer. The other jobs fall back to this one's model when their own is unset.
   * @public
   */
  answer?: AnswerModelSettings | undefined;

  /**
   * Plans the answer: reads the question, plans the searches and reads attached documents.
   * @public
   */
  planning?: ModelSettings | undefined;

  /**
   * Summarises a long conversation so the answer stays within the model's limits.
   * @public
   */
  summary?: ModelSettings | undefined;

  /**
   * Decides what kind of message arrived, and whether the question is in scope.
   * @public
   */
  classification?: ModelSettings | undefined;

  /**
   * Writes the search topics for a question. Falls back to `planning`, then `answer`.
   * @public
   */
  searchTopics?: ModelSettings | undefined;

  /**
   * Names a conversation, once. Defaults to a small, fast model, not the answer model.
   * @public
   */
  title?: TitleModelSettings | undefined;
}

/**
 * One policy an agent version uses.
 * @public
 */
export interface PolicyBinding {
  /**
   * Which policy the version may review documents against.
   * The caller must be able to read the policy. This is checked for every policy id sent, not only
   * new ones, because the rules go into the cached prompt. A policy the caller cannot read is
   * refused with 404 `NOT_FOUND`.
   * @public
   */
  policyId: string;
}

/**
 * Whose permissions an unattended run of this version uses.
 * @public
 */
export interface RunAs {
  /**
   * The role whose permissions unattended runs use. The caller may name only a role it could
   * assign.
   * @public
   */
  roleId: string;
}

/**
 * A block of an email's body.
 * @public
 */
export interface EmailBlock {
  /**
   * What the block is.
   * @public
   */
  kind: EmailBlockKind;

  /**
   * The text, for a paragraph or a heading.
   * @public
   */
  text?: string | undefined;

  /**
   * The items, for a list.
   * @public
   */
  items?: string[] | undefined;

  /**
   * Show the block only when this value has one. For example, `outcome` shows a line only when the
   * platform recorded a phrase about the result.
   * @public
   */
  shownWhen?: UnattendedRunEmailValue | undefined;
}

/**
 * One email. Its text may use `\{\{value\}\}` for the values UnattendedRunEmailValue lists, and nothing
 * else: no email ever holds text a model wrote. Text naming another value is refused with 400
 * `VALIDATION_FAILED` at its pointer, for example `/unattended/emails/failed/subject`, and the
 * detail lists the values allowed.
 * @public
 */
export interface UnattendedRunEmail {
  /**
   * The subject line.
   * @public
   */
  subject: string;

  /**
   * The button's label. The button opens where the run was started. Absent: "Open the
   * conversation".
   * @public
   */
  actionLabel?: string | undefined;

  /**
   * The body, in order, at most 30 blocks.
   * @public
   */
  blocks: EmailBlock[];
}

/**
 * The email for each way a run can end. Cancelled runs send no email.
 * @public
 */
export interface UnattendedRunEmails {
  /**
   * The run finished (`succeeded`).
   * @public
   */
  succeeded?: UnattendedRunEmail | undefined;

  /**
   * The run stopped for a person (`failed` with `needs_person`): the email asks them to come back.
   * @public
   */
  needsPerson?: UnattendedRunEmail | undefined;

  /**
   * The run failed for any other reason.
   * @public
   */
  failed?: UnattendedRunEmail | undefined;

  /**
   * The server running it went away before it ended (`interrupted`).
   * @public
   */
  interrupted?: UnattendedRunEmail | undefined;
}

/**
 * Who receives an unattended run's email: the person who started the run, a fixed list of
 * addresses, or both. An address is never taken from the run's own input.
 * @public
 */
export interface UnattendedRunRecipients {
  /**
   * Email the run's invoker, at the address on their user record. The invoker is the person who
   * started the run: in the Caitlyn app, with a personal access token, through an application
   * acting for them, or through another agent's conversation (the run's `authorisedBy`). A run a
   * trigger or a service token started has no invoker. A person with no address on their record is
   * not emailed. Absent: true.
   * @public
   */
  emailsInvoker?: boolean | undefined;

  /**
   * Fixed addresses to email, at most 20, each once. Exported as a template variable, so a
   * configuration bundle carries no addresses.
   * @public
   */
  addresses?: string[] | undefined;

  /**
   * When `addresses` are emailed. Absent: `invoker_not_emailed`, so a person's runs email that person and a
   * trigger's runs email the list. Refused with 400 `VALIDATION_FAILED` without `addresses`.
   * @public
   */
  addressesWhen?: RecipientAddressesWhen | undefined;
}

/**
 * What an agent's unattended runs tell people while they work and when they end.
 * @public
 */
export interface UnattendedSettings {
  /**
   * The notice a host conversation shows while a run works. Shown only when an email will
   * really be sent. Never say how long a run takes. Absent: "You can close this page; we'll email
   * you when it's ready."
   * @public
   */
  notice?: string | undefined;

  /**
   * How a run counts its progress. Absent: it counts nothing, and shows as working with no count.
   * @public
   */
  progress?: UnattendedProgressSource | undefined;

  /**
   * The email for each way a run can end when nobody is watching. An outcome left out uses the
   * platform's email.
   * @public
   */
  emails?: UnattendedRunEmails | undefined;

  /**
   * Who receives a run's email. Absent: the invoker, and nobody for a run with no invoker.
   * @public
   */
  recipients?: UnattendedRunRecipients | undefined;
}

/**
 * Whether, and how, the agent speaks its answers.
 * @public
 */
export interface VoiceSettings {
  /**
   * What speaks the agent's answers. Defaults to `browser`. The voices on offer are listed by
   * `GET /v3/voices`.
   * @public
   */
  provider?: VoiceProvider | undefined;

  /**
   * For `cloud`: the voice, from `GET /v3/voices`, for example `Aria`.
   * @public
   */
  voiceId?: string | undefined;

  /**
   * For a cloud voice: how natural it sounds. Defaults to `natural`.
   * @public
   */
  quality?: VoiceQuality | undefined;

  /**
   * The language and accent, as a BCP 47 tag, for example `en-NZ`. Defaults to `en-NZ`.
   * @public
   */
  language?: string | undefined;
}

/**
 * A group of phases the agent handles as one area of work. While a conversation is in one of its
 * phases, the model sees only the capability's instructions and its phases' tools. Moving into a
 * phase of another capability hands the conversation over, with a summary for the next one.
 * @public
 */
export interface Capability {
  /**
   * The capability's identifier, unique within the workflow.
   * @public
   */
  id: string;

  /**
   * What this capability does, in one sentence. The capability that receives a handover reads it.
   * @public
   */
  description: string;

  /**
   * Added after the agent's instructions while the capability is active.
   * @public
   */
  instructions?: string | undefined;

  /**
   * The phases it owns, at least one. When capabilities are declared, every phase belongs to
   * exactly one.
   * @public
   */
  phases: string[];

  /**
   * Who a conversation in this capability is shared with. Absent decides nothing: the
   * conversation keeps its sharing until it enters a capability that sets one.
   * @public
   */
  conversationScope?: ConversationSharing | undefined;
}

/**
 * The action a `take_action` phase takes.
 * @public
 */
export interface PhaseAction {
  /**
   * What the action is, in plain words.
   * @public
   */
  description: string;

  /**
   * Tools the agent must call, at least one of them, before the action counts as done. Empty means
   * the agent's own account of what it did is enough.
   * @public
   */
  requiredTools?: string[] | undefined;

  /**
   * When true, the phase completes as soon as one of `requiredTools` succeeds. Defaults to false.
   * @public
   */
  completesOnRequiredTool?: boolean | undefined;
}

/**
 * Checks that an answer's claims are supported by what it cites.
 * @public
 */
export interface AttributionChecks {
  /**
   * The model that checks. Absent uses `models.planning`.
   * @public
   */
  model?: string | undefined;

  /**
   * How many times an answer that fails the check may be rewritten, from 0 to 10. Defaults to 2.
   * @public
   */
  maxRetries?: number | undefined;

  /**
   * What happens when an answer fails a check. Defaults to `record`.
   * @public
   */
  mode?: AttributionCheckMode | undefined;
}

/**
 * One place a phase field's value may come from.
 * @public
 */
export interface FieldSource {
  /**
   * Which place the value comes from. The other members name the tool, the fixed values or the
   * earlier phase.
   * @public
   */
  kind: FieldSourceKind;

  /**
   * For `tool_result`: the tool whose result holds the value.
   * @public
   */
  toolName?: string | undefined;

  /**
   * For `tool_result`: a path into the tool's output, for example `results[0].id`. Empty means the
   * whole output.
   * @public
   */
  path?: string | undefined;

  /**
   * For `allowed_values`: the values the field may take, at least one.
   * @public
   */
  values?: string[] | undefined;

  /**
   * For `earlier_phase`: the phase that gathered the value.
   * @public
   */
  phase?: string | undefined;

  /**
   * For `earlier_phase`: the field it was gathered as.
   * @public
   */
  field?: string | undefined;
}

/**
 * One thing a phase asks for or needs: a field to gather, or an earlier phase that must be done.
 * @public
 */
export interface PhaseField {
  /**
   * The field's identifier, unique within the phase.
   * @public
   */
  id: string;

  /**
   * Whether the entry is a value the phase gathers or an earlier phase that must be done first.
   * Defaults to `field`.
   * @public
   */
  kind?: PhaseFieldKind | undefined;

  /**
   * For `field`: what the value is. Required on a field.
   * @public
   */
  description?: string | undefined;

  /**
   * For `field`: how the agent asks for it. Required on a field.
   * @public
   */
  request?: string | undefined;

  /**
   * For `field`: when true, the phase may finish without it. Defaults to false.
   * @public
   */
  optional?: boolean | undefined;

  /**
   * For a `field`: what kind of value it holds. Defaults to `text`.
   * @public
   */
  type?: PhaseFieldType | undefined;

  /**
   * For a `document` field: the file extensions accepted, for example `pdf`.
   * @public
   */
  acceptedTypes?: string[] | undefined;

  /**
   * For a `document` field: the largest file accepted, in bytes.
   * @public
   */
  maxByteSize?: number | undefined;

  /**
   * For a `document` field: the document metadata field the value fills.
   * @public
   */
  documentField?: string | undefined;

  /**
   * For `field`: where the value may come from, in order. Absent means the person.
   * @public
   */
  sources?: FieldSource[] | undefined;

  /**
   * For a `field` in a `gather_info` phase: whether the agent keeps the person's answer for their later
   * conversations, and asks them to confirm it before using it again. Defaults to false. Allowed only in a
   * phase that is not unattended, on a field that is not a `document` field, whose sources are only the
   * person's answer or fixed lists. A configuration write that sets it elsewhere is refused.
   * @public
   */
  remembersAnswer?: boolean | undefined;

  /**
   * For `prerequisite`: the phase that must be done first. Required on a prerequisite.
   * @public
   */
  prerequisite?: string | undefined;
}

/**
 * What happens when a phase ends the conversation.
 * @public
 */
export interface PhaseEnd {
  /**
   * What happens to the conversation when the phase ends it.
   * @public
   */
  type: PhaseEndType;

  /**
   * For `restart`: the phase the next message starts in. Defaults to the conversation's entry
   * phase.
   * @public
   */
  restartIn?: string | undefined;

  /**
   * For `close`: what the person is told.
   * @public
   */
  closingMessage?: string | undefined;
}

/**
 * What the person sees when a conversation starts in, or enters, a phase.
 * @public
 */
export interface PhaseOpening {
  /**
   * A message shown before the person types anything. `@user:firstName`, `@user:lastName` and
   * `@user:email` are replaced with the person's details.
   * @public
   */
  message?: string | undefined;

  /**
   * A form, buttons or choices shown with the message, as `input.requested` carries one.
   * @public
   */
  input?: __DocumentType | undefined;

  /**
   * When true, the opening is shown whenever the conversation enters the phase, not only when a
   * conversation starts in it. Defaults to false.
   * @public
   */
  onEveryEntry?: boolean | undefined;
}

/**
 * A set reply a phase may give, chosen by its description.
 * @public
 */
export interface PhaseResponse {
  /**
   * The reply's identifier, unique within the phase.
   * @public
   */
  id: string;

  /**
   * When the agent gives this reply.
   * @public
   */
  description: string;

  /**
   * What the agent says.
   * @public
   */
  request: string;
}

/**
 * The policy a `policy_review` phase reviews against.
 * @public
 */
export interface PolicyReviewSettings {
  /**
   * Which policy the phase reviews against. It must be in `policies`.
   * The caller must be able to read the policy. This is checked for every policy id sent, not only
   * new ones, because the rules go into the cached prompt. A policy the caller cannot read is
   * refused with 404 `NOT_FOUND`.
   * @public
   */
  policyId: string;

  /**
   * The rules to check. Absent means every rule in the policy, read again each time a review
   * starts.
   * @public
   */
  ruleIds?: string[] | undefined;

  /**
   * The policy's review stage this phase reviews at. Absent for a policy with no review stages.
   * @public
   */
  reviewStageId?: string | undefined;
}

/**
 * A phase's step on the journey page.
 * @public
 */
export interface JourneyStep {
  /**
   * Groups phases into steps on the journey page. Phases that share one form one step.
   * @public
   */
  id: string;

  /**
   * What the journey page calls the step, such as "Knowledge base".
   * @public
   */
  label: string;

  /**
   * A named signal that shows the step done outside the chat, such as `workspaceHasCustomTheme`.
   * Absent: the step is done when its phases complete.
   * @public
   */
  doneWhen?: string | undefined;
}

/**
 * Checks each tool call against a rule before it runs.
 * @public
 */
export interface ToolCallChecks {
  /**
   * The rule, in plain words, every tool call is checked against.
   * @public
   */
  policy: string;

  /**
   * The model that checks. Absent uses `models.planning`.
   * @public
   */
  model?: string | undefined;

  /**
   * How many times a refused call may be corrected, from 0 to 10. Defaults to 2.
   * @public
   */
  maxRetries?: number | undefined;
}

/**
 * How Caitlyn's knowledge base search tool searches.
 * @public
 */
export interface ToolSearchSettings {
  /**
   * The search modes the agent may choose from, at least one.
   * @public
   */
  modes: SearchMode[];

  /**
   * The version of this agent whose knowledge bases and search settings the tool uses: `live`, or
   * a saved version's ID or name. `live` follows its moving target, so each publish takes effect
   * without this setting changing; a saved version never moves. `draft` is not accepted: saving a
   * configuration that names it is refused with 400 `VALIDATION_FAILED`.
   * @public
   */
  version: string;
}

/**
 * A tool a phase may use: one of Caitlyn's own, or the tools on an MCP server.
 * @public
 */
export interface PhaseTool {
  /**
   * One of Caitlyn's own tools, from `GET /v3/tools`. Exactly one of `name` and `mcpServerId`.
   * @public
   */
  name?: string | undefined;

  /**
   * An MCP server whose tools the phase may use. Exactly one of `name` and `mcpServerId`. With no
   * `tools`, every tool on the server, including tools it adds later; otherwise only those
   * listed. Exported as a template variable. The caller must be able to read the server.
   * @public
   */
  mcpServerId?: string | undefined;

  /**
   * With `mcpServerId`: only these of the server's tools.
   * @public
   */
  tools?: string[] | undefined;

  /**
   * With `mcpServerId` and no `tools`: the server's tools the phase may not use.
   * @public
   */
  excludedTools?: string[] | undefined;

  /**
   * What the tool is for, in the agent's words. Absent uses the tool's own description.
   * @public
   */
  description?: string | undefined;

  /**
   * Whether the phase may use the tool. Defaults to true.
   * @public
   */
  enabled?: boolean | undefined;

  /**
   * How the agent uses what the tool returns. Defaults to `default`.
   * @public
   */
  use?: ToolUse | undefined;

  /**
   * What a citation of this tool's results is called, for example "Policy register".
   * @public
   */
  citationLabel?: string | undefined;

  /**
   * For Caitlyn's knowledge base search tool: how it searches.
   * @public
   */
  search?: ToolSearchSettings | undefined;
}

/**
 * A value that takes a way out of a phase automatically.
 * @public
 */
export interface TransitionMatch {
  /**
   * Where the value is read from. Defaults to `tool_result`.
   * @public
   */
  source?: TransitionMatchSource | undefined;

  /**
   * For `tool_result`, a dotted path into the tool's output, for example `isCovered`; for
   * `saved_field`, a field of this phase.
   * @public
   */
  field: string;

  /**
   * The value the field must hold: a string, number or boolean. A saved field is compared as a
   * string.
   * @public
   */
  equals: __DocumentType;
}

/**
 * A way out of a phase.
 * @public
 */
export interface PhaseTransition {
  /**
   * The phase it leads to.
   * @public
   */
  to: string;

  /**
   * The condition, in plain words, that makes this the way out. The agent decides by it.
   * @public
   */
  condition: string;

  /**
   * How the way out is gated. Defaults to `alternative`.
   * @public
   */
  kind?: TransitionKind | undefined;

  /**
   * For `skip`: the words on the chat's skip button, such as "Skip theme configuration". Required
   * on a skip.
   * @public
   */
  skipLabel?: string | undefined;

  /**
   * When true, the agent may take this way out only on the person's express choice. Defaults to
   * false.
   * @public
   */
  requiresUserChoice?: boolean | undefined;

  /**
   * Takes this way out automatically when a value matches, without the agent deciding.
   * @public
   */
  when?: TransitionMatch | undefined;

  /**
   * How this phase wraps up before it hands over through this way out.
   * @public
   */
  handover?: string | undefined;

  /**
   * Only when the conversation started in one of these phases.
   * @public
   */
  startedIn?: string[] | undefined;

  /**
   * Never when the conversation started in one of these phases.
   * @public
   */
  notStartedIn?: string[] | undefined;
}

/**
 * One phase of a workflow. `kind` decides which kind-specific members apply; a member that does not
 * apply to the kind is refused with 400, never ignored.
 * @public
 */
export interface Phase {
  /**
   * The phase's identifier, unique within the workflow.
   * @public
   */
  id: string;

  /**
   * What the phase does, which decides which of its other members apply.
   * @public
   */
  kind: PhaseKind;

  /**
   * The phase's own instructions, added to the agent's while it runs.
   * @public
   */
  instructions?: string | undefined;

  /**
   * The tools the phase may use, at most 30.
   * @public
   */
  tools?: PhaseTool[] | undefined;

  /**
   * Where the conversation may go from this phase.
   * @public
   */
  transitions?: PhaseTransition[] | undefined;

  /**
   * The most model calls the phase may make in one answer, from 1 to 50. Defaults to 10, or 30
   * for `policy_review`.
   * @public
   */
  maxSteps?: number | undefined;

  /**
   * Native reasoning while the phase runs.
   * @public
   */
  reasoning?: ReasoningSettings | undefined;

  /**
   * What the person sees when a conversation starts in, or enters, this phase.
   * @public
   */
  opening?: PhaseOpening | undefined;

  /**
   * This phase's step on the journey page, when it is part of one.
   * @public
   */
  step?: JourneyStep | undefined;

  /**
   * What happens when the phase ends the conversation. Absent means the conversation carries on.
   * @public
   */
  onEnd?: PhaseEnd | undefined;

  /**
   * When true, the phase runs with no person: it asks the person nothing, and must finish with its
   * own tools. Defaults to false. For `gather_info`, `take_action` and `policy_review`.
   * @public
   */
  unattended?: boolean | undefined;

  /**
   * For `conversational`: when true, the phase replies as soon as an earlier phase hands over,
   * rather than waiting for the person. Defaults to false.
   * @public
   */
  repliesOnEntry?: boolean | undefined;

  /**
   * Checks each tool call against a rule before it runs.
   * @public
   */
  toolCallChecks?: ToolCallChecks | undefined;

  /**
   * Checks that each answer's claims are supported by what it cites.
   * @public
   */
  attributionChecks?: AttributionChecks | undefined;

  /**
   * For `gather_info` and `take_action`: what the phase asks for or needs.
   * @public
   */
  fields?: PhaseField[] | undefined;

  /**
   * For `gather_info`, `take_action` and `policy_review`: the phase to move to when this one is
   * done.
   * @public
   */
  next?: string | undefined;

  /**
   * For `gather_info`, `take_action` and `policy_review`: how this phase wraps up before it hands
   * over to `next`.
   * @public
   */
  handover?: string | undefined;

  /**
   * For `gather_info`, `take_action` and `policy_review`: what the phase's outcome is, and how
   * later phases should use it.
   * @public
   */
  outcomeDescription?: string | undefined;

  /**
   * Set replies the phase may give, each chosen by its description.
   * @public
   */
  responses?: PhaseResponse[] | undefined;

  /**
   * For `take_action`: the action the phase takes.
   * @public
   */
  action?: PhaseAction | undefined;

  /**
   * For `take_action`: the policy rules this phase checks, as `<policyId>/<ruleId>`. Each policy
   * must be in `policies`. The caller must be able to read each policy, checked on every save as
   * for `policies`; one it cannot read is refused with 404 `NOT_FOUND`.
   * @public
   */
  policyRules?: string[] | undefined;

  /**
   * For `policy_review`: the policy the phase reviews against, and which of its rules.
   * @public
   */
  review?: PolicyReviewSettings | undefined;
}

/**
 * The agent's workflow: the phases a conversation moves through.
 * @public
 */
export interface AgentWorkflow {
  /**
   * The phase a new conversation starts in. Defaults to `answer`, the phase every agent has.
   * @public
   */
  entryPhase?: string | undefined;

  /**
   * The phases, in the order their journey steps are numbered. Always present when read. Lists
   * are replaced whole: to change one phase, send them all back.
   * @public
   */
  phases?: Phase[] | undefined;

  /**
   * Groups of phases that each run with their own instructions and only their own tools. Absent:
   * every phase shares one set of instructions and one set of tools.
   * @public
   */
  capabilities?: Capability[] | undefined;
}

/**
 * An agent version's configuration: everything about how the agent behaves that a version holds.
 *
 * The agent's name, description and avatar belong to the agent and are not versioned; who may use
 * the draft and saved versions belongs to the versions' access grant. A configuration is at most
 * 256 KiB as UTF-8 JSON; anything larger is refused with 400 `CONFIGURATION_TOO_LARGE`.
 * @public
 */
export interface AgentConfiguration {
  /**
   * Who the agent is and how it behaves, and the text it follows at particular points in an
   * answer. Always present when read.
   * @public
   */
  guidance?: AgentGuidance | undefined;

  /**
   * The model for each job in an answer. A job left unset uses its default.
   * @public
   */
  models?: AgentModels | undefined;

  /**
   * The knowledge bases the agent searches, and how hard, at most 50, each at most once.
   * @public
   */
  knowledgeBases?: KnowledgeBaseBinding[] | undefined;

  /**
   * The policies the agent's policy reviews and checked phases use, at most 20. Exported as a
   * template variable.
   * @public
   */
  policies?: PolicyBinding[] | undefined;

  /**
   * The workspace's connectors the agent may use, at most 20. Exported as a template variable.
   * @public
   */
  connectors?: ConnectorBinding[] | undefined;

  /**
   * The phases a conversation moves through, and how they are grouped. Absent means one
   * conversational phase, `answer`.
   * @public
   */
  workflow?: AgentWorkflow | undefined;

  /**
   * How answers are shaped: follow-up questions, citations and media embeds.
   * @public
   */
  answers?: AnswerSettings | undefined;

  /**
   * How the chat looks and behaves: the input placeholder and the time zone.
   * @public
   */
  conversation?: ConversationSettings | undefined;

  /**
   * Whether people may attach documents in chat, how many and which kinds.
   * @public
   */
  attachments?: AttachmentSettings | undefined;

  /**
   * The guardrail that screens documents attached in chat. Exported as a template variable.
   * @public
   */
  contentSafety?: ContentSafety | undefined;

  /**
   * When true, the answer stream tells the caller which documents were withheld from them.
   * Defaults to false.
   * @public
   */
  revealsWithheldDocuments?: boolean | undefined;

  /**
   * Whether the agent remembers people between conversations. Absent means it does not.
   * @public
   */
  memory?: MemorySettings | undefined;

  /**
   * Whether the agent speaks its answers, and in which voice. Absent means the browser's own
   * voice.
   * @public
   */
  voice?: VoiceSettings | undefined;

  /**
   * A live video avatar that speaks for the agent. Absent means none.
   * @public
   */
  liveAvatar?: LiveAvatarSettings | undefined;

  /**
   * The page people see before and while they work through a stepped workflow, such as
   * onboarding. Absent means the agent has no such page.
   * @public
   */
  journey?: JourneySettings | undefined;

  /**
   * Whose permissions the agent's unattended runs use. Exported as a template variable. Absent
   * means the agent cannot run unattended.
   * @public
   */
  runAs?: RunAs | undefined;

  /**
   * What the agent's unattended runs tell people: the notice a host conversation shows while a run
   * works, the email sent when a run ends and nobody is watching, who receives it, and whether runs
   * count their progress. It applies to every run of this version, however it was started (by
   * another agent, the API, an SDK or a trigger), and the agent that starts a run cannot change it.
   * Absent: the platform's notice and emails, the default recipients, and no progress count.
   * @public
   */
  unattended?: UnattendedSettings | undefined;
}

/**
 * An unattended run trigger that uses an agent version.
 * @public
 */
export interface VersionTrigger {
  /**
   * The trigger that uses the version: delete it with DeleteUnattendedRunTrigger, or read it
   * with GetUnattendedRunTrigger to make it again on another version.
   * @public
   */
  id: string;

  /**
   * The title the trigger was given, to show to the person deleting the version.
   * @public
   */
  title: string;
}

/**
 * @public
 */
export interface CreateAgentInput {
  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The agent's name, 1 to 128 characters.
   * @public
   */
  name: string;

  /**
   * What the agent is for.
   * @public
   */
  description?: string | undefined;

  /**
   * How the agent looks.
   * @public
   */
  avatar?: AgentAvatarInput | undefined;

  /**
   * The first draft's configuration, set as ReplaceDraftVersion sets one. Absent: the default
   * configuration. Exported as a template variable where its members are.
   * @public
   */
  configuration?: AgentConfiguration | undefined;
}

/**
 * @public
 */
export interface CreateAgentOutput {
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
   * The agent, as `/api/v3/agents/\{agentId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The agent's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The new agent. It is the whole response body.
   * @public
   */
  agent: Agent;
}

/**
 * @public
 */
export interface DeleteAgentInput {
  /**
   * The agent to delete.
   * @public
   */
  agentId: string;
}

/**
 * @public
 */
export interface DeleteAgentOutput {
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
export interface GetNextVersionNameInput {
  /**
   * The agent whose next version is named.
   * @public
   */
  agentId: string;
}

/**
 * @public
 */
export interface GetNextVersionNameOutput {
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
   * The name, `v<n>`.
   * @public
   */
  name: string;
}

/**
 * The members of an agent configuration, shared by the configuration a version returns and by the
 * draft's update and replace operations.
 * @public
 */
export interface ReplaceDraftVersionInput {
  /**
   * Who the agent is and how it behaves, and the text it follows at particular points in an
   * answer. Always present when read.
   * @public
   */
  guidance?: AgentGuidance | undefined;

  /**
   * The model for each job in an answer. A job left unset uses its default.
   * @public
   */
  models?: AgentModels | undefined;

  /**
   * The knowledge bases the agent searches, and how hard, at most 50, each at most once.
   * @public
   */
  knowledgeBases?: KnowledgeBaseBinding[] | undefined;

  /**
   * The policies the agent's policy reviews and checked phases use, at most 20. Exported as a
   * template variable.
   * @public
   */
  policies?: PolicyBinding[] | undefined;

  /**
   * The workspace's connectors the agent may use, at most 20. Exported as a template variable.
   * @public
   */
  connectors?: ConnectorBinding[] | undefined;

  /**
   * The phases a conversation moves through, and how they are grouped. Absent means one
   * conversational phase, `answer`.
   * @public
   */
  workflow?: AgentWorkflow | undefined;

  /**
   * How answers are shaped: follow-up questions, citations and media embeds.
   * @public
   */
  answers?: AnswerSettings | undefined;

  /**
   * How the chat looks and behaves: the input placeholder and the time zone.
   * @public
   */
  conversation?: ConversationSettings | undefined;

  /**
   * Whether people may attach documents in chat, how many and which kinds.
   * @public
   */
  attachments?: AttachmentSettings | undefined;

  /**
   * The guardrail that screens documents attached in chat. Exported as a template variable.
   * @public
   */
  contentSafety?: ContentSafety | undefined;

  /**
   * When true, the answer stream tells the caller which documents were withheld from them.
   * Defaults to false.
   * @public
   */
  revealsWithheldDocuments?: boolean | undefined;

  /**
   * Whether the agent remembers people between conversations. Absent means it does not.
   * @public
   */
  memory?: MemorySettings | undefined;

  /**
   * Whether the agent speaks its answers, and in which voice. Absent means the browser's own
   * voice.
   * @public
   */
  voice?: VoiceSettings | undefined;

  /**
   * A live video avatar that speaks for the agent. Absent means none.
   * @public
   */
  liveAvatar?: LiveAvatarSettings | undefined;

  /**
   * The page people see before and while they work through a stepped workflow, such as
   * onboarding. Absent means the agent has no such page.
   * @public
   */
  journey?: JourneySettings | undefined;

  /**
   * Whose permissions the agent's unattended runs use. Exported as a template variable. Absent
   * means the agent cannot run unattended.
   * @public
   */
  runAs?: RunAs | undefined;

  /**
   * What the agent's unattended runs tell people: the notice a host conversation shows while a run
   * works, the email sent when a run ends and nobody is watching, who receives it, and whether runs
   * count their progress. It applies to every run of this version, however it was started (by
   * another agent, the API, an SDK or a trigger), and the agent that starts a run cannot change it.
   * Absent: the platform's notice and emails, the default recipients, and no progress count.
   * @public
   */
  unattended?: UnattendedSettings | undefined;

  /**
   * The agent whose draft is replaced.
   * @public
   */
  agentId: string;

  /**
   * The draft's current ETag. When given, a draft that changed since is refused with 412;
   * without it, or with `*`, the draft is replaced as it is.
   * @public
   */
  ifMatch?: string | undefined;
}

/**
 * A named version of an agent: `draft`, `live` or a saved version. A list leaves `configuration`
 * out; read one version to get it.
 * @public
 */
export interface AgentVersion {
  /**
   * The agent the version belongs to.
   * @public
   */
  agentId: string;

  /**
   * `draft` on the draft, `live` on live, and on a named version the name it was given when it was
   * saved or published. Absent on a version that was never given one: some versions carried over
   * from before v3 have none, and are named by their `versionId`.
   * @public
   */
  name?: string | undefined;

  /**
   * On a named version: its identifier, which every call that takes a version accepts in place of
   * its name. Absent on `draft` and `live`, which stand for other versions rather than being
   * versions of their own.
   * @public
   */
  versionId?: string | undefined;

  /**
   * On `live`: the name of the version live points at, when it has one.
   * @public
   */
  liveVersion?: string | undefined;

  /**
   * On `live`: the identifier of the version live points at.
   * @public
   */
  liveVersionId?: string | undefined;

  /**
   * How a named version was made. Absent on the draft.
   * @public
   */
  source?: VersionSource | undefined;

  /**
   * The version this one was made from, where there is one: `draft`, `live`, or a version's name,
   * or its ID when it has no name.
   * @public
   */
  basedOn?: string | undefined;

  /**
   * When the version was made; for the draft, when it was first created.
   * @public
   */
  createdAt: Date;

  /**
   * Who made the version. Absent on the draft and on versions carried over from before v3.
   * @public
   */
  createdBy?: Actor | undefined;

  /**
   * On `live`: when live was pointed at the version it points at now. On a named version: when it
   * was first published. A named version has been published exactly when it has `publishedAt`,
   * except that some versions carried over from before v3 were published before that was recorded,
   * and have neither `publishedAt` nor `publishedBy`.
   * @public
   */
  publishedAt?: Date | undefined;

  /**
   * On `live`: who pointed live at the version it points at now. On a named version: who first
   * published it. Absent on a version carried over from before v3 whose first publish was not
   * recorded.
   * @public
   */
  publishedBy?: Actor | undefined;

  /**
   * On a named version: where it is in its life, which decides whether it can still be edited,
   * deleted, archived or published. Worked out when the version is read, so `live` moves to
   * whichever version live points at. Absent on `draft` and `live` themselves.
   * @public
   */
  status?: VersionStatus | undefined;

  /**
   * On an archived version: when it was archived.
   * @public
   */
  archivedAt?: Date | undefined;

  /**
   * On an archived version: who archived it.
   * @public
   */
  archivedBy?: Actor | undefined;

  /**
   * The note written when the version was saved or published.
   * @public
   */
  note?: string | undefined;

  /**
   * The members that differ from the version this one was made from (`basedOn`); for the draft,
   * from live. A version made from the draft differs from live until it has been live, as the
   * draft does; once it has been live it lists what its first publish changed against the version
   * live before it, since the draft has changed since. Lists are compared by their items' keys.
   * @public
   */
  changedMembers?: string[] | undefined;

  /**
   * The version's configuration. Present on a single read and on the draft operations; absent in
   * ListAgentVersions rows and in PublishAgentVersion's `version`.
   * @public
   */
  configuration?: AgentConfiguration | undefined;

  /**
   * The version's current ETag; send it as `If-Match` to change it. On `live`, it changes whenever
   * live moves to another version.
   * @public
   */
  etag: string;
}

/**
 * @public
 */
export interface ReplaceDraftVersionOutput {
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
   * The version's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The draft, replaced. It is the whole response body.
   * @public
   */
  version: AgentVersion;
}

/**
 * @public
 */
export interface ResetDraftVersionInput {
  /**
   * The agent whose draft is reset.
   * @public
   */
  agentId: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The draft's current ETag. A stale value is refused with 412. The SDKs will not send a call
   * without it; a raw HTTP request that leaves it out is refused with 428.
   * @public
   */
  ifMatch: string;

  /**
   * The version to reset the draft to: a version's ID or name, or `live`.
   * @public
   */
  from: string;
}

/**
 * @public
 */
export interface ResetDraftVersionOutput {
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
   * The version's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The draft, reset. It is the whole response body.
   * @public
   */
  version: AgentVersion;
}

/**
 * @public
 */
export interface SaveDraftVersionInput {
  /**
   * The agent whose draft is saved.
   * @public
   */
  agentId: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The ETag of the version copied: the draft's, or with `from` that version's. When given, a
   * version that has changed since is refused with 412. `*` compares no ETag, as if none were
   * sent.
   * @public
   */
  ifMatch?: string | undefined;

  /**
   * The version to copy instead of the draft: a version's ID or name, or `live`. The new version
   * is based on it, and the draft is unchanged.
   * @public
   */
  from?: string | undefined;

  /**
   * The new version's name, unique within the agent, and never `draft`, `live`, `latest` or `none`. A
   * name already used is refused with 409 `ALREADY_EXISTS`. Without one, the server names the
   * version `v<n>`, one more than the highest `v` number the agent has used.
   * @public
   */
  name?: string | undefined;

  /**
   * Why it was saved, at most 2,000 characters.
   * @public
   */
  note?: string | undefined;
}

/**
 * @public
 */
export interface SaveDraftVersionOutput {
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
   * The version's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The new version, as `/api/v3/agents/\{agentId\}/versions/\{name\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The new saved version. It is the whole response body.
   * @public
   */
  version: AgentVersion;
}

/**
 * The members of an agent configuration, shared by the configuration a version returns and by the
 * draft's update and replace operations.
 * @public
 */
export interface UpdateDraftVersionInput {
  /**
   * Who the agent is and how it behaves, and the text it follows at particular points in an
   * answer. Always present when read.
   * @public
   */
  guidance?: AgentGuidance | undefined;

  /**
   * The model for each job in an answer. A job left unset uses its default.
   * @public
   */
  models?: AgentModels | undefined;

  /**
   * The knowledge bases the agent searches, and how hard, at most 50, each at most once.
   * @public
   */
  knowledgeBases?: KnowledgeBaseBinding[] | undefined;

  /**
   * The policies the agent's policy reviews and checked phases use, at most 20. Exported as a
   * template variable.
   * @public
   */
  policies?: PolicyBinding[] | undefined;

  /**
   * The workspace's connectors the agent may use, at most 20. Exported as a template variable.
   * @public
   */
  connectors?: ConnectorBinding[] | undefined;

  /**
   * The phases a conversation moves through, and how they are grouped. Absent means one
   * conversational phase, `answer`.
   * @public
   */
  workflow?: AgentWorkflow | undefined;

  /**
   * How answers are shaped: follow-up questions, citations and media embeds.
   * @public
   */
  answers?: AnswerSettings | undefined;

  /**
   * How the chat looks and behaves: the input placeholder and the time zone.
   * @public
   */
  conversation?: ConversationSettings | undefined;

  /**
   * Whether people may attach documents in chat, how many and which kinds.
   * @public
   */
  attachments?: AttachmentSettings | undefined;

  /**
   * The guardrail that screens documents attached in chat. Exported as a template variable.
   * @public
   */
  contentSafety?: ContentSafety | undefined;

  /**
   * When true, the answer stream tells the caller which documents were withheld from them.
   * Defaults to false.
   * @public
   */
  revealsWithheldDocuments?: boolean | undefined;

  /**
   * Whether the agent remembers people between conversations. Absent means it does not.
   * @public
   */
  memory?: MemorySettings | undefined;

  /**
   * Whether the agent speaks its answers, and in which voice. Absent means the browser's own
   * voice.
   * @public
   */
  voice?: VoiceSettings | undefined;

  /**
   * A live video avatar that speaks for the agent. Absent means none.
   * @public
   */
  liveAvatar?: LiveAvatarSettings | undefined;

  /**
   * The page people see before and while they work through a stepped workflow, such as
   * onboarding. Absent means the agent has no such page.
   * @public
   */
  journey?: JourneySettings | undefined;

  /**
   * Whose permissions the agent's unattended runs use. Exported as a template variable. Absent
   * means the agent cannot run unattended.
   * @public
   */
  runAs?: RunAs | undefined;

  /**
   * What the agent's unattended runs tell people: the notice a host conversation shows while a run
   * works, the email sent when a run ends and nobody is watching, who receives it, and whether runs
   * count their progress. It applies to every run of this version, however it was started (by
   * another agent, the API, an SDK or a trigger), and the agent that starts a run cannot change it.
   * Absent: the platform's notice and emails, the default recipients, and no progress count.
   * @public
   */
  unattended?: UnattendedSettings | undefined;

  /**
   * The agent whose draft is edited.
   * @public
   */
  agentId: string;

  /**
   * The draft's current ETag, from a Get or an earlier update. When given, a draft that changed
   * since is refused with 412; without it, or with `*`, the change applies to the draft as it is.
   * @public
   */
  ifMatch?: string | undefined;

  /**
   * Draft members to return to their default, as paths.
   * @public
   */
  clear?: ClearableDraftField[] | undefined;
}

/**
 * @public
 */
export interface UpdateDraftVersionOutput {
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
   * The version's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The draft, changed. It is the whole response body.
   * @public
   */
  version: AgentVersion;
}

/**
 * @public
 */
export interface GetAgentInput {
  /**
   * The agent to get.
   * @public
   */
  agentId: string;
}

/**
 * @public
 */
export interface GetAgentOutput {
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
   * The agent's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The agent as it stands now. It is the whole response body.
   * @public
   */
  agent: Agent;
}

/**
 * @public
 */
export interface GetHistoryEntryInput {
  /**
   * The agent the entry belongs to.
   * @public
   */
  agentId: string;

  /**
   * The entry to get.
   * @public
   */
  historyEntryId: string;
}

/**
 * A live history entry. A list leaves `configuration` out; read one entry to get it.
 * @public
 */
export interface HistoryEntry {
  /**
   * The identifier GetHistoryEntry takes to read this entry with its configuration.
   * @public
   */
  id: string;

  /**
   * The agent whose live version changed.
   * @public
   */
  agentId: string;

  /**
   * The name of the version live pointed at after the change, when it has one.
   * @public
   */
  version?: string | undefined;

  /**
   * The identifier of the version live pointed at after the change.
   * @public
   */
  versionId: string;

  /**
   * The name of the version live pointed at before the change, when it has one. Absent for an
   * agent's first publish.
   * @public
   */
  previousVersion?: string | undefined;

  /**
   * The identifier of the version live pointed at before the change. Absent for an agent's first
   * publish.
   * @public
   */
  previousVersionId?: string | undefined;

  /**
   * What kind of change it was.
   * @public
   */
  kind: HistoryChangeKind;

  /**
   * When live changed.
   * @public
   */
  changedAt: Date;

  /**
   * Who changed it.
   * @public
   */
  changedBy: Actor;

  /**
   * The note written with the change.
   * @public
   */
  note?: string | undefined;

  /**
   * The members that differ between the version before the change and the version after it,
   * computed when the entry was written. Lists are compared by their items' keys.
   * @public
   */
  changedMembers?: string[] | undefined;

  /**
   * The configuration of the version live pointed at after the change (`versionId`). Present only
   * when the caller may read that version, as GetAgentVersion checks: the agent read grant for the
   * version live points at, and its `history` grant for any other. Absent otherwise, in a list, and
   * when that version no longer exists.
   * @public
   */
  configuration?: AgentConfiguration | undefined;
}

/**
 * @public
 */
export interface GetHistoryEntryOutput {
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
   * The history entry, with the configuration of the version it names. It is the whole
   * response body.
   * @public
   */
  historyEntry: HistoryEntry;
}

/**
 * @public
 */
export interface ListHistoryEntriesInput {
  /**
   * The agent whose live history to list.
   * @public
   */
  agentId: string;

  /**
   * The most entries to return, from 1 to 100. Defaults to 20.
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
export interface ListHistoryEntriesOutput {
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
   * This page of entries, newest first.
   * @public
   */
  items: HistoryEntry[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ListAgentsInput {
  /**
   * The most agents to return, from 1 to 100. Defaults to 20.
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
export interface ListAgentsOutput {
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
   * This page of agents.
   * @public
   */
  items: Agent[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ListConversationsInput {
  /**
   * The agent whose conversations to list.
   * @public
   */
  agentId: string;

  /**
   * The most conversations to return, from 1 to 100. Defaults to 20.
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
 * The work an agent did on one answer.
 * @public
 */
export interface AgentWorkActivity {
  /**
   * The model calls the agent made: the main measure of how much work the answer took.
   * @public
   */
  stepCount?: number | undefined;

  /**
   * The tools the agent called.
   * @public
   */
  toolCallCount?: number | undefined;

  /**
   * Tool calls that reported a failure.
   * @public
   */
  failedToolCallCount?: number | undefined;

  /**
   * Times the agent was set going again after it stopped before the work was done.
   * @public
   */
  continuationCount?: number | undefined;

  /**
   * Times the workflow moved to another phase, whether the agent moved it or it moved by itself.
   * @public
   */
  phaseChangeCount?: number | undefined;

  /**
   * Phase changes the workflow made by itself through an alternative exit, with no request from
   * the agent. Not known for an answer rebuilt from its record, which keeps no trace of them.
   * @public
   */
  automaticPhaseChangeCount?: number | undefined;

  /**
   * Times a phase's evidence gate refused to let the agent leave it.
   * @public
   */
  evidenceGateRefusalCount?: number | undefined;

  /**
   * Phase changes the evidence gate let through without agreeing they were earned: its judge was
   * unavailable or failed, or the phase had used up its refusals. Each is also a phase change. More
   * than none means a phase was left without passing on its evidence, which the answer's status
   * alone does not show.
   * @public
   */
  evidenceGateGiveUpCount?: number | undefined;

  /**
   * Field saves refused because the value matched none of the sources the field allows.
   * @public
   */
  provenanceRefusalCount?: number | undefined;

  /**
   * Claims that a phase's work was complete which its own record refused: required fields
   * missing, its action not taken, or policy verdicts still outstanding.
   * @public
   */
  completionRefusalCount?: number | undefined;

  /**
   * Field saves the attribution check sent back for the agent to correct.
   * @public
   */
  attributionRetryCount?: number | undefined;

  /**
   * Field saves the attribution check refused outright, because its budget was spent or its judge
   * was unavailable.
   * @public
   */
  attributionBlockCount?: number | undefined;

  /**
   * Tool calls refused because the tool belongs to another phase of the workflow.
   * @public
   */
  outOfPhaseToolCallCount?: number | undefined;

  /**
   * Times the agent stopped with neither the work done nor anything handed back.
   * @public
   */
  stallCount?: number | undefined;

  /**
   * Tool calls refused because the role the agent acted as may not make them.
   * @public
   */
  permissionRefusalCount?: number | undefined;

  /**
   * Calls to the tools of a connected service.
   * @public
   */
  connectorCallCount?: number | undefined;

  /**
   * Tool calls by tool name: which tools the agent relied on.
   * @public
   */
  toolCallsByName?: Record<string, number> | undefined;
}

/**
 * What access control, the answer's sources and the tool-call audit came to on one answer.
 * @public
 */
export interface AgentWorkGovernance {
  /**
   * Documents the agent asked for that knowledge-base access control refused it.
   * @public
   */
  deniedDocumentCount?: number | undefined;

  /**
   * Knowledge bases the agent asked for that access control refused it.
   * @public
   */
  deniedKnowledgeBaseCount?: number | undefined;

  /**
   * The citations the answer carried.
   * @public
   */
  citationCount?: number | undefined;

  /**
   * The documents attached when the answer began.
   * @public
   */
  attachmentCount?: number | undefined;

  /**
   * Tool calls the tool-call audit allowed.
   * @public
   */
  auditAllowedCount?: number | undefined;

  /**
   * Tool calls allowed because the audit itself failed. The audit lets a call through rather than
   * stop the work, so these were never checked.
   * @public
   */
  auditAllowedUncheckedCount?: number | undefined;

  /**
   * Tool calls the audit refused with a reason, which the agent could correct and try again.
   * @public
   */
  auditRefusalCount?: number | undefined;

  /**
   * Tool calls the audit blocked once the agent had used up its tries.
   * @public
   */
  auditBlockCount?: number | undefined;
}

/**
 * How long an answer took, from the moment the agent started planning it.
 * @public
 */
export interface AgentWorkLatency {
  /**
   * Milliseconds until the first words of the answer: how long a person watching waited.
   * @public
   */
  firstAnswerMs?: number | undefined;

  /**
   * Milliseconds until the answer ended.
   * @public
   */
  totalMs?: number | undefined;
}

/**
 * What an agent did while it wrote an answer: how long it took, the work it did, and what access
 * control and the answer's sources came to. Each figure is absent when it was not counted, for
 * example on an answer written before Caitlyn kept it.
 * @public
 */
export interface AgentWork {
  /**
   * How long the answer took.
   * @public
   */
  latency?: AgentWorkLatency | undefined;

  /**
   * The work the agent did: its steps, tool calls and workflow phases, and the checks that sent
   * work back or let it through.
   * @public
   */
  activity?: AgentWorkActivity | undefined;

  /**
   * What access control refused, what the answer cited, and what the tool-call audit decided.
   * @public
   */
  governance?: AgentWorkGovernance | undefined;
}

/**
 * A conversation between a caller and an agent version.
 * @public
 */
export interface Conversation {
  /**
   * The identifier every call about this conversation takes; it never changes.
   * @public
   */
  id: string;

  /**
   * The agent the conversation is with.
   * @public
   */
  agentId: string;

  /**
   * The version of the agent that answers: `live` or `draft`, or the version by its name now, or by
   * its ID when it has none, however it was asked for.
   * @public
   */
  version: string;

  /**
   * The conversation's title, when it has one yet.
   * @public
   */
  title?: string | undefined;

  /**
   * Whether an answer is being written now.
   * @public
   */
  status: ConversationStatus;

  /**
   * When the conversation was created.
   * @public
   */
  createdAt: Date;

  /**
   * When the last message was written.
   * @public
   */
  updatedAt?: Date | undefined;

  /**
   * What the agent did writing its latest answer: how long it took, its steps, tool calls and
   * phases, and what access control refused. Present once that answer has ended, to a caller who
   * may read the conversation's version, as an agent's builders can.
   * @public
   */
  latestWork?: AgentWork | undefined;
}

/**
 * @public
 */
export interface ListConversationsOutput {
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
   * This page of conversations, newest first.
   * @public
   */
  items: Conversation[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface UpdateAgentInput {
  /**
   * The agent to change.
   * @public
   */
  agentId: string;

  /**
   * The agent's current ETag. A stale value is refused with 412. The SDKs will not send a call
   * without it; a raw HTTP request that leaves it out is refused with 428.
   * @public
   */
  ifMatch: string;

  /**
   * The agent's new name, 1 to 128 characters.
   * @public
   */
  name?: string | undefined;

  /**
   * What the agent is for.
   * @public
   */
  description?: string | undefined;

  /**
   * How the agent looks. Replaces the whole avatar.
   * @public
   */
  avatar?: AgentAvatarInput | undefined;

  /**
   * Members to remove.
   * @public
   */
  clear?: ClearableAgentField[] | undefined;
}

/**
 * @public
 */
export interface UpdateAgentOutput {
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
   * The agent's new ETag.
   * @public
   */
  etag: string;

  /**
   * The agent, changed. It is the whole response body.
   * @public
   */
  agent: Agent;
}

/**
 * @public
 */
export interface ArchiveAgentVersionInput {
  /**
   * The agent whose version is archived.
   * @public
   */
  agentId: string;

  /**
   * The version to archive, by its ID or name: one that has been published.
   * @public
   */
  version: string;
}

/**
 * @public
 */
export interface ArchiveAgentVersionOutput {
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
   * The version's ETag. Archiving does not change it: the configuration is the same.
   * @public
   */
  etag: string;

  /**
   * The version, archived. It is the whole response body.
   * @public
   */
  version: AgentVersion;
}

/**
 * @public
 */
export interface CompareAgentVersionsInput {
  /**
   * The agent whose versions are compared.
   * @public
   */
  agentId: string;

  /**
   * The version compared from: `draft`, `live`, or a version's ID or name.
   * @public
   */
  version: string;

  /**
   * The version compared to: `draft`, `live`, or a version's ID or name.
   * @public
   */
  withVersion: string;
}

/**
 * One member that differs between two versions.
 * @public
 */
export interface AgentVersionChange {
  /**
   * The member, as a path.
   * @public
   */
  path: string;

  /**
   * Its value in the version compared from. Absent when the other version added it.
   * @public
   */
  before?: __DocumentType | undefined;

  /**
   * Its value in the version compared to. Absent when the other version removed it.
   * @public
   */
  after?: __DocumentType | undefined;
}

/**
 * @public
 */
export interface CompareAgentVersionsOutput {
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
   * One change per member that differs, in path order.
   * @public
   */
  changes: AgentVersionChange[];
}

/**
 * @public
 */
export interface CreateConversationInput {
  /**
   * The agent to talk to.
   * @public
   */
  agentId: string;

  /**
   * The version of the agent that answers: `live`, `draft`, or a version's ID or name.
   * @public
   */
  version: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * A title for the conversation. Absent means the app titles it from the first message.
   * @public
   */
  title?: string | undefined;
}

/**
 * @public
 */
export interface CreateConversationOutput {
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
   * The conversation, as `/api/v3/conversations/\{conversationId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The new conversation. It is the whole response body.
   * @public
   */
  conversation: Conversation;
}

/**
 * An upload attached to a message.
 * @public
 */
export interface AttachmentReference {
  /**
   * The upload holding the document.
   * @public
   */
  uploadId: string;
}

/**
 * One item of structured context, for example the page or record the person is looking at.
 * @public
 */
export interface ContextItem {
  /**
   * What kind of thing the item describes, for example `page`.
   * @public
   */
  type: string;

  /**
   * A short label the agent can refer to.
   * @public
   */
  label: string;

  /**
   * Where the item lives, when it has an address.
   * @public
   */
  uri?: string | undefined;

  /**
   * The item's data, as JSON. Counts towards the 16 KB limit.
   * @public
   */
  data?: __DocumentType | undefined;
}

/**
 * @public
 */
export interface CreateUnattendedRunInput {
  /**
   * The agent to run.
   * @public
   */
  agentId: string;

  /**
   * The version of the agent that runs: `live`, `draft`, or a version's ID or name.
   * @public
   */
  version: string;

  /**
   * Makes the request safe to retry: the same key returns the run it started. The SDKs
   * generate one per call when the caller does not supply one; pass your own business key so
   * that a retried webhook or a repeated schedule never starts a second run.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * What the run is asked to do, at most 32,000 characters.
   * @public
   */
  message: string;

  /**
   * Whether the run sends its version's email when it ends and nobody is watching. Set it to
   * false when your own system reports the result. Absent: true.
   * @public
   */
  sendEmail?: boolean | undefined;

  /**
   * Structured context for the run, at most 20 items and 16 KB in total, which the workflow
   * reads without asking anyone.
   * @public
   */
  context?: ContextItem[] | undefined;

  /**
   * Documents the run starts with. The version's `attachments` settings limit them. Each upload
   * must be the caller's, reserved for this agent version (CreateUpload with
   * `purpose.unattendedRun`), received and not yet used; otherwise the call is refused with 400
   * `VALIDATION_FAILED` at `/attachments/N/uploadId`, and nothing starts.
   * @public
   */
  attachments?: AttachmentReference[] | undefined;

  /**
   * A title for the run. Absent means the message, cut to fit.
   * @public
   */
  title?: string | undefined;

  /**
   * The run's start fields: a value for each field the version's entry phase gathers, by field
   * ID. The phase starts with them gathered, as if the agent had gathered them itself, so it
   * never asks for them. A field that is not optional must be given. An unknown field, a missing
   * or empty value, or a value outside the field's allowed values is refused with 400
   * `VALIDATION_FAILED` at `/fields/<fieldId>`, and nothing starts.
   * @public
   */
  fields?: Record<string, string> | undefined;
}

/**
 * The agent a run or trigger is of, and its version.
 * @public
 */
export interface UnattendedRunAgent {
  /**
   * The agent that runs; GetAgent reads it.
   * @public
   */
  id: string;

  /**
   * The version: `live` or `draft` when it was asked for so. A version asked for by its ID is shown
   * by its name now, or by its ID when it has none; one asked for by its name keeps that name. For
   * `live`, a run's `agentVersion` says which version that was when it started.
   * @public
   */
  version: string;
}

/**
 * What work is expected to cost, as a range, in the form the organisation sees its costs.
 * @public
 */
export interface Cost {
  /**
   * The lowest the cost is likely to be.
   * @public
   */
  low: number;

  /**
   * The highest the cost is likely to be.
   * @public
   */
  high: number;

  /**
   * Which form `low` and `high` are in: the one the organisation sees its costs in, `usd` for
   * dollars or `percent_of_plan` for usage.
   * @public
   */
  unit: CostUnit;
}

/**
 * Why a run failed.
 * @public
 */
export interface UnattendedRunFailure {
  /**
   * What kind of failure it was.
   * @public
   */
  code: UnattendedRunFailureCode;

  /**
   * What happened, in words.
   * @public
   */
  detail?: string | undefined;

  /**
   * The workflow phase the run stopped in, where that explains the failure.
   * @public
   */
  phase?: string | undefined;
}

/**
 * The conversation an agent started a run from.
 * @public
 */
export interface UnattendedRunHost {
  /**
   * The conversation; GetConversation reads it.
   * @public
   */
  conversationId: string;

  /**
   * The answer in that conversation whose tool call started the run. Absent on a replay started
   * from outside the conversation.
   * @public
   */
  messageId?: string | undefined;
}

/**
 * How far a run has got. The member names are an Operation's (OperationProgress).
 * @public
 */
export interface UnattendedRunProgress {
  /**
   * Units done.
   * @public
   */
  completed: number;

  /**
   * Units in all.
   * @public
   */
  total: number;

  /**
   * What a unit is: a phase, or a fine-grained unit of a policy review (ten to a policy section).
   * @public
   */
  unit: ProgressUnit;

  /**
   * What the run is doing now, for display, for example "Reviewing section 3: Data retention".
   * @public
   */
  label?: string | undefined;
}

/**
 * A document a message carries.
 * @public
 */
export interface MessageAttachment {
  /**
   * The document's name, as it was on the sender's machine.
   * @public
   */
  name: string;

  /**
   * The document's media type.
   * @public
   */
  contentType: string;

  /**
   * The document's size in bytes.
   * @public
   */
  byteSize: number;
}

/**
 * A conversation message an answer cites.
 * @public
 */
export interface CitedMessage {
  /**
   * The conversation the cited message is in; GetConversation reads it.
   * @public
   */
  conversationId: string;

  /**
   * The cited message, which ListMessages returns with the conversation's other messages.
   * @public
   */
  messageId: string;
}

/**
 * The words to find on a page to show a cited passage, with the words just around them.
 * @public
 */
export interface CitationQuote {
  /**
   * The words to find, as a reader sees them on the page.
   * @public
   */
  exact: string;

  /**
   * The words just before `exact` in the same paragraph, to tell repeats apart. Absent when none
   * were recorded.
   * @public
   */
  prefix?: string | undefined;

  /**
   * The words just after `exact` in the same paragraph. Absent when none were recorded.
   * @public
   */
  suffix?: string | undefined;
}

/**
 * Where a passage comes from: in an answer, the passage it cites; in a search, the passage found.
 *
 * To link to the passage, start from `sourceUrl`. `<sourceUrl>#<anchor>` opens the passage's
 * section. `#<anchor>` replaces any fragment already on `sourceUrl`.
 *
 * `<sourceUrl>#<anchor>:~:text=<prefix>-,<exact>,-<suffix>` also highlights the words in `quote`.
 * When there is no anchor, leave out only `<anchor>` and keep the `#`:
 * `<sourceUrl>#:~:text=<exact>`. When there is no anchor but `sourceUrl` already has a fragment, keep
 * that fragment, without any `:~:` and what follows it, and add `:~:text=` straight after it.
 * Leave out `<prefix>-,` or `,-<suffix>` when absent.
 *
 * Percent-encode each part, with `-`, `,` and `&` encoded too. When `exact` is longer than a few
 * words, write its first and last few words as `<first words>,<last words>`, which browsers match
 * across the passage. A browser that can't find the words, or doesn't support text fragments,
 * opens the section or the page as usual.
 *
 * Live events leave out `anchor`, `quote` and `sourceUrl` in some places where a read shows them:
 *
 * - `citation.added` never carries them.
 * - `message.completed` leaves them out when the answer could not be saved or read back in time.
 * - In WatchUnattendedRun, `message.completed` never carries them; `unattended_run.ended` has them
 *   in the run's `result`.
 * - In WatchWorkspaceEvents, a citation of a knowledge base document or a page of the Caitlyn
 *   documentation has them only for the conversation's owner in `message.completed`, and only for
 *   the caller who started the run in `unattended_run.status_changed`.
 *
 * ListMessages and GetUnattendedRun return all that the caller may see.
 * @public
 */
export interface Citation {
  /**
   * The citation's number, starting at 1: in an answer, the number its text cites; in a search,
   * the passage's place in the results.
   * @public
   */
  number: number;

  /**
   * The cited document. Absent when the citation is of something other than a knowledge base
   * document, and on an older citation saved before Caitlyn recorded which passage it came from.
   * @public
   */
  documentId?: string | undefined;

  /**
   * The knowledge base the document is in. Absent when `documentId` is.
   * @public
   */
  knowledgeBaseId?: string | undefined;

  /**
   * The cited document's name. Absent on some older citations, which were saved without one.
   * @public
   */
  documentName?: string | undefined;

  /**
   * The page the passage is on, starting at 1, for paged documents.
   * @public
   */
  pageNumber?: number | undefined;

  /**
   * The message the passage is from, when an answer cites what someone wrote in a conversation
   * rather than a document. For a run another agent started, it is a message of the host
   * conversation, which opens it there.
   * @public
   */
  message?: CitedMessage | undefined;

  /**
   * The `id` the published page (at `sourceUrl`) gives the nearest heading at or above the
   * passage, so `<sourceUrl>#<anchor>` opens its section. Present only for a Markdown document's
   * passage under a heading. In an answer, absent when the caller can't read the passage now,
   * and on `citation.added`.
   * @public
   */
  anchor?: string | undefined;

  /**
   * The words to find in the document to show the passage. For a Markdown document, a run of one
   * paragraph made for a URL text fragment, with the words around it; for other documents, the
   * passage as a reader sees it, with no `prefix` or `suffix`. In an answer, absent when the
   * caller can't read the passage now, and on `citation.added`; a connector's evidence is shown
   * only to the conversation's owner. Always absent on an older citation of a knowledge base
   * document, saved before Caitlyn recorded which passage it came from, whatever the caller can
   * read.
   * @public
   */
  quote?: CitationQuote | undefined;

  /**
   * The address the citation links to: the document's own `sourceUrl` when it has one, otherwise
   * the address of the web page the document was fetched from. Never a link that expires. Absent
   * when there is neither, and in an answer when the caller can't open the document now, and on
   * `citation.added`; GetDocumentDownload then opens the document. Always absent on an older
   * citation of a knowledge base document, saved before Caitlyn recorded which passage it came
   * from, whatever the caller can read: it has no `documentId` to download by either.
   * @public
   */
  sourceUrl?: string | undefined;
}

/**
 * A question an answer asked the person with a card, and whether it has been answered: the agent's
 * (an askVia card), a connector's while its background task runs (`connectorQuestion`), or a card
 * asking them to connect a connector (`connectMcp`). A connect card is settled by connecting in
 * Caitlyn, so SendMessage's `inputAnswers` refuses an answer to it.
 * @public
 */
export interface InputRequest {
  /**
   * The question's identifier, which SendMessage's `inputAnswers` answers it by.
   * @public
   */
  id: string;

  /**
   * The card, exactly as `input.requested` streamed it: for the agent's question, its tool,
   * `toolCallId` and input; for a connector's, `\{tool: "connectorQuestion", inputId, input\}`, whose
   * `input` names the connector and its tool, and holds what it asks (`message`, in its own words),
   * its `mode` (`form` or `url`), and its `requestedSchema` or the `url` it sends the person to.
   * @public
   */
  widget: __DocumentType;

  /**
   * Whether the question is still waiting.
   * @public
   */
  status: InputRequestStatus;

  /**
   * How it was answered, once it has been: the card's result as its tool defines it.
   * @public
   */
  answer?: __DocumentType | undefined;
}

/**
 * A tool call an answer made, as it ended.
 * @public
 */
export interface MessageToolCall {
  /**
   * The call's identifier, as `tool.started` and `tool.finished` named it.
   * @public
   */
  toolCallId: string;

  /**
   * The tool called.
   * @public
   */
  toolName: string;

  /**
   * The arguments the agent called it with, when they can be shown: else `argumentsOmitted` says why.
   * @public
   */
  arguments?: __DocumentType | undefined;

  /**
   * Why `arguments` is absent although the call was made with some.
   * @public
   */
  argumentsOmitted?: ToolArgumentsOmission | undefined;

  /**
   * How the call ended.
   * @public
   */
  status: ToolStatus;

  /**
   * The call's result, as the agent read it, when it can be shown: else `resultOmitted` says why.
   * A knowledge-base search's passages are only those from documents the caller may read now;
   * `resultWithheldCount` counts the others, which are left out.
   * @public
   */
  result?: __DocumentType | undefined;

  /**
   * The size of the call's whole result, in bytes of JSON, when it has one the caller may have. For a
   * `too_large` result stored outside the conversation it is the size Caitlyn stored; for one kept in it,
   * the size it would have as the caller reads it, passages put back.
   * @public
   */
  resultBytes?: number | undefined;

  /**
   * Why `result` is absent although the call has one.
   * @public
   */
  resultOmitted?: ToolResultOmission | undefined;

  /**
   * How many passages of the result were left out because the caller may not read their documents
   * now, or because their access cannot be checked: a knowledge-base search's passage with no reference
   * to its document, or a passage another agent's answer quoted. Absent when none were.
   * @public
   */
  resultWithheldCount?: number | undefined;
}

/**
 * A message in a conversation.
 * @public
 */
export interface Message {
  /**
   * The identifier that matches the message across its events and ListMessages.
   * @public
   */
  id: string;

  /**
   * Who wrote the message.
   * @public
   */
  role: MessageRole;

  /**
   * What the message says. For an answer, the whole text the deltas built up.
   * @public
   */
  text: string;

  /**
   * The agent version that wrote an answer, by its name, or by its ID when it has none.
   * @public
   */
  agentVersion?: string | undefined;

  /**
   * The passages an answer cites, in citation number order.
   * @public
   */
  citations?: Citation[] | undefined;

  /**
   * The documents the message carries, in the order they were sent.
   * @public
   */
  attachments?: MessageAttachment[] | undefined;

  /**
   * The tool calls an answer made, in order. Absent on a person's message and on an answer that
   * called none. On a `message.completed` streamed as the answer ends, also absent when the answer was
   * not saved in time, and in an unattended run's watch, whose `unattended_run.ended` carries them in
   * the run's `result`: read the answer with ListMessages. A question the agent asked with a card is in `inputRequests`, not here.
   * @public
   */
  toolCalls?: MessageToolCall[] | undefined;

  /**
   * The questions an answer asked with cards, in order, each as `input.requested` streamed it and
   * whether it has been answered. Absent when it asked none. A question the agent withdrew before
   * the answer ended is left out, though `input.requested` streamed it.
   * @public
   */
  inputRequests?: InputRequest[] | undefined;

  /**
   * When the message was written.
   * @public
   */
  createdAt: Date;
}

/**
 * What started a run.
 * @public
 */
export interface UnattendedRunStarter {
  /**
   * The kind of starter.
   * @public
   */
  type: UnattendedRunStarterType;

  /**
   * The person, the personal access token, the API client or the trigger. Absent on a run
   * recorded without it.
   * @public
   */
  id?: string | undefined;

  /**
   * The starter's name as people saw it when the run started: the person's name, the token's or
   * API client's name, or the trigger's title. Absent on runs recorded before v3 kept it.
   * @public
   */
  displayName?: string | undefined;
}

/**
 * The tokens a run used.
 * @public
 */
export interface UnattendedRunUsage {
  /**
   * Input tokens, including those read from the prompt cache.
   * @public
   */
  inputTokens: number;

  /**
   * The tokens the model wrote: the answers, the tool calls and the reasoning between them.
   * @public
   */
  outputTokens: number;

  /**
   * Input tokens read from the prompt cache.
   * @public
   */
  cacheReadTokens?: number | undefined;

  /**
   * Input tokens written to the prompt cache.
   * @public
   */
  cacheWriteTokens?: number | undefined;

  /**
   * The model that did most of the work.
   * @public
   */
  model?: string | undefined;
}

/**
 * An unattended run of an agent.
 * @public
 */
export interface UnattendedRun {
  /**
   * The identifier every call about this run takes; it never changes.
   * @public
   */
  id: string;

  /**
   * The agent that runs, and its version: `live` or `draft`, or the version (UnattendedRunAgent).
   * @public
   */
  agent: UnattendedRunAgent;

  /**
   * The version the run used, by its name, or by its ID when it has none: for `live`, the version
   * that was live when the run started.
   * @public
   */
  agentVersion?: string | undefined;

  /**
   * The role the run acts as: its permissions and document access. Absent on a run another agent
   * started for a person whose version names no role: that run acts with the person's own access,
   * narrowed to advancing its workflow.
   * @public
   */
  runAs?: RunAs | undefined;

  /**
   * What started the run: a person in the Caitlyn app, a personal access token, an API client or a
   * trigger. Absent on runs started before v3 recorded it.
   * @public
   */
  startedBy?: UnattendedRunStarter | undefined;

  /**
   * Whose authority the run was started with: the person behind a personal access token or a
   * browser sign-in, the person who created the API client a service token belongs to (with the
   * client), or, for a trigger's run, whoever last set the trigger up. Absent on runs started
   * before v3 recorded it.
   * @public
   */
  authorisedBy?: Actor | undefined;

  /**
   * The conversation whose agent started this run for a person, and which the run reports back to
   * when it ends. Present on a run another agent started (`startedBy.type` `agent`), and on its
   * replays. Whoever may read that conversation may follow the run.
   * @public
   */
  host?: UnattendedRunHost | undefined;

  /**
   * How far the run has got, when its version counts progress (`unattended.progress` in its
   * configuration). Absent until the run reports any, and on a version that does not count it,
   * when the run shows as working with no count.
   * @public
   */
  progress?: UnattendedRunProgress | undefined;

  /**
   * The notice to show people while the run works: the version's `unattended.notice`, or the
   * platform's. Present only while the run has not ended and someone will be emailed if nobody
   * is watching when it ends.
   * @public
   */
  notice?: string | undefined;

  /**
   * Whether the run sends its version's email when it ends and nobody is watching. A run another
   * agent started always does. It is for the host conversation's owner, and when someone the
   * conversation is shared with replays it, for that person too. Each of them is emailed unless they
   * themselves were watching the run through that conversation, signed in, when it ended. Anyone
   * else the conversation is shared with may watch the run, but does not count.
   * @public
   */
  sendEmail: boolean;

  /**
   * What the run was asked to do.
   * @public
   */
  prompt: string;

  /**
   * The run's title.
   * @public
   */
  title?: string | undefined;

  /**
   * Where the run is. `pending` and `running` mean it has not ended yet.
   * @public
   */
  status: UnattendedRunStatus;

  /**
   * Why the run failed. Present only when `status` is `failed`.
   * @public
   */
  failure?: UnattendedRunFailure | undefined;

  /**
   * The agent's last message: its answer, with the passages it cites. Present once the run has
   * ended with an answer, to a caller who may read the run's messages (`chat-session-messages.read`):
   * it is part of the run's transcript, as ListUnattendedRunMessages gives it.
   * @public
   */
  result?: Message | undefined;

  /**
   * The tokens the run used. Present only for callers who may see run costs, and only while the
   * organisation sees its costs in dollars: the token counts and the model name are enough to work
   * the cost out.
   * @public
   */
  usage?: UnattendedRunUsage | undefined;

  /**
   * What the run cost, in the form the organisation sees its costs: US dollars, or a share of its
   * monthly plan. `low` and `high` are both the run's cost. Present only for callers who may see run
   * costs (`chat-sessions.cost.view`, which a token needs the `costs:read` scope to carry), and absent
   * for everyone when the organisation does not show costs.
   * @public
   */
  cost?: Cost | undefined;

  /**
   * What the agent did in the run: how long it took, its steps, tool calls and phases, and the
   * checks that held it back or let it through. Present once the run has ended.
   * @public
   */
  work?: AgentWork | undefined;

  /**
   * The run this one repeats, when it was started with ReplayUnattendedRun.
   * @public
   */
  replayedFrom?: string | undefined;

  /**
   * The start fields the run began with, by field ID. A replay starts with the same ones.
   * @public
   */
  fields?: Record<string, string> | undefined;

  /**
   * When the run started.
   * @public
   */
  startedAt: Date;

  /**
   * When the server running it last confirmed it was still working. Present while it runs.
   * @public
   */
  heartbeatAt?: Date | undefined;

  /**
   * When the run ended.
   * @public
   */
  endedAt?: Date | undefined;

  /**
   * The run's ETag; send it as `If-Match` to rename it.
   * @public
   */
  etag: string;
}

/**
 * @public
 */
export interface CreateUnattendedRunOutput {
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
   * The run, as `/api/v3/unattended-runs/\{unattendedRunId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The run, as it stands when it has started. It is the whole response body.
   * @public
   */
  unattendedRun: UnattendedRun;
}

/**
 * A trigger's start field: its fixed value.
 * @public
 */
export interface TriggerFieldValue {
  /**
   * The value, the same for every run.
   * @public
   */
  value: string;
}

/**
 * Whose access a trigger's runs start with: a person, by their user ID.
 * @public
 */
export interface TriggerOwner {
  /**
   * The person. Yourself, or someone whose access is within your own.
   * @public
   */
  userId: string;
}

/**
 * When a schedule trigger fires.
 * @public
 */
export interface TriggerSchedule {
  /**
   * An EventBridge Scheduler expression: `cron(minutes hours day-of-month month day-of-week year)`
   * or `rate(value unit)`, at least five minutes apart.
   * @public
   */
  expression: string;

  /**
   * The time zone a `cron` expression is read in, as an IANA name. Absent means UTC.
   * @public
   */
  timeZone?: string | undefined;
}

/**
 * A webhook trigger's settings, when it is created or changed.
 * @public
 */
export interface TriggerWebhook {
  /**
   * The most deliveries it accepts in a minute, from 1 to 60. Defaults to 10. A delivery over the
   * limit is refused with 429 and `Retry-After`.
   * @public
   */
  maxDeliveriesPerMinute?: number | undefined;
}

/**
 * @public
 */
export interface CreateUnattendedRunTriggerInput {
  /**
   * The agent the trigger runs.
   * @public
   */
  agentId: string;

  /**
   * The version it runs: `live`, `draft`, or a version's ID or name.
   * @public
   */
  version: string;

  /**
   * Makes the request safe to retry.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * A name for the trigger, as people see it.
   * @public
   */
  title: string;

  /**
   * What each run is asked to do.
   * @public
   */
  message: string;

  /**
   * Whether each run the trigger starts sends its version's email when it ends and nobody is
   * watching. Absent: true.
   * @public
   */
  sendEmail?: boolean | undefined;

  /**
   * Structured context each run starts with. A webhook delivery's body is added to it.
   * @public
   */
  context?: ContextItem[] | undefined;

  /**
   * Documents each run starts with, each an upload reserved for this agent version
   * (CreateUpload with `purpose.unattendedRun`). The trigger keeps its own copy; each firing
   * attaches them to its run.
   * @public
   */
  attachments?: AttachmentReference[] | undefined;

  /**
   * Fire on a schedule. Give exactly one of `schedule` and `webhook`.
   * @public
   */
  schedule?: TriggerSchedule | undefined;

  /**
   * Fire when a signed webhook arrives. Give exactly one of `schedule` and `webhook`.
   * @public
   */
  webhook?: TriggerWebhook | undefined;

  /**
   * The start fields each run begins with, by field ID, each a fixed value. Checked as
   * CreateUnattendedRun checks them. A schedule must fix every field the version needs; a webhook
   * trigger's requests send the rest in their body's `fields`.
   * @public
   */
  fields?: Record<string, TriggerFieldValue> | undefined;

  /**
   * Whose access the trigger's runs start with. Absent: you. Another person only when their
   * access is within your own and they can sign in now, or the trigger is refused with 403.
   * @public
   */
  owner?: TriggerOwner | undefined;

  /**
   * Whether the trigger fires once it is created. Absent: true. Created with `enabled` false,
   * it keeps its schedule and secret and starts nothing until it is resumed.
   * @public
   */
  enabled?: boolean | undefined;
}

/**
 * A document a run started with.
 * @public
 */
export interface RunAttachment {
  /**
   * The attachment's identifier, which GetUnattendedRunAttachmentDownload takes.
   * @public
   */
  id: string;

  /**
   * The document's name, as it was on the sender's machine.
   * @public
   */
  name: string;

  /**
   * The document's media type.
   * @public
   */
  contentType: string;

  /**
   * The document's size in bytes.
   * @public
   */
  byteSize?: number | undefined;
}

/**
 * A webhook trigger's address and secret.
 * @public
 */
export interface TriggerWebhookDetails {
  /**
   * Where to send deliveries: SendUnattendedRunTriggerDelivery's address for this trigger.
   * @public
   */
  url: string;

  /**
   * The signing secret, as Standard Webhooks gives it (`whsec_…`). Present only in the response
   * that created or rotated it, and in a retry of the create with the same `Idempotency-Key`, which
   * answers the trigger's current secret. No other response shows it.
   * @public
   */
  secret?: string | undefined;

  /**
   * The most deliveries it accepts in a minute.
   * @public
   */
  maxDeliveriesPerMinute: number;

  /**
   * When the previous signing key stops being accepted, after a rotation.
   * @public
   */
  rotationOverlapEndsAt?: Date | undefined;
}

/**
 * A trigger that starts unattended runs.
 * @public
 */
export interface UnattendedRunTrigger {
  /**
   * The identifier every call about this trigger takes; it never changes.
   * @public
   */
  id: string;

  /**
   * The agent the trigger runs, and its version (UnattendedRunAgent).
   * @public
   */
  agent: UnattendedRunAgent;

  /**
   * The trigger's name.
   * @public
   */
  title: string;

  /**
   * What each run is asked to do.
   * @public
   */
  message: string;

  /**
   * Whether each run the trigger starts sends its version's email when it ends and nobody is
   * watching.
   * @public
   */
  sendEmail: boolean;

  /**
   * Structured context each run starts with.
   * @public
   */
  context?: ContextItem[] | undefined;

  /**
   * The documents each run starts with.
   * @public
   */
  attachments?: RunAttachment[] | undefined;

  /**
   * How the trigger fires.
   * @public
   */
  kind: UnattendedRunTriggerKind;

  /**
   * The schedule, for a `schedule` trigger.
   * @public
   */
  schedule?: TriggerSchedule | undefined;

  /**
   * The webhook's address and secret, for a `webhook` trigger.
   * @public
   */
  webhook?: TriggerWebhookDetails | undefined;

  /**
   * Whether the trigger fires. A trigger that is not enabled keeps its schedule and secret.
   * @public
   */
  enabled: boolean;

  /**
   * Why the trigger was paused by Caitlyn rather than by a person: its owner can no longer
   * start these runs. Present only while it is paused for that reason; resuming it clears it.
   * @public
   */
  pausedReason?: UnattendedRunTriggerPausedReason | undefined;

  /**
   * The start fields each run begins with, by field ID.
   * @public
   */
  fields?: Record<string, TriggerFieldValue> | undefined;

  /**
   * Who created the trigger. Absent on triggers created before v3 recorded it.
   * @public
   */
  createdBy?: Actor | undefined;

  /**
   * Whose access the trigger's runs start with. Changes only when `owner` is set.
   * @public
   */
  owner?: Actor | undefined;

  /**
   * Who last changed the trigger, resuming it included. Absent on a trigger never changed.
   * @public
   */
  lastEditedBy?: Actor | undefined;

  /**
   * When `lastEditedBy` changed it.
   * @public
   */
  lastEditedAt?: Date | undefined;

  /**
   * When a schedule trigger fires next, while it is enabled.
   * @public
   */
  nextFiringAt?: Date | undefined;

  /**
   * When the trigger last started a run.
   * @public
   */
  lastFiredAt?: Date | undefined;

  /**
   * When the trigger was created.
   * @public
   */
  createdAt: Date;

  /**
   * When the trigger was last changed.
   * @public
   */
  updatedAt?: Date | undefined;

  /**
   * The trigger's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;
}

/**
 * @public
 */
export interface CreateUnattendedRunTriggerOutput {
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
   * The trigger, as `/api/v3/unattended-run-triggers/\{unattendedRunTriggerId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The new trigger. It is the whole response body. A webhook trigger's carries its signing
   * secret, this once.
   * @public
   */
  unattendedRunTrigger: UnattendedRunTrigger;
}

/**
 * @public
 */
export interface DeleteAgentVersionInput {
  /**
   * The agent whose version is deleted.
   * @public
   */
  agentId: string;

  /**
   * The version to delete, by its ID or name.
   * @public
   */
  version: string;

  /**
   * `true` deletes the unattended run triggers in this workspace that run the version, then
   * the version. Without it, a version a trigger uses is refused with 409 `VERSION_IN_USE`,
   * listing the triggers. It needs what deleting a trigger needs, `unattended-runs.create` and
   * `settings.unattended-runs.view`. It covers triggers only: anything else that uses the
   * version still refuses it, and so does a trigger another workspace made on a shared agent.
   * The triggers go first, so a delete that fails part way leaves the version in place, never a
   * trigger on a version that is gone.
   * @public
   */
  deleteTriggers?: boolean | undefined;
}

/**
 * @public
 */
export interface DeleteAgentVersionOutput {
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
export interface GetAgentVersionInput {
  /**
   * The agent whose version is read.
   * @public
   */
  agentId: string;

  /**
   * `draft`, `live`, or a version's ID or name.
   * @public
   */
  version: string;
}

/**
 * @public
 */
export interface GetAgentVersionOutput {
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
   * The version's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The version as it stands now. It is the whole response body.
   * @public
   */
  version: AgentVersion;
}

/**
 * @public
 */
export interface ListAgentVersionsInput {
  /**
   * The agent whose versions to list.
   * @public
   */
  agentId: string;

  /**
   * The most versions to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;

  /**
   * The statuses to list. Defaults to `draft`, `published` and `live`; name `archived` to include,
   * or list only, archived versions. A cursor is valid only with the statuses it was made with.
   * @public
   */
  status?: VersionStatus[] | undefined;
}

/**
 * @public
 */
export interface ListAgentVersionsOutput {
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
   * This page of versions, newest first.
   * @public
   */
  items: AgentVersion[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface PublishAgentVersionInput {
  /**
   * The agent whose version is published.
   * @public
   */
  agentId: string;

  /**
   * The version to publish: a version's ID or name, or `draft`.
   * @public
   */
  version: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * Live's current ETag. When given and stale, the publish is refused with 412. `*` matches
   * only when live already points at a version, so a first publish that sends it is refused
   * with 412; guard a first publish with `expectedLive: none` instead.
   * @public
   */
  ifMatch?: string | undefined;

  /**
   * The version the caller expects live to point at now, by its ID or name, or `none` before the
   * agent's first publish. When live points elsewhere, the publish is refused with 412.
   * @public
   */
  expectedLive?: string | undefined;

  /**
   * When publishing `draft`: the name of the new version the draft is kept as. Without one,
   * the server names it `v<n>`, one more than the highest `v` number the agent has used.
   * Refused with 400 `VALIDATION_FAILED` for any other version. A name already used by this
   * agent is refused with 409 `ALREADY_EXISTS`.
   * @public
   */
  name?: string | undefined;

  /**
   * Why it was published, recorded in the live history entry, at most 2,000 characters.
   * @public
   */
  note?: string | undefined;
}

/**
 * Which version live points at, and since when.
 * @public
 */
export interface LiveState {
  /**
   * The name of the version live points at, when it has one.
   * @public
   */
  version?: string | undefined;

  /**
   * The identifier of the version live points at.
   * @public
   */
  versionId: string;

  /**
   * When live was pointed at it.
   * @public
   */
  publishedAt: Date;

  /**
   * Who pointed live at it.
   * @public
   */
  publishedBy: Actor;
}

/**
 * @public
 */
export interface PublishAgentVersionOutput {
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
   * Live's new ETag.
   * @public
   */
  etag: string;

  /**
   * Live after the publish.
   * @public
   */
  live: LiveState;

  /**
   * The version live now points at.
   * @public
   */
  version: AgentVersion;

  /**
   * The history entry the publish wrote.
   * @public
   */
  historyEntry: HistoryEntry;
}

/**
 * @public
 */
export interface RestoreAgentVersionInput {
  /**
   * The agent whose version is restored.
   * @public
   */
  agentId: string;

  /**
   * The version to restore, by its ID or name: an archived one.
   * @public
   */
  version: string;
}

/**
 * @public
 */
export interface RestoreAgentVersionOutput {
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
   * The version's ETag. Restoring does not change it.
   * @public
   */
  etag: string;

  /**
   * The version, restored. It is the whole response body.
   * @public
   */
  version: AgentVersion;
}

/**
 * The members of an agent configuration, shared by the configuration a version returns and by the
 * draft's update and replace operations.
 * @public
 */
export interface UpdateAgentVersionInput {
  /**
   * Who the agent is and how it behaves, and the text it follows at particular points in an
   * answer. Always present when read.
   * @public
   */
  guidance?: AgentGuidance | undefined;

  /**
   * The model for each job in an answer. A job left unset uses its default.
   * @public
   */
  models?: AgentModels | undefined;

  /**
   * The knowledge bases the agent searches, and how hard, at most 50, each at most once.
   * @public
   */
  knowledgeBases?: KnowledgeBaseBinding[] | undefined;

  /**
   * The policies the agent's policy reviews and checked phases use, at most 20. Exported as a
   * template variable.
   * @public
   */
  policies?: PolicyBinding[] | undefined;

  /**
   * The workspace's connectors the agent may use, at most 20. Exported as a template variable.
   * @public
   */
  connectors?: ConnectorBinding[] | undefined;

  /**
   * The phases a conversation moves through, and how they are grouped. Absent means one
   * conversational phase, `answer`.
   * @public
   */
  workflow?: AgentWorkflow | undefined;

  /**
   * How answers are shaped: follow-up questions, citations and media embeds.
   * @public
   */
  answers?: AnswerSettings | undefined;

  /**
   * How the chat looks and behaves: the input placeholder and the time zone.
   * @public
   */
  conversation?: ConversationSettings | undefined;

  /**
   * Whether people may attach documents in chat, how many and which kinds.
   * @public
   */
  attachments?: AttachmentSettings | undefined;

  /**
   * The guardrail that screens documents attached in chat. Exported as a template variable.
   * @public
   */
  contentSafety?: ContentSafety | undefined;

  /**
   * When true, the answer stream tells the caller which documents were withheld from them.
   * Defaults to false.
   * @public
   */
  revealsWithheldDocuments?: boolean | undefined;

  /**
   * Whether the agent remembers people between conversations. Absent means it does not.
   * @public
   */
  memory?: MemorySettings | undefined;

  /**
   * Whether the agent speaks its answers, and in which voice. Absent means the browser's own
   * voice.
   * @public
   */
  voice?: VoiceSettings | undefined;

  /**
   * A live video avatar that speaks for the agent. Absent means none.
   * @public
   */
  liveAvatar?: LiveAvatarSettings | undefined;

  /**
   * The page people see before and while they work through a stepped workflow, such as
   * onboarding. Absent means the agent has no such page.
   * @public
   */
  journey?: JourneySettings | undefined;

  /**
   * Whose permissions the agent's unattended runs use. Exported as a template variable. Absent
   * means the agent cannot run unattended.
   * @public
   */
  runAs?: RunAs | undefined;

  /**
   * What the agent's unattended runs tell people: the notice a host conversation shows while a run
   * works, the email sent when a run ends and nobody is watching, who receives it, and whether runs
   * count their progress. It applies to every run of this version, however it was started (by
   * another agent, the API, an SDK or a trigger), and the agent that starts a run cannot change it.
   * Absent: the platform's notice and emails, the default recipients, and no progress count.
   * @public
   */
  unattended?: UnattendedSettings | undefined;

  /**
   * The agent whose version is edited.
   * @public
   */
  agentId: string;

  /**
   * The version to edit, by its ID or name: one in `draft` status.
   * @public
   */
  version: string;

  /**
   * The version's current ETag, from a Get or an earlier edit. A stale value is refused with
   * 412. The SDKs will not send a call without it; a raw HTTP request that leaves it out is
   * refused with 428.
   * @public
   */
  ifMatch: string;

  /**
   * Members to return to their default, as paths.
   * @public
   */
  clear?: ClearableDraftField[] | undefined;
}

/**
 * @public
 */
export interface UpdateAgentVersionOutput {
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
   * The version's new ETag; send it as `If-Match` to change it again.
   * @public
   */
  etag: string;

  /**
   * The version, changed. It is the whole response body.
   * @public
   */
  version: AgentVersion;
}

/**
 * Mixpanel settings, as read.
 * @public
 */
export interface MixpanelSettings {
  /**
   * Whether usage is sent to Mixpanel. With no token saved, it goes to Caitlyn's own project;
   * set this to `false` to send none.
   * @public
   */
  enabled: boolean;

  /**
   * Whether a Mixpanel token is saved. The token itself is never returned.
   * @public
   */
  tokenSaved: boolean;
}

/**
 * A tracking script.
 * @public
 */
export interface TrackingScriptSettings {
  /**
   * The script's `https://` URL. Anything else is refused with `ORIGIN_NOT_VALID`. Needed when the
   * workspace has no tracking script yet.
   * @public
   */
  url?: string | undefined;

  /**
   * Whether the script also loads when the workspace is embedded in another site.
   * @public
   */
  loadsInEmbeds?: boolean | undefined;
}

/**
 * A workspace's analytics, as read.
 * @public
 */
export interface AnalyticsSettings {
  /**
   * A script loaded on the workspace's pages, such as a Google Analytics tag. Absent when there is
   * none.
   * @public
   */
  trackingScript?: TrackingScriptSettings | undefined;

  /**
   * Sending the workspace's usage to Mixpanel: to the customer's own project when a token is saved,
   * otherwise to Caitlyn's.
   * @public
   */
  mixpanel: MixpanelSettings;
}

/**
 * Changes to a workspace's Mixpanel settings.
 * @public
 */
export interface MixpanelSettingsChanges {
  /**
   * Whether usage is sent to Mixpanel. Set it to `false` to stop sending usage: clearing the token
   * alone sends it to Caitlyn's own project instead.
   * @public
   */
  enabled?: boolean | undefined;

  /**
   * The Mixpanel project token. It is kept and never returned. Clear it to remove it, after which
   * usage goes to Caitlyn's own project while `enabled` is `true`.
   * @public
   */
  token?: string | undefined;
}

/**
 * Changes to a workspace's analytics.
 * @public
 */
export interface AnalyticsSettingsChanges {
  /**
   * A script loaded on the workspace's pages. Clear it to load none.
   * @public
   */
  trackingScript?: TrackingScriptSettings | undefined;

  /**
   * Changes to the Mixpanel settings.
   * @public
   */
  mixpanel?: MixpanelSettingsChanges | undefined;
}

/**
 * A file a run produced.
 * @public
 */
export interface Artefact {
  /**
   * The identifier GetUnattendedRunArtefactDownload takes to fetch the file.
   * @public
   */
  id: string;

  /**
   * The name to save the file under, as the run gave it, for example `supplier-contract-review.pdf`.
   * @public
   */
  fileName: string;

  /**
   * The file's media type.
   * @public
   */
  contentType: string;

  /**
   * The file's size in bytes.
   * @public
   */
  byteSize?: number | undefined;

  /**
   * When the run produced it.
   * @public
   */
  createdAt: Date;
}

/**
 * One item a caller adds to a batch.
 * @public
 */
export interface IngestionItemInput {
  /**
   * What the item does to its document. Defaults to `ingest`.
   * @public
   */
  action?: IngestionItemAction | undefined;

  /**
   * The document's path: its folder and name, for example `/hr/leave-policy.pdf`. A re-upload at a
   * path is a new version of the document there.
   * @public
   */
  path?: string | undefined;

  /**
   * The caller's own key for the document. When given, it identifies the document wherever it is,
   * so a renamed file keeps its document.
   * @public
   */
  externalId?: string | undefined;

  /**
   * For described content: the base64-encoded SHA-256 of the bytes.
   * @public
   */
  sha256?: string | undefined;

  /**
   * For described content: the size of the bytes, at most 2 GB.
   * @public
   */
  byteSize?: number | undefined;

  /**
   * For described content: the media type of the bytes.
   * @public
   */
  contentType?: string | undefined;

  /**
   * For fetched content: the `http` or `https` address the server fetches the bytes from while
   * planning, at most 100 MB. Needs the files create permission, which the server checks when the
   * item is added.
   * @public
   */
  fetchUrl?: string | undefined;

  /**
   * The address a citation of the document links to. Defaults to `fetchUrl` when that is an `https`
   * address; with an `http` `fetchUrl` and no `sourceUrl`, the document has none.
   * @public
   */
  sourceUrl?: string | undefined;

  /**
   * Values for the metadata fields the knowledge base defines, checked as CreateDocument checks
   * them, and kept as sent. Every key supplied is locked on the document, so ingestion's own
   * metadata extraction never replaces it. A `null` value is refused.
   * @public
   */
  metadata?: Record<string, __DocumentType> | undefined;

  /**
   * Keys the knowledge base does not define, within the limits on ExtraMetadata. A `null` value is
   * refused.
   * @public
   */
  extraMetadata?: Record<string, __DocumentType> | undefined;
}

/**
 * @public
 */
export interface BatchCreateIngestionBatchItemsInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch to add to.
   * @public
   */
  ingestionBatchId: string;

  /**
   * The items, at most 10,000.
   * @public
   */
  items: IngestionItemInput[];

  /**
   * True when these are the last items: the batch then stops taking items and is planned.
   * Defaults to false.
   * @public
   */
  last?: boolean | undefined;
}

/**
 * An existing document a planned item refers to.
 * @public
 */
export interface DocumentMatch {
  /**
   * The existing document the item would act on.
   * @public
   */
  documentId: string;

  /**
   * Where that document is now, which may differ from the item's path.
   * @public
   */
  path: string;

  /**
   * The document's current version number.
   * @public
   */
  version?: number | undefined;

  /**
   * The base64-encoded SHA-256 of the document's current bytes.
   * @public
   */
  sha256?: string | undefined;

  /**
   * For `changed`: the earlier version whose bytes the item's equal.
   * @public
   */
  sameAsVersion?: number | undefined;
}

/**
 * An ingestion batch item.
 * @public
 */
export interface IngestionBatchItem {
  /**
   * What the item does to its document. Defaults to `ingest`.
   * @public
   */
  action?: IngestionItemAction | undefined;

  /**
   * The document's path: its folder and name, for example `/hr/leave-policy.pdf`. A re-upload at a
   * path is a new version of the document there.
   * @public
   */
  path?: string | undefined;

  /**
   * The caller's own key for the document. When given, it identifies the document wherever it is,
   * so a renamed file keeps its document.
   * @public
   */
  externalId?: string | undefined;

  /**
   * For described content: the base64-encoded SHA-256 of the bytes.
   * @public
   */
  sha256?: string | undefined;

  /**
   * For described content: the size of the bytes, at most 2 GB.
   * @public
   */
  byteSize?: number | undefined;

  /**
   * For described content: the media type of the bytes.
   * @public
   */
  contentType?: string | undefined;

  /**
   * For fetched content: the `http` or `https` address the server fetches the bytes from while
   * planning, at most 100 MB. Needs the files create permission, which the server checks when the
   * item is added.
   * @public
   */
  fetchUrl?: string | undefined;

  /**
   * The address a citation of the document links to. Defaults to `fetchUrl` when that is an `https`
   * address; with an `http` `fetchUrl` and no `sourceUrl`, the document has none.
   * @public
   */
  sourceUrl?: string | undefined;

  /**
   * Values for the metadata fields the knowledge base defines, checked as CreateDocument checks
   * them, and kept as sent. Every key supplied is locked on the document, so ingestion's own
   * metadata extraction never replaces it. A `null` value is refused.
   * @public
   */
  metadata?: Record<string, __DocumentType> | undefined;

  /**
   * Keys the knowledge base does not define, within the limits on ExtraMetadata. A `null` value is
   * refused.
   * @public
   */
  extraMetadata?: Record<string, __DocumentType> | undefined;

  /**
   * The identifier every call about this item takes, within its batch.
   * @public
   */
  id: string;

  /**
   * What the plan found. Absent until the batch is planned.
   * @public
   */
  outcome?: IngestionItemOutcome | undefined;

  /**
   * For `conflict`: why the plan could not decide. For `fetch_failed`: why the fetch failed.
   * @public
   */
  reason?: IngestionItemReason | undefined;

  /**
   * For `unchanged`: true when the supplied `metadata`, `extraMetadata`, `sourceUrl` or
   * `externalId` differ from the document's, or when a supplied `metadata` value equals the stored
   * one but is not yet locked (writing it locks it).
   * @public
   */
  metadataChanged?: boolean | undefined;

  /**
   * The existing documents the outcome refers to. Never a document the caller may not read.
   * @public
   */
  matches?: DocumentMatch[] | undefined;

  /**
   * What will be done: set by the policy, or by hand with UpdateIngestionBatchItem.
   * @public
   */
  resolution?: IngestionItemResolution | undefined;

  /**
   * Where the item is. `draft` before Start.
   * @public
   */
  status: IngestionItemStatus;

  /**
   * After Start, for an item awaiting upload: the key to upload its bytes to, under the batch's
   * upload policy.
   * @public
   */
  objectKey?: string | undefined;

  /**
   * The document the item made or changed.
   * @public
   */
  documentId?: string | undefined;

  /**
   * The document version the item made or changed.
   * @public
   */
  version?: number | undefined;

  /**
   * Why the item failed, as a stable code: for example `UPLOAD_EXPIRED` (no bytes arrived by the
   * batch's `uploadsExpireAt`), `CHECKSUM_MISMATCH`, `PERMISSION_DENIED`, for `new_version`
   * `VALIDATION_FAILED` (another file type) or `DOCUMENT_INGESTION_IN_PROGRESS`, a `METADATA_*`
   * code (the knowledge base refused the item's `metadata`), `ALREADY_EXISTS` (another document
   * holds the item's `externalId`), `TARGET_IN_USE` (another batch or a run holds the document),
   * `SERVICE_UNAVAILABLE` (its ingestion could not be started), or a document's failure code.
   * Present only when `status` is `failed`.
   * @public
   */
  failureCode?: string | undefined;

  /**
   * What went wrong, written for the integrator. Present only when `status` is `failed`.
   * @public
   */
  failureDetail?: string | undefined;

  /**
   * The item's ETag; send it as `If-Match` to resolve it.
   * @public
   */
  etag: string;
}

/**
 * The result of adding one item.
 * @public
 */
export interface ItemCreateResult {
  /**
   * The item's position in the request, from 0.
   * @public
   */
  index: number;

  /**
   * Whether the item was added.
   * @public
   */
  status: ItemCreateStatus;

  /**
   * The item, when `created`.
   * @public
   */
  item?: IngestionBatchItem | undefined;

  /**
   * Why it failed, as a stable code. Present only when `failed`.
   * @public
   */
  code?: string | undefined;

  /**
   * What went wrong, written for the integrator. Present only when `failed`.
   * @public
   */
  detail?: string | undefined;
}

/**
 * @public
 */
export interface BatchCreateIngestionBatchItemsOutput {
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
   * One result per item, in request order.
   * @public
   */
  results: ItemCreateResult[];
}

/**
 * @public
 */
export interface BatchDeleteDocumentsInput {
  /**
   * The knowledge base the documents are in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The documents to delete: 1 to 100 identifiers, each at most once.
   * @public
   */
  documentIds: string[];
}

/**
 * The result of deleting one document in a batch.
 * @public
 */
export interface DocumentDeleteResult {
  /**
   * The document the result is for.
   * @public
   */
  documentId: string;

  /**
   * Whether the delete was accepted.
   * @public
   */
  status: DocumentDeleteStatus;

  /**
   * Why it failed, as a stable code, for example `NOT_FOUND` or `SERVICE_UNAVAILABLE`. Present only when
   * `failed`.
   * @public
   */
  code?: string | undefined;

  /**
   * What went wrong, written for the integrator. Present only when `failed`.
   * @public
   */
  detail?: string | undefined;
}

/**
 * @public
 */
export interface BatchDeleteDocumentsOutput {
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
   * One result per identifier, in request order.
   * @public
   */
  results: DocumentDeleteResult[];
}

/**
 * @public
 */
export interface ListMessagesInput {
  /**
   * The conversation whose messages to list.
   * @public
   */
  conversationId: string;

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
export interface ListMessagesOutput {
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
export interface GetToolCallInput {
  /**
   * The conversation the answer is in.
   * @public
   */
  conversationId: string;

  /**
   * The answer that made the call.
   * @public
   */
  messageId: string;

  /**
   * The call, as `toolCalls` names it.
   * @public
   */
  toolCallId: string;
}

/**
 * @public
 */
export interface GetToolCallOutput {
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
   * The call, with its whole result where the caller may have it.
   * @public
   */
  toolCall: MessageToolCall;
}

/**
 * @public
 */
export interface GetConversationInput {
  /**
   * The conversation to get.
   * @public
   */
  conversationId: string;
}

/**
 * @public
 */
export interface GetConversationOutput {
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
   * The conversation as it stands now. It is the whole response body.
   * @public
   */
  conversation: Conversation;
}

/**
 * An answer to one question the agent asked with a card.
 * @public
 */
export interface InputAnswer {
  /**
   * The question answered: `widget.toolCallId` of its `input.requested` event, or its `id` in
   * the answer's `inputRequests`.
   * @public
   */
  inputId: string;

  /**
   * What the person did with the question.
   * @public
   */
  action: InputAnswerAction;

  /**
   * The answer. For a form (`askViaForm`, or a connector's question with `mode` `form`), each
   * field's value by its name: text for `askViaForm`, and for a connector's form the type its
   * `requestedSchema` gives the field. For any other card, the card's result as its tool defines it,
   * for example `\{"selection": "yes"\}` for `askViaButtons`. Required when `action` is `accept` on a
   * form or card, absent for a connector's page (`mode` `url`), and never with `decline` or
   * `cancel`.
   * @public
   */
  values?: __DocumentType | undefined;
}

/**
 * @public
 */
export interface SendMessageInput {
  /**
   * The conversation to send to.
   * @public
   */
  conversationId: string;

  /**
   * The message, at most 32,000 characters. Leave it out to send only `attachments`: the agent
   * is then asked to use them, and the conversation shows the message as its documents alone. A
   * call with neither, and no `inputAnswers`, is refused with 400 `VALIDATION_FAILED` at `/message`.
   * @public
   */
  message?: string | undefined;

  /**
   * Structured context for this message only, at most 20 items and 16 KB in total. Not
   * stored on the conversation.
   * @public
   */
  context?: ContextItem[] | undefined;

  /**
   * Documents the message carries. The answering agent version's `attachments.maxFiles`
   * limits the whole conversation: a message carrying more than `maxFiles` on its own is
   * refused with 400 `VALIDATION_FAILED` at `/attachments`, and an upload that would take the
   * conversation over its limit with 400 `VALIDATION_FAILED` at `/attachments/N/uploadId`.
   * Each upload must be the caller's, reserved for this conversation (CreateUpload with
   * `purpose.conversationId`), received and not yet used; otherwise the call is refused with
   * 400 `VALIDATION_FAILED` at `/attachments/N/uploadId`. Each upload is used up when the
   * message is saved.
   * @public
   */
  attachments?: AttachmentReference[] | undefined;

  /**
   * Answers questions instead of sending a message, each by its `inputId` (`input.requested`, or
   * `inputRequests` on an answer in ListMessages). Not with `message`, `attachments` or `context`,
   * and not both kinds of question at once: either is refused with 400 `VALIDATION_FAILED` at
   * `/inputAnswers`, as is a question that is not open, or `values` a question does not accept.
   *
   * - **The agent's questions** (askVia cards, whose widget's `tool` starts `askVia`): every open
   *   question of the conversation's latest answer is answered together, recorded as the person's
   *   own exactly as Caitlyn's chat records them, and the answer carries on from them in this
   *   call's stream (`message.started` names the same answer). One left open is refused; questions
   *   answered meanwhile get 409 `CONFLICT`.
   * - **A connector's questions** while its background task runs (widget `tool`
   *   `connectorQuestion`): each answer goes to the connector, never to the agent, and the stream
   *   says so with `input.answered`. It then carries the conversation's next answer, which is the
   *   agent reporting the task once it ends, and ends with that answer's `message.completed`. A
   *   task can run for hours, longer than a stream stays open: reconnect with WatchConversation and
   *   `Last-Event-ID`, as for any stream the server ends early. One answered or no longer waited
   *   for gets 409 `CONFLICT`.
   * @public
   */
  inputAnswers?: InputAnswer[] | undefined;
}

/**
 * @public
 */
export interface SendMessageOutput {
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
   * The answer, as a stream of `ConversationEvent` events.
   * @public
   */
  events: StreamingBlobTypes;
}

/**
 * @public
 */
export interface WatchConversationInput {
  /**
   * The conversation whose answer to re-attach to.
   * @public
   */
  conversationId: string;

  /**
   * The `id` of the last event received. Absent means from the start of the answer.
   * @public
   */
  lastEventId?: string | undefined;
}

/**
 * @public
 */
export interface WatchConversationOutput {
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
   * The rest of the answer, as a stream of `ConversationEvent` events.
   * @public
   */
  events: StreamingBlobTypes;
}

/**
 * @public
 */
export interface WatchWorkspaceEventsInput {
  /**
   * The event types to receive.
   * @public
   */
  types?: string[] | undefined;

  /**
   * The conversations to receive events about.
   * @public
   */
  conversationIds?: string[] | undefined;

  /**
   * The agents whose unattended runs to receive events about, for example to follow one agent's
   * runs as they start and end.
   * @public
   */
  agentIds?: string[] | undefined;

  /**
   * Carry on after this event. Absent means from now.
   * @public
   */
  after?: string | undefined;

  /**
   * The `id` of the last event received, sent by a reconnecting client in place of `after`.
   * @public
   */
  lastEventId?: string | undefined;
}

/**
 * @public
 */
export interface WatchWorkspaceEventsOutput {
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
   * The events, as a stream of `WorkspaceEvent` events.
   * @public
   */
  events: StreamingBlobTypes;
}

/**
 * @public
 */
export interface GetCallerInput {}

/**
 * The identifier and name of an organisation.
 * @public
 */
export interface OrganisationSummary {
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
}

/**
 * @public
 */
export interface GetCallerOutput {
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
   * The person the credential acts for. Absent for an API client's own credential, which
   * acts for no person.
   * @public
   */
  userId?: string | undefined;

  /**
   * The API client the credential was issued to: an API client's own credential, or an
   * application a person signed in to with OAuth. Absent otherwise.
   * @public
   */
  apiClientId?: string | undefined;

  /**
   * The person's name, or the API client's name when no person is involved.
   * @public
   */
  displayName: string;

  /**
   * What kind of credential made the request.
   * @public
   */
  credential: CredentialKind;

  /**
   * The scopes the credential was granted, in no particular order. Empty for a browser
   * sign-in, which scopes do not limit; what the caller may do still depends on its roles.
   * @public
   */
  scopes: string[];

  /**
   * The organisation the credential belongs to.
   * @public
   */
  organisation: OrganisationSummary;
}

/**
 * The passages next to each one a search finds.
 * @public
 */
export interface NearbyPassages {
  /**
   * Whether they are returned. Defaults to false.
   * @public
   */
  enabled: boolean;

  /**
   * How many on each side, from 0 to 2. Defaults to 1.
   * @public
   */
  count?: number | undefined;
}

/**
 * Transcripts of audio and video documents.
 * @public
 */
export interface TranscriptSettings {
  /**
   * Whether a citation shows the transcript beside the player. Defaults to true.
   * @public
   */
  enabled: boolean;
}

/**
 * A knowledge base's optional features.
 * @public
 */
export interface KnowledgeBaseFeatures {
  /**
   * Whether a search also returns the passages next to each one it finds.
   * @public
   */
  nearbyPassages?: NearbyPassages | undefined;

  /**
   * Whether audio and video citations show their transcripts.
   * @public
   */
  transcripts?: TranscriptSettings | undefined;
}

/**
 * A knowledge base's default search settings.
 * @public
 */
export interface RetrievalDefaults {
  /**
   * How many passages each search retrieves, from 1 to 50.
   * @public
   */
  resultsPerSearch?: number | undefined;

  /**
   * The lowest similarity score a passage needs, from 0 to 1.
   * @public
   */
  minimumMatch?: number | undefined;

  /**
   * The lowest relevance an evaluated passage needs, from 0 to 1.
   * @public
   */
  minimumRelevance?: number | undefined;
}

/**
 * The settings a caller sets on a knowledge base, shared by its create and update.
 * @public
 */
export interface CreateKnowledgeBaseInput {
  /**
   * The knowledge base's name, 1 to 128 characters.
   * @public
   */
  name: string;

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
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;
}

/**
 * How many of a knowledge base's documents need attention.
 * @public
 */
export interface DocumentCounts {
  /**
   * Documents being processed.
   * @public
   */
  processingCount: number;

  /**
   * Documents whose latest attempt failed.
   * @public
   */
  failedCount: number;

  /**
   * Documents processed in an older way than the newest, which `ReprocessDocuments` would update.
   * @public
   */
  outOfDateCount?: number | undefined;
}

/**
 * How a knowledge base reads and searches its documents.
 * @public
 */
export interface KnowledgeBaseEngine {
  /**
   * The model that turns passages into search vectors.
   * @public
   */
  embeddingModel: string;

  /**
   * What the embedding model reads from each passage.
   * @public
   */
  reads: EngineInput;

  /**
   * The size of each search vector.
   * @public
   */
  dimensionCount: number;

  /**
   * The AWS Region the model runs in, for example `ap-southeast-2`.
   * @public
   */
  region: string;

  /**
   * How passages are matched to a search. Layout-aware search is turned on with
   * EnableLayoutAwareSearch.
   * @public
   */
  searchType: SearchType;
}

/**
 * A knowledge base: documents an agent can search, with their settings.
 * @public
 */
export interface KnowledgeBase {
  /**
   * The identifier every call about this knowledge base takes.
   * @public
   */
  id: string;

  /**
   * What people see the knowledge base called in the app.
   * @public
   */
  name: string;

  /**
   * What the knowledge base holds, in words for the people who use it.
   * @public
   */
  description?: string | undefined;

  /**
   * What the knowledge base holds, in the words an agent reads to decide when to search it. Shown
   * only to callers who may change the knowledge base.
   * @public
   */
  agentDescription?: string | undefined;

  /**
   * Where the knowledge base is in its lifecycle.
   * @public
   */
  status: KnowledgeBaseStatus;

  /**
   * How many documents are processing, and how many failed, counting each document's latest
   * attempt. Totals for the whole knowledge base, including documents the caller cannot read.
   * @public
   */
  documentCounts?: DocumentCounts | undefined;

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
   * How the knowledge base reads and searches its documents. Read-only, and shown only to callers
   * who may change the knowledge base.
   * @public
   */
  engine?: KnowledgeBaseEngine | undefined;

  /**
   * When the knowledge base was created.
   * @public
   */
  createdAt: Date;

  /**
   * When the knowledge base's settings last changed.
   * @public
   */
  updatedAt: Date;

  /**
   * The knowledge base's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;
}

/**
 * @public
 */
export interface CreateKnowledgeBaseOutput {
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
   * The knowledge base, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The knowledge base's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The new knowledge base. It is the whole response body.
   * @public
   */
  knowledgeBase: KnowledgeBase;
}

/**
 * @public
 */
export interface DeleteKnowledgeBaseInput {
  /**
   * The knowledge base to delete.
   * @public
   */
  knowledgeBaseId: string;
}

/**
 * Why an Operation failed: a problem with a stable code.
 * @public
 */
export interface OperationError {
  /**
   * What went wrong, as a stable code.
   * @public
   */
  code: string;

  /**
   * What went wrong and what to do, written for the integrator.
   * @public
   */
  detail?: string | undefined;
}

/**
 * A range of numbers, low to high.
 * @public
 */
export interface NumberRange {
  /**
   * The low end.
   * @public
   */
  low: number;

  /**
   * The high end.
   * @public
   */
  high: number;
}

/**
 * How long is left.
 * @public
 */
export interface Eta {
  /**
   * Seconds left, as a range.
   * @public
   */
  seconds: NumberRange;
}

/**
 * An enrichment that did not complete. It never fails the document.
 * @public
 */
export interface PartialFailure {
  /**
   * The part of the document the enrichment was for, where there is one.
   * @public
   */
  targetId?: string | undefined;

  /**
   * What went wrong, as a stable code.
   * @public
   */
  code: string;

  /**
   * What went wrong, written for the integrator.
   * @public
   */
  detail?: string | undefined;
}

/**
 * How far an Operation's work has got.
 * @public
 */
export interface OperationProgress {
  /**
   * Units of work done.
   * @public
   */
  completed: number;

  /**
   * Units of work in all, when known.
   * @public
   */
  total?: number | undefined;

  /**
   * Units of work that failed.
   * @public
   */
  failedCount?: number | undefined;

  /**
   * What `completed`, `failedCount` and `total` count.
   * @public
   */
  unit: ProgressUnit;
}

/**
 * What an Operation's work is on.
 * @public
 */
export interface OperationTarget {
  /**
   * What kind of thing `id` names.
   * @public
   */
  type: OperationTargetType;

  /**
   * The thing's identifier.
   * @public
   */
  id: string;

  /**
   * The knowledge base it is in, for a document or folder.
   * @public
   */
  knowledgeBaseId?: string | undefined;
}

/**
 * Background work that continues after the request that started it: a job, as the building blocks
 * see it. Read it, wait on it or watch it; never start the work again to find out how it went. An
 * Operation is kept for at least 7 days after it ends.
 * @public
 */
export interface Operation {
  /**
   * The identifier GetOperation, WatchOperation and CancelOperation take.
   * @public
   */
  id: string;

  /**
   * What kind of work it is.
   * @public
   */
  kind: OperationKind;

  /**
   * Where the work is.
   * @public
   */
  status: OperationStatus;

  /**
   * What the work is on.
   * @public
   */
  target?: OperationTarget | undefined;

  /**
   * How far the work has got, where it can say.
   * @public
   */
  progress?: OperationProgress | undefined;

  /**
   * How far the work has got, from 0 to 100, weighted by how long each part takes; never moves
   * back.
   * @public
   */
  percent?: number | undefined;

  /**
   * How long is left, once the work has run long enough to say.
   * @public
   */
  eta?: Eta | undefined;

  /**
   * What the work has cost so far. Present only for callers who may see cost, and absent for
   * everyone when the organisation does not show costs.
   * @public
   */
  costSoFar?: Cost | undefined;

  /**
   * When the work was requested.
   * @public
   */
  createdAt: Date;

  /**
   * When the work started.
   * @public
   */
  startedAt?: Date | undefined;

  /**
   * When the Operation last changed.
   * @public
   */
  updatedAt?: Date | undefined;

  /**
   * When the work ended. Present once `status` is final.
   * @public
   */
  endedAt?: Date | undefined;

  /**
   * Who asked for the work.
   * @public
   */
  createdBy?: Actor | undefined;

  /**
   * Why the work failed. Present only when `status` is `failed`.
   * @public
   */
  error?: OperationError | undefined;

  /**
   * Parts of the work that did not complete, at most the first 100. They never fail the whole.
   * @public
   */
  partialFailures?: PartialFailure[] | undefined;
}

/**
 * @public
 */
export interface DeleteKnowledgeBaseOutput {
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
   * The Operation, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}/operations/\{operationId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The Operation that tracks the deletion.
   * @public
   */
  operation: Operation;
}

/**
 * @public
 */
export interface CancelDocumentProcessingInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document whose work to stop.
   * @public
   */
  documentId: string;
}

/**
 * Why a document failed, as a stable code and a message telling the caller what to do.
 * @public
 */
export interface DocumentFailure {
  /**
   * What went wrong.
   * @public
   */
  code: DocumentFailureCode;

  /**
   * What went wrong and what to do, written for the integrator. The same for every document
   * with the same code.
   * @public
   */
  message: string;
}

/**
 * The newest version of a document, when it is not the current one.
 * @public
 */
export interface LatestVersion {
  /**
   * The version's number.
   * @public
   */
  number: number;

  /**
   * Where it is in processing. It carries no `status` (DocumentVersionStatus), as its standing is
   * not fixed: usually `newer` than the current version, `older` once an earlier version is
   * restored as current, or `current` itself. GetDocumentVersion with `latest` gives it.
   * @public
   */
  processingStatus: DocumentStatus;

  /**
   * While `processingStatus` is `processing`, what the server is doing, for display only.
   * @public
   */
  stage?: string | undefined;

  /**
   * Why it failed. Present only when `processingStatus` is `failed`.
   * @public
   */
  failure?: DocumentFailure | undefined;

  /**
   * When it was added.
   * @public
   */
  createdAt: Date;
}

/**
 * What the work on a document was expected to take and cost.
 * @public
 */
export interface ProcessingEstimate {
  /**
   * How long it was expected to take, in seconds.
   * @public
   */
  durationSeconds: NumberRange;

  /**
   * What it was expected to cost. Absent for callers who may not see cost, or when the organisation
   * does not show costs.
   * @public
   */
  cost?: Cost | undefined;

  /**
   * True once refined from what ingestion measured of this document.
   * @public
   */
  refined: boolean;
}

/**
 * The work running on one document.
 * @public
 */
export interface DocumentProcessing {
  /**
   * What the work running on the document is doing.
   * @public
   */
  kind: ProcessingKind;

  /**
   * The stage the work is at, for display. Open: stages are added as ingestion changes.
   * @public
   */
  stage?: ProcessingStep | undefined;

  /**
   * How far the work has got, from 0 to 100, as the server weights it by how long each stage takes:
   * never moving back, and 100 only once the document can be searched. Clients show this figure,
   * easing between reports, and never compute their own.
   * @public
   */
  percent: number;

  /**
   * How long is left, once the work has run long enough to say.
   * @public
   */
  eta?: Eta | undefined;

  /**
   * What the work was expected to take and cost: first from the file, then refined from what
   * ingestion measured.
   * @public
   */
  estimate?: ProcessingEstimate | undefined;

  /**
   * When the work started.
   * @public
   */
  startedAt: Date;

  /**
   * When the progress last changed.
   * @public
   */
  updatedAt: Date;
}

/**
 * One document in a knowledge base, stable across new uploads of new bytes.
 * @public
 */
export interface Document {
  /**
   * The identifier every call about this document takes; it stays the same across new versions.
   * @public
   */
  id: string;

  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document's name, as people see it.
   * @public
   */
  name: string;

  /**
   * The folder the document is in.
   * @public
   */
  folder: string;

  /**
   * Where the current version is in processing. A document is not a version: this is the current
   * version's `processingStatus`, never a version's `status` (`current`, `newer` or `older`).
   * @public
   */
  status: DocumentStatus;

  /**
   * While `processing`, what the server is doing, for display only.
   * @public
   */
  stage?: string | undefined;

  /**
   * The media type of the current bytes.
   * @public
   */
  contentType?: string | undefined;

  /**
   * The size of the current bytes, in bytes.
   * @public
   */
  byteSize?: number | undefined;

  /**
   * The base64-encoded SHA-256 of the current bytes.
   * @public
   */
  sha256?: string | undefined;

  /**
   * The current version's number. Absent until the first version is indexed.
   * @public
   */
  version?: number | undefined;

  /**
   * How many versions the document has.
   * @public
   */
  versionCount?: number | undefined;

  /**
   * The newest version, when it is not the current one: uploading, processing or failed. Shown only
   * to callers who may add versions.
   * @public
   */
  latestVersion?: LatestVersion | undefined;

  /**
   * The address a citation of this document links to.
   * @public
   */
  sourceUrl?: string | undefined;

  /**
   * The caller's own key for the document, unique within the knowledge base.
   * @public
   */
  externalId?: string | undefined;

  /**
   * Values for the metadata fields the knowledge base defines, including `title`, `summary`,
   * `keywords`, `author` and `publishedDate`.
   * @public
   */
  metadata?: Record<string, __DocumentType> | undefined;

  /**
   * Keys the knowledge base does not define. Stored and returned, but never searched on or given to
   * an agent.
   * @public
   */
  extraMetadata?: Record<string, __DocumentType> | undefined;

  /**
   * Who may read the document.
   * @public
   */
  readers?: Readers | undefined;

  /**
   * When `readers` is `inherit`: the folder whose readers apply.
   * @public
   */
  inheritedFrom?: string | undefined;

  /**
   * True when a newer way of processing documents is available, and processing the document again
   * would use it.
   * @public
   */
  outOfDate?: boolean | undefined;

  /**
   * The number of pages, for a paged document.
   * @public
   */
  pageCount?: number | undefined;

  /**
   * How long it plays, in seconds, for audio and video.
   * @public
   */
  durationSeconds?: number | undefined;

  /**
   * The work running on the document, while there is some: what kind, which stage, how far it has
   * got and how long is left. Absent when nothing is running.
   * @public
   */
  processing?: DocumentProcessing | undefined;

  /**
   * When the document was created.
   * @public
   */
  createdAt: Date;

  /**
   * When the document or its bytes last changed.
   * @public
   */
  updatedAt: Date;

  /**
   * Enrichments that did not complete (a picture description, metadata extraction, a table).
   * They never fail the document. At most the first 100.
   * @public
   */
  partialFailures?: PartialFailure[] | undefined;

  /**
   * Why the document could not be made searchable. Present only when `status` is `failed`; a
   * document that is searchable with gaps lists them in `partialFailures` instead.
   * @public
   */
  failure?: DocumentFailure | undefined;

  /**
   * The document's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;
}

/**
 * @public
 */
export interface CancelDocumentProcessingOutput {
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
   * The document's ETag.
   * @public
   */
  etag: string;

  /**
   * The document as it stands after the request. It is the whole response body.
   * @public
   */
  document: Document;
}

/**
 * The document settings a caller sets, shared by CreateDocument and UpdateDocument.
 * @public
 */
export interface CreateDocumentInput {
  /**
   * The address a citation of this document links to: `https`, at most 2,048 characters. Changing
   * it needs no processing.
   * @public
   */
  sourceUrl?: string | undefined;

  /**
   * The caller's own key for the document, unique within the knowledge base. A key another document
   * has is refused with 409 `ALREADY_EXISTS`.
   * @public
   */
  externalId?: string | undefined;

  /**
   * Values for the metadata fields the knowledge base defines. Each value is checked against its
   * field's definition and the whole request is refused with 422 when any is wrong:
   * `METADATA_FIELD_UNDEFINED`, `METADATA_VALUE_INVALID` or `METADATA_FIELD_PASSAGE_SCOPED`, each
   * with a JSON pointer. A value set here is kept as sent: processing never replaces it.
   * @public
   */
  metadata?: Record<string, __DocumentType> | undefined;

  /**
   * Keys the knowledge base does not define, within the limits on ExtraMetadata; breaking one is
   * refused with 422 `METADATA_LIMIT_EXCEEDED`.
   * @public
   */
  extraMetadata?: Record<string, __DocumentType> | undefined;

  /**
   * The knowledge base to add the document to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The upload holding the document's bytes. Each upload can be used once. Refused with 400
   * `VALIDATION_FAILED` when the bytes are not the file type the document's name says.
   * @public
   */
  uploadId: string;

  /**
   * The folder to put the document in.
   * @public
   */
  folder: string;

  /**
   * What the document is called in the knowledge base and in citations. Absent means the
   * uploaded file's name. A name without an extension is given the one the upload's content
   * type maps to, because ingestion reads the file type from it. Refused with 400
   * `VALIDATION_FAILED` when the type maps to no extension, or when the extension is one a
   * knowledge base cannot ingest.
   * @public
   */
  name?: string | undefined;
}

/**
 * @public
 */
export interface CreateDocumentOutput {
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
   * The document, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}/documents/\{documentId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The document's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The document in its initial state.
   * @public
   */
  document: Document;

  /**
   * The Operation that tracks ingestion.
   * @public
   */
  operation: Operation;
}

/**
 * @public
 */
export interface CreateDocumentVersionInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document to add a version to.
   * @public
   */
  documentId: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The document's ETag. When given, a document that has changed since is refused with 412.
   * @public
   */
  ifMatch?: string | undefined;

  /**
   * The upload holding the new bytes. Each upload can be used once.
   * @public
   */
  uploadId: string;

  /**
   * Why the version was added, at most 2,000 characters.
   * @public
   */
  note?: string | undefined;
}

/**
 * One version of a document's bytes.
 * @public
 */
export interface DocumentVersion {
  /**
   * The version's number: `1` is the first.
   * @public
   */
  number: number;

  /**
   * The document the version belongs to.
   * @public
   */
  documentId: string;

  /**
   * Where the version stands against the version search uses: `current`, `newer` or `older`.
   * Worked out when it is read, never stored. Not the document's `status`, which is processing.
   * @public
   */
  status: DocumentVersionStatus;

  /**
   * Where the version is in processing.
   * @public
   */
  processingStatus: DocumentStatus;

  /**
   * While `processingStatus` is `processing`, what the server is doing, for display only.
   * @public
   */
  stage?: string | undefined;

  /**
   * The media type of the version's bytes.
   * @public
   */
  contentType?: string | undefined;

  /**
   * The size of the version's bytes, in bytes.
   * @public
   */
  byteSize?: number | undefined;

  /**
   * The base64-encoded SHA-256 of the version's bytes.
   * @public
   */
  sha256?: string | undefined;

  /**
   * The note written when the version was added.
   * @public
   */
  note?: string | undefined;

  /**
   * Why the version failed. Present only when `processingStatus` is `failed`.
   * @public
   */
  failure?: DocumentFailure | undefined;

  /**
   * When the version was added.
   * @public
   */
  createdAt: Date;
}

/**
 * @public
 */
export interface CreateDocumentVersionOutput {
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
   * The version, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}/documents/\{documentId\}/versions/\{number\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * What adding the version did, given how its bytes compare with the document's versions.
   * @public
   */
  result: VersionResult;

  /**
   * The version that was made, matched or restored.
   * @public
   */
  version: DocumentVersion;

  /**
   * The Operation that tracks ingestion. Absent when `result` is `unchanged`.
   * @public
   */
  operation?: Operation | undefined;
}

/**
 * @public
 */
export interface DeleteDocumentInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document to delete.
   * @public
   */
  documentId: string;
}

/**
 * @public
 */
export interface DeleteDocumentOutput {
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
   * The document's ETag.
   * @public
   */
  etag: string;

  /**
   * The document, now `deleting`. It is the whole response body.
   * @public
   */
  document: Document;
}

/**
 * @public
 */
export interface DeleteDocumentVersionInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document whose version is deleted.
   * @public
   */
  documentId: string;

  /**
   * The number of the version to delete. `current` and `latest` are refused with 400
   * `VALIDATION_FAILED`. The current version itself is refused, as above.
   * @public
   */
  version: string;
}

/**
 * @public
 */
export interface DeleteDocumentVersionOutput {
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
export interface GetDocumentVersionInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document whose version is read.
   * @public
   */
  documentId: string;

  /**
   * The version: a number, `current` or `latest`.
   * @public
   */
  version: string;
}

/**
 * @public
 */
export interface GetDocumentVersionOutput {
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
   * The version as it stands now. It is the whole response body.
   * @public
   */
  version: DocumentVersion;
}

/**
 * @public
 */
export interface ListDocumentVersionsInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document whose versions to list.
   * @public
   */
  documentId: string;

  /**
   * The most versions to return, from 1 to 100. Defaults to 20.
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
export interface ListDocumentVersionsOutput {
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
   * This page of versions, newest first.
   * @public
   */
  items: DocumentVersion[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * What a client read of a file before uploading it.
 * @public
 */
export interface IngestionHints {
  /**
   * Pages, for a paged document.
   * @public
   */
  pageCount?: number | undefined;

  /**
   * Pages with a text layer.
   * @public
   */
  textPageCount?: number | undefined;

  /**
   * Pages that are mostly graphics.
   * @public
   */
  graphicPageCount?: number | undefined;

  /**
   * Pages with no text layer, read from the image.
   * @public
   */
  scannedPageCount?: number | undefined;

  /**
   * Pictures to describe.
   * @public
   */
  pictureCount?: number | undefined;

  /**
   * Seconds of audio or video.
   * @public
   */
  mediaSeconds?: number | undefined;

  /**
   * Characters, for a Markdown or Word document.
   * @public
   */
  characterCount?: number | undefined;
}

/**
 * A file described for an estimate, before it is uploaded.
 * @public
 */
export interface UploadDescription {
  /**
   * The name the file will be uploaded with.
   * @public
   */
  name: string;

  /**
   * The file's media type.
   * @public
   */
  contentType: string;

  /**
   * The file's size in bytes.
   * @public
   */
  byteSize: number;

  /**
   * What the SDK could read of the file cheaply, which makes the estimate closer.
   * @public
   */
  hints?: IngestionHints | undefined;
}

/**
 * @public
 */
export interface EstimateDocumentVersionInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document whose file would be replaced.
   * @public
   */
  documentId: string;

  /**
   * The new file, described.
   * @public
   */
  file: UploadDescription;

  /**
   * The note the new version would carry. It does not change the estimate.
   * @public
   */
  note?: string | undefined;
}

/**
 * @public
 */
export interface EstimateDocumentVersionOutput {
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
   * The documents the job would work on.
   * @public
   */
  documentCount: number;

  /**
   * The pages in them, where known.
   * @public
   */
  pageCount?: number | undefined;

  /**
   * The seconds of audio and video in them, where known.
   * @public
   */
  mediaSeconds?: number | undefined;

  /**
   * Documents whose length could not be told, priced as a typical file.
   * @public
   */
  unknownLengthDocumentCount?: number | undefined;

  /**
   * How long the job would take, in seconds.
   * @public
   */
  durationSeconds: NumberRange;

  /**
   * What the job would cost. Present only for callers who may see cost: those who may open the
   * knowledge base's settings. Absent for everyone when the organisation does not show costs. The
   * documents, pages and time are always given.
   * @public
   */
  cost?: Cost | undefined;

  /**
   * What is particular to the job, for example a fill-in's passages to read, or the improvements
   * reprocessing would bring.
   * @public
   */
  details?: __DocumentType | undefined;
}

/**
 * @public
 */
export interface EstimateReprocessDocumentsInput {
  /**
   * The knowledge base whose documents would be processed again.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * True for every document processed in an older way than the newest.
   * @public
   */
  outOfDate?: boolean | undefined;

  /**
   * Particular documents, 1 to 100.
   * @public
   */
  documentIds?: string[] | undefined;
}

/**
 * @public
 */
export interface EstimateReprocessDocumentsOutput {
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
   * The documents the job would work on.
   * @public
   */
  documentCount: number;

  /**
   * The pages in them, where known.
   * @public
   */
  pageCount?: number | undefined;

  /**
   * The seconds of audio and video in them, where known.
   * @public
   */
  mediaSeconds?: number | undefined;

  /**
   * Documents whose length could not be told, priced as a typical file.
   * @public
   */
  unknownLengthDocumentCount?: number | undefined;

  /**
   * How long the job would take, in seconds.
   * @public
   */
  durationSeconds: NumberRange;

  /**
   * What the job would cost. Present only for callers who may see cost: those who may open the
   * knowledge base's settings. Absent for everyone when the organisation does not show costs. The
   * documents, pages and time are always given.
   * @public
   */
  cost?: Cost | undefined;

  /**
   * What is particular to the job, for example a fill-in's passages to read, or the improvements
   * reprocessing would bring.
   * @public
   */
  details?: __DocumentType | undefined;
}

/**
 * @public
 */
export interface GetDocumentInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document to get.
   * @public
   */
  documentId: string;
}

/**
 * @public
 */
export interface GetDocumentOutput {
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
   * The document's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The document as it stands now. It is the whole response body.
   * @public
   */
  document: Document;
}

/**
 * @public
 */
export interface GetDocumentContentInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document to download.
   * @public
   */
  documentId: string;

  /**
   * The version to download: a number, `current` (the default) or `latest`.
   * @public
   */
  version?: string | undefined;
}

/**
 * @public
 */
export interface GetDocumentContentOutput {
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
   * The address of the bytes, which the client follows.
   * @public
   */
  location: string;

  /**
   * The same address, for a client that does not follow redirects.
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
export interface GetDocumentDownloadInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document to download.
   * @public
   */
  documentId: string;

  /**
   * The version to download: a number, `current` (the default) or `latest`.
   * @public
   */
  version?: string | undefined;
}

/**
 * @public
 */
export interface GetDocumentDownloadOutput {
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
export interface ListDocumentsInput {
  /**
   * The knowledge base to list.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The most documents to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;

  /**
   * The order: `folder`, `name`, `updatedAt` or `byteSize`, comma-separated, with a leading `-`
   * for descending (for example `-updatedAt`). Defaults to `folder,name`. Any other field is
   * refused with 400 `UNKNOWN_SORT`.
   * @public
   */
  sort?: string | undefined;

  /**
   * Only documents directly in this folder, or below it with `deep`.
   * @public
   */
  folder?: string | undefined;

  /**
   * When true, with `filter[folder][eq]`, every document below the folder, not only those
   * directly in it. Defaults to false.
   * @public
   */
  deep?: boolean | undefined;

  /**
   * Only documents whose name contains this text, ignoring case.
   * @public
   */
  q?: string | undefined;

  /**
   * Only documents with this status.
   * @public
   */
  status?: DocumentStatus | undefined;

  /**
   * Only documents whose name starts with this text.
   * @public
   */
  namePrefix?: string | undefined;

  /**
   * Only the document with this `externalId`.
   * @public
   */
  externalId?: string | undefined;

  /**
   * Only documents whose media type starts with this text, for example `audio/`.
   * @public
   */
  contentTypePrefix?: string | undefined;

  /**
   * Only documents whose current bytes have this base64-encoded SHA-256. Percent-encode the
   * value in the query string: `+` as `%2B`, `/` as `%2F` and `=` as `%3D`.
   * @public
   */
  sha256?: string | undefined;

  /**
   * Only documents that are (`true`) or are not (`false`) processed in an older way than the
   * newest.
   * @public
   */
  outOfDate?: boolean | undefined;
}

/**
 * @public
 */
export interface ListDocumentsOutput {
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
   * This page of documents.
   * @public
   */
  items: Document[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface ReprocessDocumentsInput {
  /**
   * The knowledge base whose documents are processed again.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * True for every document processed in an older way than the newest. Exactly one of
   * `outOfDate` and `documentIds`.
   * @public
   */
  outOfDate?: boolean | undefined;

  /**
   * Particular documents, 1 to 100.
   * @public
   */
  documentIds?: string[] | undefined;
}

/**
 * Work running on a knowledge base: ingesting documents, filling in fields, reprocessing, layout-aware
 * search, a folder change or an access change. The building blocks call it an Operation. Each reports
 * on the knowledge base's watch: ingests and fill-ins through the ingestion progress feed, and
 * layout-aware search from its own record.
 *
 * Deleting the thing a job works on stops the job, which ends `cancelled`.
 * @public
 */
export interface Job {
  /**
   * The identifier GetOperation, WatchOperation and CancelOperation take.
   * @public
   */
  id: string;

  /**
   * What kind of work it is.
   * @public
   */
  kind: OperationKind;

  /**
   * Where the work is.
   * @public
   */
  status: OperationStatus;

  /**
   * What the work is on.
   * @public
   */
  target?: OperationTarget | undefined;

  /**
   * How far the work has got, where it can say.
   * @public
   */
  progress?: OperationProgress | undefined;

  /**
   * How far the work has got, from 0 to 100, weighted by how long each part takes; never moves
   * back.
   * @public
   */
  percent?: number | undefined;

  /**
   * How long is left, once the work has run long enough to say.
   * @public
   */
  eta?: Eta | undefined;

  /**
   * What the work has cost so far. Present only for callers who may see cost, and absent for
   * everyone when the organisation does not show costs.
   * @public
   */
  costSoFar?: Cost | undefined;

  /**
   * When the work was requested.
   * @public
   */
  createdAt: Date;

  /**
   * When the work started.
   * @public
   */
  startedAt?: Date | undefined;

  /**
   * When the Operation last changed.
   * @public
   */
  updatedAt?: Date | undefined;

  /**
   * When the work ended. Present once `status` is final.
   * @public
   */
  endedAt?: Date | undefined;

  /**
   * Who asked for the work.
   * @public
   */
  createdBy?: Actor | undefined;

  /**
   * Why the work failed. Present only when `status` is `failed`.
   * @public
   */
  error?: OperationError | undefined;

  /**
   * Parts of the work that did not complete, at most the first 100. They never fail the whole.
   * @public
   */
  partialFailures?: PartialFailure[] | undefined;
}

/**
 * @public
 */
export interface ReprocessDocumentsOutput {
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
   * The job that processes them.
   * @public
   */
  job: Job;
}

/**
 * @public
 */
export interface RetryDocumentInput {
  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document to process again.
   * @public
   */
  documentId: string;
}

/**
 * @public
 */
export interface RetryDocumentOutput {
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
   * The document's new ETag.
   * @public
   */
  etag: string;

  /**
   * The document in its new state.
   * @public
   */
  document: Document;

  /**
   * The Operation that tracks ingestion.
   * @public
   */
  operation: Operation;
}

/**
 * The document settings a caller sets, shared by CreateDocument and UpdateDocument.
 * @public
 */
export interface UpdateDocumentInput {
  /**
   * The address a citation of this document links to: `https`, at most 2,048 characters. Changing
   * it needs no processing.
   * @public
   */
  sourceUrl?: string | undefined;

  /**
   * The caller's own key for the document, unique within the knowledge base. A key another document
   * has is refused with 409 `ALREADY_EXISTS`.
   * @public
   */
  externalId?: string | undefined;

  /**
   * Values for the metadata fields the knowledge base defines. Each value is checked against its
   * field's definition and the whole request is refused with 422 when any is wrong:
   * `METADATA_FIELD_UNDEFINED`, `METADATA_VALUE_INVALID` or `METADATA_FIELD_PASSAGE_SCOPED`, each
   * with a JSON pointer. A value set here is kept as sent: processing never replaces it.
   * @public
   */
  metadata?: Record<string, __DocumentType> | undefined;

  /**
   * Keys the knowledge base does not define, within the limits on ExtraMetadata; breaking one is
   * refused with 422 `METADATA_LIMIT_EXCEEDED`.
   * @public
   */
  extraMetadata?: Record<string, __DocumentType> | undefined;

  /**
   * The knowledge base the document is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The document to change.
   * @public
   */
  documentId: string;

  /**
   * The document's current ETag. A stale value is refused with 412. The SDKs will not send a call
   * without it; a raw HTTP request that leaves it out is refused with 428.
   * @public
   */
  ifMatch: string;

  /**
   * The document's new name.
   * @public
   */
  name?: string | undefined;

  /**
   * The folder to move the document to. It keeps its identifier, versions and history.
   * @public
   */
  folder?: string | undefined;

  /**
   * Members to return to their default. Also takes `metadata.<key>` and `extraMetadata.<key>`
   * to remove one key.
   * @public
   */
  clear?: ClearableDocumentField[] | undefined;
}

/**
 * @public
 */
export interface UpdateDocumentOutput {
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
   * The document's new ETag.
   * @public
   */
  etag: string;

  /**
   * The document as it now reads.
   * @public
   */
  document: Document;

  /**
   * The Operation that applies the change to search, when it needs processing.
   * @public
   */
  operation?: Operation | undefined;
}

/**
 * @public
 */
export interface EnableLayoutAwareSearchInput {
  /**
   * The knowledge base to switch.
   * @public
   */
  knowledgeBaseId: string;
}

/**
 * @public
 */
export interface EnableLayoutAwareSearchOutput {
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
   * The Operation, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}/operations/\{operationId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The Operation that rebuilds the knowledge base's search vectors.
   * @public
   */
  operation: Operation;
}

/**
 * @public
 */
export interface EstimateIngestionInput {
  /**
   * The knowledge base the files would go into.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The documents to add, each described as its file, 1 to 10,000.
   * @public
   */
  documents: UploadDescription[];
}

/**
 * @public
 */
export interface EstimateIngestionOutput {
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
   * The documents the job would work on.
   * @public
   */
  documentCount: number;

  /**
   * The pages in them, where known.
   * @public
   */
  pageCount?: number | undefined;

  /**
   * The seconds of audio and video in them, where known.
   * @public
   */
  mediaSeconds?: number | undefined;

  /**
   * Documents whose length could not be told, priced as a typical file.
   * @public
   */
  unknownLengthDocumentCount?: number | undefined;

  /**
   * How long the job would take, in seconds.
   * @public
   */
  durationSeconds: NumberRange;

  /**
   * What the job would cost. Present only for callers who may see cost: those who may open the
   * knowledge base's settings. Absent for everyone when the organisation does not show costs. The
   * documents, pages and time are always given.
   * @public
   */
  cost?: Cost | undefined;

  /**
   * What is particular to the job, for example a fill-in's passages to read, or the improvements
   * reprocessing would bring.
   * @public
   */
  details?: __DocumentType | undefined;
}

/**
 * @public
 */
export interface EstimateLayoutAwareSearchInput {
  /**
   * The knowledge base to estimate for.
   * @public
   */
  knowledgeBaseId: string;
}

/**
 * @public
 */
export interface EstimateLayoutAwareSearchOutput {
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
   * The documents the job would work on.
   * @public
   */
  documentCount: number;

  /**
   * The pages in them, where known.
   * @public
   */
  pageCount?: number | undefined;

  /**
   * The seconds of audio and video in them, where known.
   * @public
   */
  mediaSeconds?: number | undefined;

  /**
   * Documents whose length could not be told, priced as a typical file.
   * @public
   */
  unknownLengthDocumentCount?: number | undefined;

  /**
   * How long the job would take, in seconds.
   * @public
   */
  durationSeconds: NumberRange;

  /**
   * What the job would cost. Present only for callers who may see cost: those who may open the
   * knowledge base's settings. Absent for everyone when the organisation does not show costs. The
   * documents, pages and time are always given.
   * @public
   */
  cost?: Cost | undefined;

  /**
   * What is particular to the job, for example a fill-in's passages to read, or the improvements
   * reprocessing would bring.
   * @public
   */
  details?: __DocumentType | undefined;
}

/**
 * One choice of a text or list field.
 * @public
 */
export interface MetadataChoice {
  /**
   * The stored value.
   * @public
   */
  key: string;

  /**
   * What people see.
   * @public
   */
  value: string;
}

/**
 * How a metadata field is filled and used.
 * @public
 */
export interface FieldInstructions {
  /**
   * How ingestion works out the field's value from a document.
   * @public
   */
  howToFill?: string | undefined;

  /**
   * How an agent should use the value when it reads it.
   * @public
   */
  whenToUse?: string | undefined;
}

/**
 * The settings of a metadata field, shared by its create, update and reads.
 * @public
 */
export interface CreateFieldInput {
  /**
   * The field's name, as people see it.
   * @public
   */
  name: string;

  /**
   * What the field holds, for people.
   * @public
   */
  description?: string | undefined;

  /**
   * How the field's values are entered and checked; a list field offers its `choices`.
   * @public
   */
  type: FieldType;

  /**
   * Where the field's values belong. Defaults to `document`. A value that belongs to each
   * passage cannot be set on a document.
   * @public
   */
  scope?: FieldLevel | undefined;

  /**
   * For a `text` or `list` field: the values it may take. A field with choices takes only those
   * values.
   * @public
   */
  choices?: MetadataChoice[] | undefined;

  /**
   * For a `date` field: what is stored when a document gives only a month or a year. Defaults to
   * `start`.
   * @public
   */
  partialDates?: PartialDates | undefined;

  /**
   * How ingestion fills the field, and how an agent uses it.
   * @public
   */
  instructions?: FieldInstructions | undefined;

  /**
   * Whether searches can filter on the field. Defaults to false.
   * @public
   */
  filterable?: boolean | undefined;

  /**
   * Whether the field's value is given to the agent with each passage. Defaults to false.
   * @public
   */
  givenToAgent?: boolean | undefined;

  /**
   * Whether the field is shown in a document's settings. Defaults to true.
   * @public
   */
  visibleOnDocuments?: boolean | undefined;

  /**
   * The knowledge base the field is added to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The field's key, as documents' `metadata` will name it: letters, digits and `_`, starting
   * with a letter.
   * @public
   */
  key: string;
}

/**
 * How many documents still need work for one field.
 * @public
 */
export interface FieldWork {
  /**
   * Documents with no value yet, which a fill-in would fill.
   * @public
   */
  unfilledCount: number;

  /**
   * Documents whose value is not yet written to the search index.
   * @public
   */
  unindexedCount: number;

  /**
   * Documents whose passages need new search vectors for the field.
   * @public
   */
  unembeddedCount: number;

  /**
   * Documents needing any of these.
   * @public
   */
  documentCount: number;
}

/**
 * A metadata field: a value each document in the knowledge base can carry.
 * @public
 */
export interface Field {
  /**
   * The field's name, as people see it.
   * @public
   */
  name: string;

  /**
   * What the field holds, for people.
   * @public
   */
  description?: string | undefined;

  /**
   * How the field's values are entered and checked; a list field offers its `choices`.
   * @public
   */
  type: FieldType;

  /**
   * Where the field's values belong. Defaults to `document`. A value that belongs to each
   * passage cannot be set on a document.
   * @public
   */
  scope?: FieldLevel | undefined;

  /**
   * For a `text` or `list` field: the values it may take. A field with choices takes only those
   * values.
   * @public
   */
  choices?: MetadataChoice[] | undefined;

  /**
   * For a `date` field: what is stored when a document gives only a month or a year. Defaults to
   * `start`.
   * @public
   */
  partialDates?: PartialDates | undefined;

  /**
   * How ingestion fills the field, and how an agent uses it.
   * @public
   */
  instructions?: FieldInstructions | undefined;

  /**
   * Whether searches can filter on the field. Defaults to false.
   * @public
   */
  filterable?: boolean | undefined;

  /**
   * Whether the field's value is given to the agent with each passage. Defaults to false.
   * @public
   */
  givenToAgent?: boolean | undefined;

  /**
   * Whether the field is shown in a document's settings. Defaults to true.
   * @public
   */
  visibleOnDocuments?: boolean | undefined;

  /**
   * The field's key, as documents' `metadata` names it.
   * @public
   */
  key: string;

  /**
   * How many documents still need work for this field: values to fill in, index writes and new
   * search vectors.
   * @public
   */
  needsWork?: FieldWork | undefined;

  /**
   * The field's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;
}

/**
 * @public
 */
export interface CreateFieldOutput {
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
   * The field, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}/fields/\{key\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The field's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The new field. It is the whole response body.
   * @public
   */
  field: Field;
}

/**
 * @public
 */
export interface DeleteFieldInput {
  /**
   * The knowledge base the field is removed from.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Which field to delete, by the key documents store its values under.
   * @public
   */
  fieldKey: string;
}

/**
 * @public
 */
export interface DeleteFieldOutput {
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
export interface EstimateFillInFieldsInput {
  /**
   * The knowledge base whose fields would be filled in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The fields to fill in.
   * @public
   */
  keys: string[];
}

/**
 * @public
 */
export interface EstimateFillInFieldsOutput {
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
   * The documents the job would work on.
   * @public
   */
  documentCount: number;

  /**
   * The pages in them, where known.
   * @public
   */
  pageCount?: number | undefined;

  /**
   * The seconds of audio and video in them, where known.
   * @public
   */
  mediaSeconds?: number | undefined;

  /**
   * Documents whose length could not be told, priced as a typical file.
   * @public
   */
  unknownLengthDocumentCount?: number | undefined;

  /**
   * How long the job would take, in seconds.
   * @public
   */
  durationSeconds: NumberRange;

  /**
   * What the job would cost. Present only for callers who may see cost: those who may open the
   * knowledge base's settings. Absent for everyone when the organisation does not show costs. The
   * documents, pages and time are always given.
   * @public
   */
  cost?: Cost | undefined;

  /**
   * What is particular to the job, for example a fill-in's passages to read, or the improvements
   * reprocessing would bring.
   * @public
   */
  details?: __DocumentType | undefined;
}

/**
 * @public
 */
export interface FillInFieldsInput {
  /**
   * The knowledge base whose fields are filled in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The fields to fill in.
   * @public
   */
  keys: string[];
}

/**
 * @public
 */
export interface FillInFieldsOutput {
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
   * The job that fills them in.
   * @public
   */
  job: Job;
}

/**
 * @public
 */
export interface GetFieldInput {
  /**
   * The knowledge base the field belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Which field to read, by the key documents store its values under.
   * @public
   */
  fieldKey: string;
}

/**
 * @public
 */
export interface GetFieldOutput {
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
   * The field's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The field as it stands now. It is the whole response body.
   * @public
   */
  field: Field;
}

/**
 * @public
 */
export interface ListFieldsInput {
  /**
   * The knowledge base whose fields are listed.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The most fields to return, from 1 to 100. Defaults to 100.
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
export interface ListFieldsOutput {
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
   * This page of fields.
   * @public
   */
  items: Field[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * The settings of a metadata field, shared by its create, update and reads.
 * @public
 */
export interface UpdateFieldInput {
  /**
   * The field's name, as people see it.
   * @public
   */
  name?: string | undefined;

  /**
   * What the field holds, for people.
   * @public
   */
  description?: string | undefined;

  /**
   * How the field's values are entered and checked; a list field offers its `choices`.
   * @public
   */
  type?: FieldType | undefined;

  /**
   * Where the field's values belong. Defaults to `document`. A value that belongs to each
   * passage cannot be set on a document.
   * @public
   */
  scope?: FieldLevel | undefined;

  /**
   * For a `text` or `list` field: the values it may take. A field with choices takes only those
   * values.
   * @public
   */
  choices?: MetadataChoice[] | undefined;

  /**
   * For a `date` field: what is stored when a document gives only a month or a year. Defaults to
   * `start`.
   * @public
   */
  partialDates?: PartialDates | undefined;

  /**
   * How ingestion fills the field, and how an agent uses it.
   * @public
   */
  instructions?: FieldInstructions | undefined;

  /**
   * Whether searches can filter on the field. Defaults to false.
   * @public
   */
  filterable?: boolean | undefined;

  /**
   * Whether the field's value is given to the agent with each passage. Defaults to false.
   * @public
   */
  givenToAgent?: boolean | undefined;

  /**
   * Whether the field is shown in a document's settings. Defaults to true.
   * @public
   */
  visibleOnDocuments?: boolean | undefined;

  /**
   * The knowledge base the field belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Which field to change, by the key documents store its values under.
   * @public
   */
  fieldKey: string;

  /**
   * The field's ETag. When given, a field that changed since is refused with 412.
   * @public
   */
  ifMatch?: string | undefined;
}

/**
 * @public
 */
export interface UpdateFieldOutput {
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
   * The field's new ETag.
   * @public
   */
  etag: string;

  /**
   * The field, changed. It is the whole response body.
   * @public
   */
  field: Field;
}

/**
 * @public
 */
export interface CreateFolderInput {
  /**
   * The knowledge base to add the folder to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The new folder's path, for example `/hr/leave/`. Folders above it are created too.
   * @public
   */
  path: string;
}

/**
 * @public
 */
export interface CreateFolderOutput {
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
   * The Operation, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}/operations/\{operationId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The Operation that tracks the folder's creation.
   * @public
   */
  operation: Operation;
}

/**
 * @public
 */
export interface DeleteFolderInput {
  /**
   * The knowledge base the folder is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The folder, as its path without the first and last `/`, for example `hr/leave`.
   * @public
   */
  folderPath: string;
}

/**
 * @public
 */
export interface DeleteFolderOutput {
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
   * The Operation, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}/operations/\{operationId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The Operation that tracks the deletion.
   * @public
   */
  operation: Operation;
}

/**
 * @public
 */
export interface ListFoldersInput {
  /**
   * The knowledge base whose folders to list.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The most folders to return, from 1 to 100. Defaults to 20.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;

  /**
   * Only folders directly in this folder, or below it with `deep`. Defaults to `/`.
   * @public
   */
  parent?: string | undefined;

  /**
   * When true, every folder below `parent`, not only those directly in it. Defaults to false.
   * @public
   */
  deep?: boolean | undefined;

  /**
   * Only folders whose name contains this text, ignoring case.
   * @public
   */
  q?: string | undefined;
}

/**
 * A folder in a knowledge base.
 * @public
 */
export interface Folder {
  /**
   * The folder's path, for example `/hr/leave/`.
   * @public
   */
  path: string;

  /**
   * The folder it is in.
   * @public
   */
  parent: string;

  /**
   * The folder's own name, the last part of its path.
   * @public
   */
  name: string;

  /**
   * The folder's ETag; send it as `If-Match` to rename or move it.
   * @public
   */
  etag: string;

  /**
   * Who may read the folder's documents.
   * @public
   */
  readers: Readers;

  /**
   * When `readers` is `inherit`: the folder whose readers apply.
   * @public
   */
  inheritedFrom?: string | undefined;

  /**
   * How many folders are directly in it.
   * @public
   */
  folderCount: number;

  /**
   * How many documents are directly in it.
   * @public
   */
  documentCount: number;

  /**
   * When the folder last changed.
   * @public
   */
  updatedAt: Date;
}

/**
 * @public
 */
export interface ListFoldersOutput {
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
   * This page of folders.
   * @public
   */
  items: Folder[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface UpdateFolderInput {
  /**
   * The knowledge base the folder is in.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The folder, as its path without the first and last `/`, for example `hr/leave`.
   * @public
   */
  folderPath: string;

  /**
   * The folder's current ETag. A stale value is refused with 412. The SDKs will not send a call
   * without it; a raw HTTP request that leaves it out is refused with 428.
   * @public
   */
  ifMatch: string;

  /**
   * The folder's new name, the last part of its path, for example `time-off`.
   * @public
   */
  name?: string | undefined;

  /**
   * The folder to move it into, for example `/people/`.
   * @public
   */
  parent?: string | undefined;
}

/**
 * @public
 */
export interface UpdateFolderOutput {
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
   * The folder's new ETag.
   * @public
   */
  etag: string;

  /**
   * The Operation, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}/operations/\{operationId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The Operation that tracks the move.
   * @public
   */
  operation: Operation;
}

/**
 * @public
 */
export interface GetKnowledgeBaseInput {
  /**
   * The knowledge base to get.
   * @public
   */
  knowledgeBaseId: string;
}

/**
 * @public
 */
export interface GetKnowledgeBaseOutput {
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
   * The knowledge base's ETag; send it as `If-Match` to change it.
   * @public
   */
  etag: string;

  /**
   * The knowledge base as it stands now. It is the whole response body.
   * @public
   */
  knowledgeBase: KnowledgeBase;
}

/**
 * @public
 */
export interface GetKnowledgeBaseFilterRulesInput {
  /**
   * The knowledge base whose filter rules are read.
   * @public
   */
  knowledgeBaseId: string;
}

/**
 * One operator a field takes, and how its value is checked. Unless `exact` is true, the value is
 * trimmed first; with a `separator`, it is split on it, parts that are empty once trimmed are left
 * out, at least one part must remain, and each remaining part is trimmed and checked alone. A
 * value passes when it is one of `allowedValues` (letter case ignored unless `exact`), or matches
 * `pattern`, or, with neither, is not empty; and when its length is within `minLength` and
 * `maxLength`, where the rule has them. `PROTOCOL.md` section 18 defines which characters
 * trimming removes and how letter case is compared. The server may still refuse a value that
 * passes, where its rule is finer (a real calendar day, a version's limits), and it refuses a custom
 * filter's whole value over 2,000 characters.
 * @public
 */
export interface FilterOperatorRule {
  /**
   * The operator this rule is for, as written inside the second brackets.
   * @public
   */
  operator: FilterOperator;

  /**
   * The values the operator takes, compared without regard to letter case unless `exact` is
   * true; exact duplicates are listed once. For a field with choices, both each choice's key and
   * its value, except a blank value, and for `in` any that contains the `separator`. Absent when
   * the operator takes more than a set list of values.
   * @public
   */
  allowedValues?: string[] | undefined;

  /**
   * A regular expression the whole value (or each part) must match. It starts with `^` and ends
   * with `$`, and uses only the syntax `PROTOCOL.md` section 18 names. Absent when
   * no pattern limits the value.
   * @public
   */
  pattern?: string | undefined;

  /**
   * The fewest characters the value (or each part) has, counted as Unicode code points. Only on
   * a fixed filter's rule; absent when nothing sets a minimum.
   * @public
   */
  minLength?: number | undefined;

  /**
   * The most characters the value (or each part) has, counted as Unicode code points. Only on a
   * fixed filter's rule; absent when nothing sets a maximum.
   * @public
   */
  maxLength?: number | undefined;

  /**
   * The character a value is split on into several values, for an operator that takes several
   * (`in`). Absent when the value is one value.
   * @public
   */
  separator?: string | undefined;

  /**
   * When true, the value is compared as sent: not trimmed, and letter case counts. Absent or
   * false otherwise.
   * @public
   */
  exact?: boolean | undefined;
}

/**
 * One field a filter may name, with the operators it takes and how each one's value is checked.
 * @public
 */
export interface FilterFieldRule {
  /**
   * The name to write inside `filter[...]`: the item-member path, such as `status` or
   * `metadata.pageType`.
   * @public
   */
  key: string;

  /**
   * True for a filter the resource defines (a metadata field), sent in the custom filters;
   * absent or false for one the model declares, which the SDKs offer as its own parameter.
   * @public
   */
  custom?: boolean | undefined;

  /**
   * The field's name, as people see it. Absent for a fixed filter, whose `key` names it.
   * @public
   */
  name?: string | undefined;

  /**
   * What the field holds, for people.
   * @public
   */
  description?: string | undefined;

  /**
   * How the field's values are entered and checked.
   * @public
   */
  type: FieldType;

  /**
   * The operators the field takes, each with how its value is checked.
   * @public
   */
  operators: FilterOperatorRule[];

  /**
   * The values the field may take, for showing to people. Absent for a fixed filter, and when
   * any value of the field's type is allowed. Each operator's `allowedValues` says what a filter may send.
   * @public
   */
  choices?: MetadataChoice[] | undefined;

  /**
   * How a value is written when the field's type alone does not say: a release version, written
   * as text such as `"5.120"`, or a reference that also matches every reference beneath it.
   * Absent otherwise.
   * @public
   */
  valueFormat?: FilterValueFormat | undefined;
}

/**
 * Every filter an operation accepts, fixed and custom, field by field.
 * @public
 */
export interface FilterRules {
  /**
   * One entry per field a filter may name.
   * @public
   */
  fields: FilterFieldRule[];
}

/**
 * @public
 */
export interface GetKnowledgeBaseFilterRulesOutput {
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
   * The custom filters the knowledge base accepts. They are the whole response body.
   * @public
   */
  rules: FilterRules;
}

/**
 * @public
 */
export interface CancelIngestionBatchInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch to cancel.
   * @public
   */
  ingestionBatchId: string;

  /**
   * True stops ingestion already running too; false (the default) lets it finish.
   * @public
   */
  stopRunning?: boolean | undefined;
}

/**
 * How many of a batch's items have each outcome and status.
 * @public
 */
export interface IngestionBatchCounts {
  /**
   * Items by their planned outcome.
   * @public
   */
  byOutcome?: Partial<Record<IngestionItemOutcome, number>> | undefined;

  /**
   * Items by their status after Start.
   * @public
   */
  byStatus?: Partial<Record<IngestionItemStatus, number>> | undefined;
}

/**
 * Why an ingestion batch failed, as a stable code and a message telling the caller what to do.
 * @public
 */
export interface IngestionBatchFailure {
  /**
   * What went wrong.
   * @public
   */
  code: IngestionBatchFailureCode;

  /**
   * What went wrong and what to do, written for the integrator. The same for every batch with the
   * same code.
   * @public
   */
  message: string;
}

/**
 * What to do with each kind of conflict. A kind with no rule uses `default`.
 * @public
 */
export interface ConflictRules {
  /**
   * The rule for a kind of conflict with no rule of its own. Defaults to `ask`.
   * @public
   */
  default?: ConflictRule | undefined;

  /**
   * The path and the `externalId` name different documents. A path held by a document the caller
   * may not read is not a conflict: the item fails as in any write the caller may not make, so
   * this rule never reveals that document.
   * @public
   */
  pathTaken?: ConflictRule | undefined;

  /**
   * No `externalId`, and several current documents have these bytes.
   * @public
   */
  ambiguousContent?: ConflictRule | undefined;

  /**
   * Two documents share the path.
   * @public
   */
  duplicatePath?: ConflictRule | undefined;

  /**
   * Two documents share the `externalId` (reason `duplicate_external_id`). Named "key" because
   * a member ending "Id" must hold an identifier.
   * @public
   */
  duplicateExternalKey?: ConflictRule | undefined;

  /**
   * Two items in the batch name the same document.
   * @public
   */
  duplicateInBatch?: ConflictRule | undefined;

  /**
   * The document changed between planning and Start.
   * @public
   */
  changedSincePlan?: ConflictRule | undefined;
}

/**
 * The rules that resolve each item's outcome. A rule applies to every item not resolved by hand.
 * @public
 */
export interface IngestionPolicy {
  /**
   * What to do with each kind of conflict. Defaults to `\{default: "ask"\}`.
   * @public
   */
  onConflict?: ConflictRules | undefined;

  /**
   * What to do with a `remove` item that matches a document. Defaults to `remove`.
   * @public
   */
  onRemove?: RemoveRule | undefined;

  /**
   * What to do with an item whose bytes are the current version's. Defaults to `skip`. Supplied
   * settings that differ are still updated without ingesting. A supplied metadata value equal to
   * the stored one but not yet locked counts as differing, so that it is locked.
   * @public
   */
  onUnchanged?: UnchangedRule | undefined;

  /**
   * What to do with content found at another path. Defaults to `move`, which keeps the document
   * and its history.
   * @public
   */
  onMoved?: MovedRule | undefined;
}

/**
 * The folder a batch is kept inside, so that a batch cannot change documents anywhere else in the
 * knowledge base.
 * @public
 */
export interface IngestionBoundary {
  /**
   * Every item must lie inside this folder; any other item is refused. The boundary only refuses
   * items: it never removes anything.
   * @public
   */
  folderPath: string;
}

/**
 * An ingestion batch: a planned set of document changes to a knowledge base, and their progress.
 * @public
 */
export interface IngestionBatch {
  /**
   * The identifier every call about this batch takes.
   * @public
   */
  id: string;

  /**
   * The knowledge base the batch ingests into.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * Where the batch is in its lifecycle.
   * @public
   */
  status: IngestionBatchStatus;

  /**
   * When the batch starts once it is planned.
   * @public
   */
  start: StartMode;

  /**
   * While true, the batch stays `draft` and takes more items.
   * @public
   */
  awaitMoreItems: boolean;

  /**
   * The rules that resolve each item's outcome.
   * @public
   */
  policy: IngestionPolicy;

  /**
   * When set, every item must lie inside this folder.
   * @public
   */
  scope?: IngestionBoundary | undefined;

  /**
   * How many items the batch holds.
   * @public
   */
  itemCount: number;

  /**
   * Items by outcome after planning, and by status after Start.
   * @public
   */
  counts?: IngestionBatchCounts | undefined;

  /**
   * How far the batch has got, from 0 to 100: its documents' progress, weighted by how long each
   * is expected to take. Never moves back.
   * @public
   */
  percent?: number | undefined;

  /**
   * How long is left: the longest of its documents' times left.
   * @public
   */
  eta?: Eta | undefined;

  /**
   * When the plan goes stale, 5 minutes after planning. A stale plan does not end the batch:
   * StartIngestionBatch on a stale plan plans again first.
   * @public
   */
  planExpiresAt?: Date | undefined;

  /**
   * When uploads must arrive by: the upload policy's `expiresAt` plus a grace of 5 minutes, or of
   * `uploadWindowSeconds` when that is shorter. An item whose bytes have not arrived by then fails
   * with `UPLOAD_EXPIRED`; bytes that arrived in time are accepted when they are reported, however
   * late. One whose bytes arrived but whose ingestion still could not be started after repeated
   * tries fails with `SERVICE_UNAVAILABLE` once this time has passed. A caller watching the batch
   * can read it again after this time to see which items failed. Renewing the upload policy moves
   * it later. Absent when no item is awaiting upload.
   * @public
   */
  uploadsExpireAt?: Date | undefined;

  /**
   * Who made the batch.
   * @public
   */
  createdBy?: Actor | undefined;

  /**
   * When the batch was made.
   * @public
   */
  createdAt: Date;

  /**
   * When the batch last changed.
   * @public
   */
  updatedAt: Date;

  /**
   * When the batch was started.
   * @public
   */
  startedAt?: Date | undefined;

  /**
   * When the batch reached a final state.
   * @public
   */
  endedAt?: Date | undefined;

  /**
   * Why the batch failed, as a stable code and a fixed message. Present only when `status` is
   * `failed`.
   * @public
   */
  failure?: IngestionBatchFailure | undefined;

  /**
   * How long each upload policy the batch hands out lasts, renewals included, as set when the
   * batch was made.
   * @public
   */
  uploadWindowSeconds?: number | undefined;

  /**
   * The batch's ETag.
   * @public
   */
  etag: string;
}

/**
 * @public
 */
export interface CancelIngestionBatchOutput {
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
   * The batch as it stands after the cancel. It is the whole response body.
   * @public
   */
  batch: IngestionBatch;
}

/**
 * @public
 */
export interface CompleteIngestionBatchUploadsInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch the items are in.
   * @public
   */
  ingestionBatchId: string;

  /**
   * The items whose bytes are in place: 1 to 100, each at most once.
   * @public
   */
  itemIds: string[];
}

/**
 * The result of reporting one item's upload.
 * @public
 */
export interface UploadCompletionResult {
  /**
   * The item the result is for.
   * @public
   */
  itemId: string;

  /**
   * Whether the upload was accepted for ingestion.
   * @public
   */
  status: UploadCompletionStatus;

  /**
   * Why it failed, as a stable code. Present only when `failed`.
   * @public
   */
  code?: string | undefined;

  /**
   * What went wrong, written for the integrator. Present only when `failed`.
   * @public
   */
  detail?: string | undefined;
}

/**
 * @public
 */
export interface CompleteIngestionBatchUploadsOutput {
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
   * One result per item, in request order.
   * @public
   */
  results: UploadCompletionResult[];
}

/**
 * @public
 */
export interface CreateIngestionBatchInput {
  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;

  /**
   * The knowledge base to ingest into. It must be `ready`.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * When the batch starts once it is planned. Defaults to `when_planned`.
   * @public
   */
  start?: StartMode | undefined;

  /**
   * When true, the batch stays `draft` and takes more items until it is set false. Defaults to
   * false.
   * @public
   */
  awaitMoreItems?: boolean | undefined;

  /**
   * The rules that resolve each item's outcome.
   * @public
   */
  policy?: IngestionPolicy | undefined;

  /**
   * When set, every item must lie inside this folder.
   * @public
   */
  scope?: IngestionBoundary | undefined;

  /**
   * The first items, at most 10,000.
   * @public
   */
  items?: IngestionItemInput[] | undefined;

  /**
   * How long each upload policy the batch hands out lasts, renewals included: from a minute to
   * an hour, and 30 minutes when absent. A short window lets a test reach the upload deadline,
   * and an expired policy, within seconds.
   * @public
   */
  uploadWindowSeconds?: number | undefined;
}

/**
 * @public
 */
export interface CreateIngestionBatchOutput {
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
   * The batch, as `/api/v3/knowledge-bases/\{knowledgeBaseId\}/ingestion-batches/\{ingestionBatchId\}`.
   * @public
   */
  location?: string | undefined;

  /**
   * The batch's ETag; send it as `If-Match` to change or start it.
   * @public
   */
  etag: string;

  /**
   * The new batch. It is the whole response body.
   * @public
   */
  batch: IngestionBatch;
}

/**
 * @public
 */
export interface CreateIngestionBatchUploadPolicyInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch whose policy to renew.
   * @public
   */
  ingestionBatchId: string;

  /**
   * Makes the request safe to retry. The SDKs generate one per call when the caller does not
   * supply one.
   * @public
   */
  idempotencyKey?: string | undefined;
}

/**
 * An upload policy: one signature that lets the caller upload every item of a batch that needs
 * bytes, each as an HTML form POST.
 * @public
 */
export interface UploadPolicy {
  /**
   * Where to POST each file.
   * @public
   */
  uploadUrl: string;

  /**
   * The form fields every upload sends first, in this order, before its own `key`,
   * `Content-Type`, `x-amz-checksum-algorithm` (`SHA256`), `x-amz-checksum-sha256` and the file.
   * @public
   */
  formFields: Record<string, string>;

  /**
   * The prefix every item's `objectKey` starts with.
   * @public
   */
  keyPrefix: string;

  /**
   * The largest file the policy accepts, in bytes.
   * @public
   */
  maxByteSize: number;

  /**
   * When the policy stops working, the batch's `uploadWindowSeconds` after it was issued. Renew it
   * with CreateIngestionBatchUploadPolicy.
   * @public
   */
  expiresAt: Date;
}

/**
 * @public
 */
export interface CreateIngestionBatchUploadPolicyOutput {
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
   * The batch the policy is for, as
   * `/api/v3/knowledge-bases/\{knowledgeBaseId\}/ingestion-batches/\{ingestionBatchId\}`. A policy
   * has no address of its own; the batch's items say which still need their bytes.
   * @public
   */
  location?: string | undefined;

  /**
   * The new policy.
   * @public
   */
  uploadPolicy: UploadPolicy;
}

/**
 * @public
 */
export interface GetIngestionBatchInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch to get.
   * @public
   */
  ingestionBatchId: string;
}

/**
 * @public
 */
export interface GetIngestionBatchOutput {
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
   * The batch's ETag; send it as `If-Match` to change or start it.
   * @public
   */
  etag: string;

  /**
   * The batch as it stands now. It is the whole response body.
   * @public
   */
  batch: IngestionBatch;
}

/**
 * @public
 */
export interface CancelIngestionBatchItemInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch the item is in.
   * @public
   */
  ingestionBatchId: string;

  /**
   * The item to cancel.
   * @public
   */
  itemId: string;

  /**
   * The item's ETag. When given, an item that changed since is refused with 412.
   * @public
   */
  ifMatch?: string | undefined;
}

/**
 * @public
 */
export interface CancelIngestionBatchItemOutput {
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
   * The item, cancelled. It is the whole response body.
   * @public
   */
  item: IngestionBatchItem;
}

/**
 * @public
 */
export interface GetIngestionBatchItemInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch the item is in.
   * @public
   */
  ingestionBatchId: string;

  /**
   * The item to get.
   * @public
   */
  itemId: string;
}

/**
 * @public
 */
export interface GetIngestionBatchItemOutput {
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
   * The item's ETag; send it as `If-Match` to resolve it.
   * @public
   */
  etag: string;

  /**
   * The item as it stands now. It is the whole response body.
   * @public
   */
  item: IngestionBatchItem;
}

/**
 * @public
 */
export interface ListIngestionBatchItemsInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch whose items to list.
   * @public
   */
  ingestionBatchId: string;

  /**
   * The most items to return, from 1 to 1,000. Defaults to 100.
   * @public
   */
  limit?: number | undefined;

  /**
   * The `nextCursor` from the previous page. Absent for the first page.
   * @public
   */
  cursor?: string | undefined;

  /**
   * Only items with this action.
   * @public
   */
  action?: IngestionItemAction | undefined;

  /**
   * Only items with this outcome.
   * @public
   */
  outcome?: IngestionItemOutcome | undefined;

  /**
   * Only items with this status.
   * @public
   */
  status?: IngestionItemStatus | undefined;

  /**
   * Only items with this resolution.
   * @public
   */
  resolution?: IngestionItemResolution | undefined;
}

/**
 * @public
 */
export interface ListIngestionBatchItemsOutput {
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
   * This page of items.
   * @public
   */
  items: IngestionBatchItem[];

  /**
   * The cursor for the next page. Absent on the last page.
   * @public
   */
  nextCursor?: string | undefined;
}

/**
 * @public
 */
export interface UpdateIngestionBatchItemInput {
  /**
   * The knowledge base the batch belongs to.
   * @public
   */
  knowledgeBaseId: string;

  /**
   * The batch the item is in.
   * @public
   */
  ingestionBatchId: string;

  /**
   * The item to resolve.
   * @public
   */
  itemId: string;

  /**
   * The item's ETag. When given, an item that changed since is refused with 412.
   * @public
   */
  ifMatch?: string | undefined;

  /**
   * What to do with the item.
   * @public
   */
  resolution: IngestionItemResolution;
}
