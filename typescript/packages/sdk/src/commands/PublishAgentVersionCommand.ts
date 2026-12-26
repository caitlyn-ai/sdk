// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { PublishAgentVersionInput, PublishAgentVersionOutput } from "../models/models_0";
import { PublishAgentVersion$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link PublishAgentVersionCommand}.
 */
export interface PublishAgentVersionCommandInput extends PublishAgentVersionInput {}
/**
 * @public
 *
 * The output of {@link PublishAgentVersionCommand}.
 */
export interface PublishAgentVersionCommandOutput extends PublishAgentVersionOutput, __MetadataBearer {}

/**
 * Publishes a version: live then points at it.
 *
 * Called on `draft`, it first keeps the draft as a new version, named `name` or, without one,
 * `v<n>`, then points live at it, so live always names a version. It needs the publish permission
 * on the agent, update on the agent, and the version's own grant: the draft grant for `draft`, and
 * history for a named version. Called on a named version that was never live, it points live at
 * that version and copies nothing. Called on a version live pointed at before, it rolls back: the
 * version is kept as a new version named `v<n>`, based on the earlier one, with a note that starts
 * `Rolled back to <name>.`, and live points at the copy. The history entry's `kind` is `rollback`,
 * so live's history shows each version as it went live, in order.
 *
 * A version's first publish records who published it and when on the version itself (`publishedAt`
 * and `publishedBy`), and a version in `draft` status is never `draft` again: it is `live`, and
 * `published` once live moves on, and it never changes again. An archived version is
 * refused with 409 `VERSION_ARCHIVED`; restore it first. A version too large to copy in one
 * database transaction is refused with 422 `VERSION_TOO_LARGE` before anything is written.
 *
 * An agent keeps at most 20 published versions unarchived. After live moves, the oldest beyond 20
 * are archived, by `Caitlyn`: never live, the draft, a draft version, or a version something uses.
 * That never fails the publish.
 *
 * Two publishes cannot silently overwrite each other when the caller says what it expects live to
 * be: `expectedLive` names the version by its ID or name (or is `none` before the first publish), or
 * `If-Match` carries live's ETag. Either, when stale, is refused with 412; with neither, the publish
 * applies to live as it is. Returns live, the version published, and the history entry the publish wrote.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, PublishAgentVersionCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, PublishAgentVersionCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // PublishAgentVersionInput
 *   agentId: "STRING_VALUE", // required
 *   version: "STRING_VALUE", // required
 *   idempotencyKey: "STRING_VALUE",
 *   ifMatch: "STRING_VALUE",
 *   expectedLive: "STRING_VALUE",
 *   name: "STRING_VALUE",
 *   note: "STRING_VALUE",
 * };
 * const command = new PublishAgentVersionCommand(input);
 * const response = await client.send(command);
 * // { // PublishAgentVersionOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   etag: "STRING_VALUE", // required
 * //   live: { // LiveState
 * //     version: "STRING_VALUE",
 * //     versionId: "STRING_VALUE", // required
 * //     publishedAt: new Date("TIMESTAMP"), // required
 * //     publishedBy: { // Actor
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //   },
 * //   version: { // AgentVersion
 * //     agentId: "STRING_VALUE", // required
 * //     name: "STRING_VALUE",
 * //     versionId: "STRING_VALUE",
 * //     liveVersion: "STRING_VALUE",
 * //     liveVersionId: "STRING_VALUE",
 * //     source: "save" || "publish" || "migration" || "import",
 * //     basedOn: "STRING_VALUE",
 * //     createdAt: new Date("TIMESTAMP"), // required
 * //     createdBy: {
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     publishedAt: new Date("TIMESTAMP"),
 * //     publishedBy: {
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     status: "draft" || "published" || "live" || "archived",
 * //     archivedAt: new Date("TIMESTAMP"),
 * //     archivedBy: {
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     note: "STRING_VALUE",
 * //     changedMembers: [ // ConfigurationPathList
 * //       "STRING_VALUE",
 * //     ],
 * //     configuration: { // AgentConfiguration
 * //       guidance: { // AgentGuidance
 * //         identity: "STRING_VALUE",
 * //         instructions: "STRING_VALUE",
 * //         relevance: "STRING_VALUE",
 * //         definitions: "STRING_VALUE",
 * //         searchTopics: "STRING_VALUE",
 * //         resultEvaluation: "STRING_VALUE",
 * //         limitedEvidence: "STRING_VALUE",
 * //       },
 * //       models: { // AgentModels
 * //         answer: { // AnswerModelSettings
 * //           model: "STRING_VALUE",
 * //           temperature: Number("float"),
 * //           topP: Number("float"),
 * //           topK: Number("int"),
 * //           maxOutputTokens: Number("int"),
 * //           maxAttempts: Number("int"),
 * //           reasoning: { // ReasoningSettings
 * //             enabled: true || false,
 * //             effort: "low" || "medium" || "high" || "xhigh" || "max",
 * //           },
 * //           maxContinuations: Number("int"),
 * //         },
 * //         planning: { // ModelSettings
 * //           model: "STRING_VALUE",
 * //           temperature: Number("float"),
 * //           topP: Number("float"),
 * //           topK: Number("int"),
 * //           maxOutputTokens: Number("int"),
 * //           maxAttempts: Number("int"),
 * //           reasoning: {
 * //             enabled: true || false,
 * //             effort: "low" || "medium" || "high" || "xhigh" || "max",
 * //           },
 * //         },
 * //         summary: {
 * //           model: "STRING_VALUE",
 * //           temperature: Number("float"),
 * //           topP: Number("float"),
 * //           topK: Number("int"),
 * //           maxOutputTokens: Number("int"),
 * //           maxAttempts: Number("int"),
 * //           reasoning: {
 * //             enabled: true || false,
 * //             effort: "low" || "medium" || "high" || "xhigh" || "max",
 * //           },
 * //         },
 * //         classification: {
 * //           model: "STRING_VALUE",
 * //           temperature: Number("float"),
 * //           topP: Number("float"),
 * //           topK: Number("int"),
 * //           maxOutputTokens: Number("int"),
 * //           maxAttempts: Number("int"),
 * //           reasoning: {
 * //             enabled: true || false,
 * //             effort: "low" || "medium" || "high" || "xhigh" || "max",
 * //           },
 * //         },
 * //         searchTopics: {
 * //           model: "STRING_VALUE",
 * //           temperature: Number("float"),
 * //           topP: Number("float"),
 * //           topK: Number("int"),
 * //           maxOutputTokens: Number("int"),
 * //           maxAttempts: Number("int"),
 * //           reasoning: {
 * //             enabled: true || false,
 * //             effort: "low" || "medium" || "high" || "xhigh" || "max",
 * //           },
 * //         },
 * //         title: { // TitleModelSettings
 * //           model: "STRING_VALUE",
 * //           maxOutputTokens: Number("int"),
 * //           maxAttempts: Number("int"),
 * //         },
 * //       },
 * //       knowledgeBases: [ // KnowledgeBaseBindingList
 * //         { // KnowledgeBaseBinding
 * //           knowledgeBaseId: "STRING_VALUE", // required
 * //           description: "STRING_VALUE",
 * //           maxQueries: Number("int"),
 * //           resultsPerSearch: Number("int"),
 * //           minimumScore: Number("float"),
 * //           minimumRelevance: Number("float"),
 * //           transcriptPanel: true || false,
 * //           evaluation: { // ResultEvaluation
 * //             method: "reranker" || "model",
 * //             maxSearchResults: Number("int"),
 * //             maxResults: Number("int"),
 * //             judge: {
 * //               model: "STRING_VALUE",
 * //               temperature: Number("float"),
 * //               topP: Number("float"),
 * //               topK: Number("int"),
 * //               maxOutputTokens: Number("int"),
 * //               maxAttempts: Number("int"),
 * //               reasoning: "<ReasoningSettings>",
 * //             },
 * //             reranker: "STRING_VALUE",
 * //           },
 * //         },
 * //       ],
 * //       policies: [ // PolicyBindingList
 * //         { // PolicyBinding
 * //           policyId: "STRING_VALUE", // required
 * //         },
 * //       ],
 * //       connectors: [ // ConnectorBindingList
 * //         { // ConnectorBinding
 * //           connectorId: "STRING_VALUE", // required
 * //         },
 * //       ],
 * //       workflow: { // AgentWorkflow
 * //         entryPhase: "STRING_VALUE",
 * //         phases: [ // PhaseList
 * //           { // Phase
 * //             id: "STRING_VALUE", // required
 * //             kind: "conversational" || "gather_info" || "take_action" || "policy_review", // required
 * //             instructions: "STRING_VALUE",
 * //             tools: [ // PhaseToolList
 * //               { // PhaseTool
 * //                 name: "STRING_VALUE",
 * //                 mcpServerId: "STRING_VALUE",
 * //                 tools: [ // ToolNameList
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 excludedTools: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 description: "STRING_VALUE",
 * //                 enabled: true || false,
 * //                 use: "answer" || "context" || "default",
 * //                 citationLabel: "STRING_VALUE",
 * //                 search: { // ToolSearchSettings
 * //                   modes: [ // SearchModeList // required
 * //                     "evaluated" || "unevaluated",
 * //                   ],
 * //                   version: "STRING_VALUE", // required
 * //                 },
 * //               },
 * //             ],
 * //             transitions: [ // PhaseTransitionList
 * //               { // PhaseTransition
 * //                 to: "STRING_VALUE", // required
 * //                 condition: "STRING_VALUE", // required
 * //                 kind: "completion" || "alternative" || "skip",
 * //                 skipLabel: "STRING_VALUE",
 * //                 requiresUserChoice: true || false,
 * //                 when: { // TransitionMatch
 * //                   source: "tool_result" || "saved_field",
 * //                   field: "STRING_VALUE", // required
 * //                   equals: "DOCUMENT_VALUE", // required
 * //                 },
 * //                 handover: "STRING_VALUE",
 * //                 startedIn: [ // PhaseIdList
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 notStartedIn: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //               },
 * //             ],
 * //             maxSteps: Number("int"),
 * //             reasoning: "<ReasoningSettings>",
 * //             opening: { // PhaseOpening
 * //               message: "STRING_VALUE",
 * //               input: "DOCUMENT_VALUE",
 * //               onEveryEntry: true || false,
 * //             },
 * //             step: { // JourneyStep
 * //               id: "STRING_VALUE", // required
 * //               label: "STRING_VALUE", // required
 * //               doneWhen: "STRING_VALUE",
 * //             },
 * //             onEnd: { // PhaseEnd
 * //               type: "restart" || "close", // required
 * //               restartIn: "STRING_VALUE",
 * //               closingMessage: "STRING_VALUE",
 * //             },
 * //             unattended: true || false,
 * //             repliesOnEntry: true || false,
 * //             toolCallChecks: { // ToolCallChecks
 * //               policy: "STRING_VALUE", // required
 * //               model: "STRING_VALUE",
 * //               maxRetries: Number("int"),
 * //             },
 * //             attributionChecks: { // AttributionChecks
 * //               model: "STRING_VALUE",
 * //               maxRetries: Number("int"),
 * //               mode: "record" || "enforce",
 * //             },
 * //             fields: [ // PhaseFieldList
 * //               { // PhaseField
 * //                 id: "STRING_VALUE", // required
 * //                 kind: "field" || "prerequisite",
 * //                 description: "STRING_VALUE",
 * //                 request: "STRING_VALUE",
 * //                 optional: true || false,
 * //                 type: "text" || "document" || "date" || "number" || "boolean",
 * //                 acceptedTypes: [ // DocumentExtensionList
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 maxByteSize: Number("long"),
 * //                 documentField: "STRING_VALUE",
 * //                 sources: [ // FieldSourceList
 * //                   { // FieldSource
 * //                     kind: "tool_result" || "allowed_values" || "earlier_phase" || "person", // required
 * //                     toolName: "STRING_VALUE",
 * //                     path: "STRING_VALUE",
 * //                     values: [ // AllowedValueList
 * //                       "STRING_VALUE",
 * //                     ],
 * //                     phase: "STRING_VALUE",
 * //                     field: "STRING_VALUE",
 * //                   },
 * //                 ],
 * //                 remembersAnswer: true || false,
 * //                 prerequisite: "STRING_VALUE",
 * //               },
 * //             ],
 * //             next: "STRING_VALUE",
 * //             handover: "STRING_VALUE",
 * //             outcomeDescription: "STRING_VALUE",
 * //             responses: [ // PhaseResponseList
 * //               { // PhaseResponse
 * //                 id: "STRING_VALUE", // required
 * //                 description: "STRING_VALUE", // required
 * //                 request: "STRING_VALUE", // required
 * //               },
 * //             ],
 * //             action: { // PhaseAction
 * //               description: "STRING_VALUE", // required
 * //               requiredTools: [
 * //                 "STRING_VALUE",
 * //               ],
 * //               completesOnRequiredTool: true || false,
 * //             },
 * //             policyRules: [ // PolicyRuleRefList
 * //               "STRING_VALUE",
 * //             ],
 * //             review: { // PolicyReviewSettings
 * //               policyId: "STRING_VALUE", // required
 * //               ruleIds: [ // PolicyRuleIdList
 * //                 "STRING_VALUE",
 * //               ],
 * //               reviewStageId: "STRING_VALUE",
 * //             },
 * //           },
 * //         ],
 * //         capabilities: [ // CapabilityList
 * //           { // Capability
 * //             id: "STRING_VALUE", // required
 * //             description: "STRING_VALUE", // required
 * //             instructions: "STRING_VALUE",
 * //             phases: [ // required
 * //               "STRING_VALUE",
 * //             ],
 * //             conversationScope: "organisation" || "workspace",
 * //           },
 * //         ],
 * //       },
 * //       answers: { // AnswerSettings
 * //         followUpQuestions: true || false,
 * //         citations: { // CitationSettings
 * //           citesUserMessages: true || false,
 * //         },
 * //         mediaEmbeds: { // MediaEmbedSettings
 * //           enabled: true || false,
 * //           reservedResultCount: Number("int"),
 * //         },
 * //       },
 * //       conversation: { // ConversationSettings
 * //         inputPlaceholder: "STRING_VALUE",
 * //         timeZone: "STRING_VALUE",
 * //       },
 * //       attachments: { // AttachmentSettings
 * //         enabled: true || false,
 * //         maxFiles: Number("int"),
 * //         maxByteSize: Number("long"),
 * //         acceptedTypes: [
 * //           "STRING_VALUE",
 * //         ],
 * //       },
 * //       contentSafety: { // ContentSafety
 * //         guardrail: "STRING_VALUE",
 * //       },
 * //       revealsWithheldDocuments: true || false,
 * //       memory: { // MemorySettings
 * //         enabled: true || false,
 * //         memoryStoreId: "STRING_VALUE",
 * //         minimumRelevance: Number("float"),
 * //         maxResults: Number("int"),
 * //         remembersPreferences: true || false,
 * //         remembersSummaries: true || false,
 * //       },
 * //       voice: { // VoiceSettings
 * //         provider: "browser" || "cloud",
 * //         voiceId: "STRING_VALUE",
 * //         quality: "natural" || "standard",
 * //         language: "STRING_VALUE",
 * //       },
 * //       liveAvatar: { // LiveAvatarSettings
 * //         provider: "heygen",
 * //         secretId: "STRING_VALUE", // required
 * //         answerVersion: "STRING_VALUE",
 * //         triggerPhrases: [ // PhraseList // required
 * //           "STRING_VALUE",
 * //         ],
 * //         avatarId: "STRING_VALUE", // required
 * //         voiceId: "STRING_VALUE", // required
 * //         contextId: "STRING_VALUE", // required
 * //         language: "STRING_VALUE", // required
 * //         holdingPhrases: { // HoldingPhrases
 * //           openers: [
 * //             "STRING_VALUE",
 * //           ],
 * //           groups: [ // PhraseGroupList
 * //             "<PhraseList>",
 * //           ],
 * //           stillProcessing: "STRING_VALUE",
 * //           followUp: "STRING_VALUE",
 * //           intervalMs: Number("int"),
 * //           skipChance: Number("float"),
 * //         },
 * //         muteWhileSpeaking: true || false,
 * //         speechToText: "deepgram" || "assembly_ai" || "gladia" || "elevenlabs",
 * //         inactivityTimeoutMs: Number("long"),
 * //         videoAlignment: "STRING_VALUE",
 * //         voiceTuning: { // AvatarVoiceTuning
 * //           speed: Number("float"),
 * //           model: "STRING_VALUE",
 * //           stability: Number("float"),
 * //           style: Number("float"),
 * //         },
 * //         pauseAndResume: { // PauseAndResume
 * //           openingIntro: "STRING_VALUE", // required
 * //           resumeIntro: "STRING_VALUE", // required
 * //           pausedTimeoutMs: Number("int"),
 * //         },
 * //       },
 * //       journey: { // JourneySettings
 * //         poster: { // JourneyPoster
 * //           label: "STRING_VALUE", // required
 * //           footer: [ // JourneyLineList
 * //             "STRING_VALUE",
 * //           ],
 * //         },
 * //         start: { // JourneyIntroduction
 * //           eyebrow: "STRING_VALUE",
 * //           title: "STRING_VALUE", // required
 * //           lead: "STRING_VALUE",
 * //           buttonLabel: "STRING_VALUE", // required
 * //         },
 * //         resume: {
 * //           eyebrow: "STRING_VALUE",
 * //           title: "STRING_VALUE", // required
 * //           lead: "STRING_VALUE",
 * //           buttonLabel: "STRING_VALUE", // required
 * //         },
 * //       },
 * //       runAs: { // RunAs
 * //         roleId: "STRING_VALUE", // required
 * //       },
 * //       unattended: { // UnattendedSettings
 * //         notice: "STRING_VALUE",
 * //         progress: "phases" || "policy_sections",
 * //         emails: { // UnattendedRunEmails
 * //           succeeded: { // UnattendedRunEmail
 * //             subject: "STRING_VALUE", // required
 * //             actionLabel: "STRING_VALUE",
 * //             blocks: [ // EmailBlockList // required
 * //               { // EmailBlock
 * //                 kind: "paragraph" || "heading" || "list", // required
 * //                 text: "STRING_VALUE",
 * //                 items: [ // EmailTextList
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 shownWhen: "recipient_name" || "agent_name" || "run_title" || "run_id" || "status" || "outcome" || "started_at" || "ended_at" || "link",
 * //               },
 * //             ],
 * //           },
 * //           needsPerson: {
 * //             subject: "STRING_VALUE", // required
 * //             actionLabel: "STRING_VALUE",
 * //             blocks: [ // required
 * //               {
 * //                 kind: "paragraph" || "heading" || "list", // required
 * //                 text: "STRING_VALUE",
 * //                 items: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 shownWhen: "recipient_name" || "agent_name" || "run_title" || "run_id" || "status" || "outcome" || "started_at" || "ended_at" || "link",
 * //               },
 * //             ],
 * //           },
 * //           failed: {
 * //             subject: "STRING_VALUE", // required
 * //             actionLabel: "STRING_VALUE",
 * //             blocks: [ // required
 * //               {
 * //                 kind: "paragraph" || "heading" || "list", // required
 * //                 text: "STRING_VALUE",
 * //                 items: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 shownWhen: "recipient_name" || "agent_name" || "run_title" || "run_id" || "status" || "outcome" || "started_at" || "ended_at" || "link",
 * //               },
 * //             ],
 * //           },
 * //           interrupted: {
 * //             subject: "STRING_VALUE", // required
 * //             actionLabel: "STRING_VALUE",
 * //             blocks: [ // required
 * //               {
 * //                 kind: "paragraph" || "heading" || "list", // required
 * //                 text: "STRING_VALUE",
 * //                 items: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 shownWhen: "recipient_name" || "agent_name" || "run_title" || "run_id" || "status" || "outcome" || "started_at" || "ended_at" || "link",
 * //               },
 * //             ],
 * //           },
 * //         },
 * //         recipients: { // UnattendedRunRecipients
 * //           emailsInvoker: true || false,
 * //           addresses: [ // EmailAddressList
 * //             "STRING_VALUE",
 * //           ],
 * //           addressesWhen: "always" || "invoker_not_emailed",
 * //         },
 * //       },
 * //     },
 * //     etag: "STRING_VALUE", // required
 * //   },
 * //   historyEntry: { // HistoryEntry
 * //     id: "STRING_VALUE", // required
 * //     agentId: "STRING_VALUE", // required
 * //     version: "STRING_VALUE",
 * //     versionId: "STRING_VALUE", // required
 * //     previousVersion: "STRING_VALUE",
 * //     previousVersionId: "STRING_VALUE",
 * //     kind: "publish" || "rollback" || "migration", // required
 * //     changedAt: new Date("TIMESTAMP"), // required
 * //     changedBy: {
 * //       userId: "STRING_VALUE",
 * //       apiClientId: "STRING_VALUE",
 * //       displayName: "STRING_VALUE", // required
 * //     },
 * //     note: "STRING_VALUE",
 * //     changedMembers: [
 * //       "STRING_VALUE",
 * //     ],
 * //     configuration: {
 * //       guidance: {
 * //         identity: "STRING_VALUE",
 * //         instructions: "STRING_VALUE",
 * //         relevance: "STRING_VALUE",
 * //         definitions: "STRING_VALUE",
 * //         searchTopics: "STRING_VALUE",
 * //         resultEvaluation: "STRING_VALUE",
 * //         limitedEvidence: "STRING_VALUE",
 * //       },
 * //       models: {
 * //         answer: {
 * //           model: "STRING_VALUE",
 * //           temperature: Number("float"),
 * //           topP: Number("float"),
 * //           topK: Number("int"),
 * //           maxOutputTokens: Number("int"),
 * //           maxAttempts: Number("int"),
 * //           reasoning: "<ReasoningSettings>",
 * //           maxContinuations: Number("int"),
 * //         },
 * //         planning: "<ModelSettings>",
 * //         summary: "<ModelSettings>",
 * //         classification: "<ModelSettings>",
 * //         searchTopics: "<ModelSettings>",
 * //         title: {
 * //           model: "STRING_VALUE",
 * //           maxOutputTokens: Number("int"),
 * //           maxAttempts: Number("int"),
 * //         },
 * //       },
 * //       knowledgeBases: [
 * //         {
 * //           knowledgeBaseId: "STRING_VALUE", // required
 * //           description: "STRING_VALUE",
 * //           maxQueries: Number("int"),
 * //           resultsPerSearch: Number("int"),
 * //           minimumScore: Number("float"),
 * //           minimumRelevance: Number("float"),
 * //           transcriptPanel: true || false,
 * //           evaluation: {
 * //             method: "reranker" || "model",
 * //             maxSearchResults: Number("int"),
 * //             maxResults: Number("int"),
 * //             judge: "<ModelSettings>",
 * //             reranker: "STRING_VALUE",
 * //           },
 * //         },
 * //       ],
 * //       policies: [
 * //         {
 * //           policyId: "STRING_VALUE", // required
 * //         },
 * //       ],
 * //       connectors: [
 * //         {
 * //           connectorId: "STRING_VALUE", // required
 * //         },
 * //       ],
 * //       workflow: {
 * //         entryPhase: "STRING_VALUE",
 * //         phases: [
 * //           {
 * //             id: "STRING_VALUE", // required
 * //             kind: "conversational" || "gather_info" || "take_action" || "policy_review", // required
 * //             instructions: "STRING_VALUE",
 * //             tools: [
 * //               {
 * //                 name: "STRING_VALUE",
 * //                 mcpServerId: "STRING_VALUE",
 * //                 tools: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 excludedTools: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 description: "STRING_VALUE",
 * //                 enabled: true || false,
 * //                 use: "answer" || "context" || "default",
 * //                 citationLabel: "STRING_VALUE",
 * //                 search: {
 * //                   modes: [ // required
 * //                     "evaluated" || "unevaluated",
 * //                   ],
 * //                   version: "STRING_VALUE", // required
 * //                 },
 * //               },
 * //             ],
 * //             transitions: [
 * //               {
 * //                 to: "STRING_VALUE", // required
 * //                 condition: "STRING_VALUE", // required
 * //                 kind: "completion" || "alternative" || "skip",
 * //                 skipLabel: "STRING_VALUE",
 * //                 requiresUserChoice: true || false,
 * //                 when: {
 * //                   source: "tool_result" || "saved_field",
 * //                   field: "STRING_VALUE", // required
 * //                   equals: "DOCUMENT_VALUE", // required
 * //                 },
 * //                 handover: "STRING_VALUE",
 * //                 startedIn: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 notStartedIn: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //               },
 * //             ],
 * //             maxSteps: Number("int"),
 * //             reasoning: "<ReasoningSettings>",
 * //             opening: {
 * //               message: "STRING_VALUE",
 * //               input: "DOCUMENT_VALUE",
 * //               onEveryEntry: true || false,
 * //             },
 * //             step: {
 * //               id: "STRING_VALUE", // required
 * //               label: "STRING_VALUE", // required
 * //               doneWhen: "STRING_VALUE",
 * //             },
 * //             onEnd: {
 * //               type: "restart" || "close", // required
 * //               restartIn: "STRING_VALUE",
 * //               closingMessage: "STRING_VALUE",
 * //             },
 * //             unattended: true || false,
 * //             repliesOnEntry: true || false,
 * //             toolCallChecks: {
 * //               policy: "STRING_VALUE", // required
 * //               model: "STRING_VALUE",
 * //               maxRetries: Number("int"),
 * //             },
 * //             attributionChecks: {
 * //               model: "STRING_VALUE",
 * //               maxRetries: Number("int"),
 * //               mode: "record" || "enforce",
 * //             },
 * //             fields: [
 * //               {
 * //                 id: "STRING_VALUE", // required
 * //                 kind: "field" || "prerequisite",
 * //                 description: "STRING_VALUE",
 * //                 request: "STRING_VALUE",
 * //                 optional: true || false,
 * //                 type: "text" || "document" || "date" || "number" || "boolean",
 * //                 acceptedTypes: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 maxByteSize: Number("long"),
 * //                 documentField: "STRING_VALUE",
 * //                 sources: [
 * //                   {
 * //                     kind: "tool_result" || "allowed_values" || "earlier_phase" || "person", // required
 * //                     toolName: "STRING_VALUE",
 * //                     path: "STRING_VALUE",
 * //                     values: [
 * //                       "STRING_VALUE",
 * //                     ],
 * //                     phase: "STRING_VALUE",
 * //                     field: "STRING_VALUE",
 * //                   },
 * //                 ],
 * //                 remembersAnswer: true || false,
 * //                 prerequisite: "STRING_VALUE",
 * //               },
 * //             ],
 * //             next: "STRING_VALUE",
 * //             handover: "STRING_VALUE",
 * //             outcomeDescription: "STRING_VALUE",
 * //             responses: [
 * //               {
 * //                 id: "STRING_VALUE", // required
 * //                 description: "STRING_VALUE", // required
 * //                 request: "STRING_VALUE", // required
 * //               },
 * //             ],
 * //             action: {
 * //               description: "STRING_VALUE", // required
 * //               requiredTools: "<ToolNameList>",
 * //               completesOnRequiredTool: true || false,
 * //             },
 * //             policyRules: [
 * //               "STRING_VALUE",
 * //             ],
 * //             review: {
 * //               policyId: "STRING_VALUE", // required
 * //               ruleIds: [
 * //                 "STRING_VALUE",
 * //               ],
 * //               reviewStageId: "STRING_VALUE",
 * //             },
 * //           },
 * //         ],
 * //         capabilities: [
 * //           {
 * //             id: "STRING_VALUE", // required
 * //             description: "STRING_VALUE", // required
 * //             instructions: "STRING_VALUE",
 * //             phases: "<PhaseIdList>", // required
 * //             conversationScope: "organisation" || "workspace",
 * //           },
 * //         ],
 * //       },
 * //       answers: {
 * //         followUpQuestions: true || false,
 * //         citations: {
 * //           citesUserMessages: true || false,
 * //         },
 * //         mediaEmbeds: {
 * //           enabled: true || false,
 * //           reservedResultCount: Number("int"),
 * //         },
 * //       },
 * //       conversation: {
 * //         inputPlaceholder: "STRING_VALUE",
 * //         timeZone: "STRING_VALUE",
 * //       },
 * //       attachments: {
 * //         enabled: true || false,
 * //         maxFiles: Number("int"),
 * //         maxByteSize: Number("long"),
 * //         acceptedTypes: [
 * //           "STRING_VALUE",
 * //         ],
 * //       },
 * //       contentSafety: {
 * //         guardrail: "STRING_VALUE",
 * //       },
 * //       revealsWithheldDocuments: true || false,
 * //       memory: {
 * //         enabled: true || false,
 * //         memoryStoreId: "STRING_VALUE",
 * //         minimumRelevance: Number("float"),
 * //         maxResults: Number("int"),
 * //         remembersPreferences: true || false,
 * //         remembersSummaries: true || false,
 * //       },
 * //       voice: {
 * //         provider: "browser" || "cloud",
 * //         voiceId: "STRING_VALUE",
 * //         quality: "natural" || "standard",
 * //         language: "STRING_VALUE",
 * //       },
 * //       liveAvatar: {
 * //         provider: "heygen",
 * //         secretId: "STRING_VALUE", // required
 * //         answerVersion: "STRING_VALUE",
 * //         triggerPhrases: "<PhraseList>", // required
 * //         avatarId: "STRING_VALUE", // required
 * //         voiceId: "STRING_VALUE", // required
 * //         contextId: "STRING_VALUE", // required
 * //         language: "STRING_VALUE", // required
 * //         holdingPhrases: {
 * //           openers: "<PhraseList>",
 * //           groups: [
 * //             "<PhraseList>",
 * //           ],
 * //           stillProcessing: "STRING_VALUE",
 * //           followUp: "STRING_VALUE",
 * //           intervalMs: Number("int"),
 * //           skipChance: Number("float"),
 * //         },
 * //         muteWhileSpeaking: true || false,
 * //         speechToText: "deepgram" || "assembly_ai" || "gladia" || "elevenlabs",
 * //         inactivityTimeoutMs: Number("long"),
 * //         videoAlignment: "STRING_VALUE",
 * //         voiceTuning: {
 * //           speed: Number("float"),
 * //           model: "STRING_VALUE",
 * //           stability: Number("float"),
 * //           style: Number("float"),
 * //         },
 * //         pauseAndResume: {
 * //           openingIntro: "STRING_VALUE", // required
 * //           resumeIntro: "STRING_VALUE", // required
 * //           pausedTimeoutMs: Number("int"),
 * //         },
 * //       },
 * //       journey: {
 * //         poster: {
 * //           label: "STRING_VALUE", // required
 * //           footer: [
 * //             "STRING_VALUE",
 * //           ],
 * //         },
 * //         start: {
 * //           eyebrow: "STRING_VALUE",
 * //           title: "STRING_VALUE", // required
 * //           lead: "STRING_VALUE",
 * //           buttonLabel: "STRING_VALUE", // required
 * //         },
 * //         resume: {
 * //           eyebrow: "STRING_VALUE",
 * //           title: "STRING_VALUE", // required
 * //           lead: "STRING_VALUE",
 * //           buttonLabel: "STRING_VALUE", // required
 * //         },
 * //       },
 * //       runAs: {
 * //         roleId: "STRING_VALUE", // required
 * //       },
 * //       unattended: {
 * //         notice: "STRING_VALUE",
 * //         progress: "phases" || "policy_sections",
 * //         emails: {
 * //           succeeded: {
 * //             subject: "STRING_VALUE", // required
 * //             actionLabel: "STRING_VALUE",
 * //             blocks: [ // required
 * //               {
 * //                 kind: "paragraph" || "heading" || "list", // required
 * //                 text: "STRING_VALUE",
 * //                 items: [
 * //                   "STRING_VALUE",
 * //                 ],
 * //                 shownWhen: "recipient_name" || "agent_name" || "run_title" || "run_id" || "status" || "outcome" || "started_at" || "ended_at" || "link",
 * //               },
 * //             ],
 * //           },
 * //           needsPerson: "<UnattendedRunEmail>",
 * //           failed: "<UnattendedRunEmail>",
 * //           interrupted: "<UnattendedRunEmail>",
 * //         },
 * //         recipients: {
 * //           emailsInvoker: true || false,
 * //           addresses: [
 * //             "STRING_VALUE",
 * //           ],
 * //           addressesWhen: "always" || "invoker_not_emailed",
 * //         },
 * //       },
 * //     },
 * //   },
 * // };
 *
 * ```
 *
 * @param PublishAgentVersionCommandInput - {@link PublishAgentVersionCommandInput}
 * @returns {@link PublishAgentVersionCommandOutput}
 * @see {@link PublishAgentVersionCommandInput} for command's `input` shape.
 * @see {@link PublishAgentVersionCommandOutput} for command's `response` shape.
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
 * @throws {@link NotFoundError} (client fault)
 *  The record does not exist, or the caller may not see it. The two are deliberately the same, so
 * identifiers cannot be probed. An agent that has no live version, because none has been published
 * or chosen yet, answers `NO_LIVE_VERSION` wherever `live` is asked for: name a version instead, or
 * publish one to make it live.
 *
 * @throws {@link PreconditionFailedError} (client fault)
 *  `If-Match` does not match the resource's current ETag: it changed since the caller read it.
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
 * @example Publish the tested draft as a new version
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   expectedLive: "october-release",
 *   name: "november-release",
 *   note: "Quotes the policy clause it relied on.",
 *   version: "draft"
 * };
 * const command = new PublishAgentVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"live-t-RTXuzzmm5n-5Y7"`,
 *   historyEntry: {
 *     agentId: "GHT7YRWXPL",
 *     changedAt: "2026-11-14T02:03:04.000Z",
 *     changedBy: {
 *       displayName: "Aroha Ngata",
 *       userId: "3c9e2f4a-6b1d-4e8f-a2c7-5d0b9e1f3a64"
 *     },
 *     changedMembers: [
 *       "guidance.instructions"
 *     ],
 *     id: "0193a6f4-5a6b-7c8d-9e0f-102132435465",
 *     kind: "publish",
 *     note: "Quotes the policy clause it relied on.",
 *     previousVersion: "october-release",
 *     previousVersionId: "9B03D6F2",
 *     version: "november-release",
 *     versionId: "4C1E9A27"
 *   },
 *   live: {
 *     publishedAt: "2026-11-14T02:03:04.000Z",
 *     publishedBy: {
 *       displayName: "Aroha Ngata",
 *       userId: "3c9e2f4a-6b1d-4e8f-a2c7-5d0b9e1f3a64"
 *     },
 *     version: "november-release",
 *     versionId: "4C1E9A27"
 *   },
 *   version: {
 *     agentId: "GHT7YRWXPL",
 *     basedOn: "draft",
 *     changedMembers: [
 *       "guidance.instructions"
 *     ],
 *     createdAt: "2026-11-14T02:03:04.000Z",
 *     createdBy: {
 *       displayName: "Aroha Ngata",
 *       userId: "3c9e2f4a-6b1d-4e8f-a2c7-5d0b9e1f3a64"
 *     },
 *     etag: `"november-release-1-Qp4mLw8sZt2aXe"`,
 *     name: "november-release",
 *     note: "Quotes the policy clause it relied on.",
 *     source: "publish",
 *     status: "live",
 *     versionId: "4C1E9A27"
 *   }
 * }
 * *\/
 * ```
 *
 * @example Roll back to an earlier version
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   note: "The November wording confused casual staff.",
 *   version: "october-release"
 * };
 * const command = new PublishAgentVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"live-OX3eglzDNKzdvym8"`,
 *   historyEntry: {
 *     agentId: "GHT7YRWXPL",
 *     changedAt: "2026-11-15T21:40:00.000Z",
 *     changedBy: {
 *       displayName: "Aroha Ngata",
 *       userId: "3c9e2f4a-6b1d-4e8f-a2c7-5d0b9e1f3a64"
 *     },
 *     changedMembers: [
 *       "guidance.instructions"
 *     ],
 *     id: "0193a6f9-1b2c-7d3e-8f40-516273849506",
 *     kind: "rollback",
 *     note: "Rolled back to october-release. The November wording confused casual staff.",
 *     previousVersion: "november-release",
 *     previousVersionId: "4C1E9A27",
 *     version: "v8",
 *     versionId: "7D2A5C90"
 *   },
 *   live: {
 *     publishedAt: "2026-11-15T21:40:00.000Z",
 *     publishedBy: {
 *       displayName: "Aroha Ngata",
 *       userId: "3c9e2f4a-6b1d-4e8f-a2c7-5d0b9e1f3a64"
 *     },
 *     version: "v8",
 *     versionId: "7D2A5C90"
 *   },
 *   version: {
 *     agentId: "GHT7YRWXPL",
 *     basedOn: "october-release",
 *     createdAt: "2026-11-15T21:40:00.000Z",
 *     createdBy: {
 *       displayName: "Aroha Ngata",
 *       userId: "3c9e2f4a-6b1d-4e8f-a2c7-5d0b9e1f3a64"
 *     },
 *     etag: `"v8-1-Hn7cVb3kRd9wYu"`,
 *     name: "v8",
 *     note: "Rolled back to october-release. The November wording confused casual staff.",
 *     publishedAt: "2026-11-15T21:40:00.000Z",
 *     source: "publish",
 *     status: "live",
 *     versionId: "7D2A5C90"
 *   }
 * }
 * *\/
 * ```
 *
 * @example Live changed since the caller looked
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   expectedLive: "september-release",
 *   version: "october-release"
 * };
 * const command = new PublishAgentVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class PublishAgentVersionCommand extends command<PublishAgentVersionCommandInput, PublishAgentVersionCommandOutput>(
  _ep0,
  _mw0,
  "PublishAgentVersion",
  PublishAgentVersion$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: PublishAgentVersionInput;
      output: PublishAgentVersionOutput;
    };
    sdk: {
      input: PublishAgentVersionCommandInput;
      output: PublishAgentVersionCommandOutput;
    };
  };
}
