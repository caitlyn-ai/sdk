// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { UpdateDraftVersionInput, UpdateDraftVersionOutput } from "../models/models_0";
import { UpdateDraftVersion$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link UpdateDraftVersionCommand}.
 */
export interface UpdateDraftVersionCommandInput extends UpdateDraftVersionInput {}
/**
 * @public
 *
 * The output of {@link UpdateDraftVersionCommand}.
 */
export interface UpdateDraftVersionCommandOutput extends UpdateDraftVersionOutput, __MetadataBearer {}

/**
 * Edits the draft with a partial update of its configuration.
 *
 * Members that are absent stay unchanged, nested objects are merged and lists are replaced whole,
 * each item taken as sent with defaults for its absent members. To return a member to its default,
 * name it in `clear`; naming a member that is not clearable, or one the same request also sets, is
 * refused with 400 `VALIDATION_FAILED`. A draft whose configuration would pass 256 KiB is refused
 * with 400 `CONFIGURATION_TOO_LARGE`. `If-Match: *` compares no ETag: it is treated as no `If-Match`,
 * so the change applies to the draft as it is. If the draft is changed by another write while this
 * one is being made, the server reads it again and applies the change again, up to three attempts
 * in all, then refuses with 409 `CONFLICT`: the draft kept changing, so try again. Returns the whole
 * draft and its new ETag.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, UpdateDraftVersionCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, UpdateDraftVersionCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // UpdateDraftVersionInput
 *   guidance: { // AgentGuidance
 *     identity: "STRING_VALUE",
 *     instructions: "STRING_VALUE",
 *     relevance: "STRING_VALUE",
 *     definitions: "STRING_VALUE",
 *     searchTopics: "STRING_VALUE",
 *     resultEvaluation: "STRING_VALUE",
 *     limitedEvidence: "STRING_VALUE",
 *   },
 *   models: { // AgentModels
 *     answer: { // AnswerModelSettings
 *       model: "STRING_VALUE",
 *       temperature: Number("float"),
 *       topP: Number("float"),
 *       topK: Number("int"),
 *       maxOutputTokens: Number("int"),
 *       maxAttempts: Number("int"),
 *       reasoning: { // ReasoningSettings
 *         enabled: true || false,
 *         effort: "low" || "medium" || "high" || "xhigh" || "max",
 *       },
 *       maxContinuations: Number("int"),
 *     },
 *     planning: { // ModelSettings
 *       model: "STRING_VALUE",
 *       temperature: Number("float"),
 *       topP: Number("float"),
 *       topK: Number("int"),
 *       maxOutputTokens: Number("int"),
 *       maxAttempts: Number("int"),
 *       reasoning: {
 *         enabled: true || false,
 *         effort: "low" || "medium" || "high" || "xhigh" || "max",
 *       },
 *     },
 *     summary: {
 *       model: "STRING_VALUE",
 *       temperature: Number("float"),
 *       topP: Number("float"),
 *       topK: Number("int"),
 *       maxOutputTokens: Number("int"),
 *       maxAttempts: Number("int"),
 *       reasoning: {
 *         enabled: true || false,
 *         effort: "low" || "medium" || "high" || "xhigh" || "max",
 *       },
 *     },
 *     classification: {
 *       model: "STRING_VALUE",
 *       temperature: Number("float"),
 *       topP: Number("float"),
 *       topK: Number("int"),
 *       maxOutputTokens: Number("int"),
 *       maxAttempts: Number("int"),
 *       reasoning: {
 *         enabled: true || false,
 *         effort: "low" || "medium" || "high" || "xhigh" || "max",
 *       },
 *     },
 *     searchTopics: {
 *       model: "STRING_VALUE",
 *       temperature: Number("float"),
 *       topP: Number("float"),
 *       topK: Number("int"),
 *       maxOutputTokens: Number("int"),
 *       maxAttempts: Number("int"),
 *       reasoning: {
 *         enabled: true || false,
 *         effort: "low" || "medium" || "high" || "xhigh" || "max",
 *       },
 *     },
 *     title: { // TitleModelSettings
 *       model: "STRING_VALUE",
 *       maxOutputTokens: Number("int"),
 *       maxAttempts: Number("int"),
 *     },
 *   },
 *   knowledgeBases: [ // KnowledgeBaseBindingList
 *     { // KnowledgeBaseBinding
 *       knowledgeBaseId: "STRING_VALUE", // required
 *       description: "STRING_VALUE",
 *       maxQueries: Number("int"),
 *       resultsPerSearch: Number("int"),
 *       minimumScore: Number("float"),
 *       minimumRelevance: Number("float"),
 *       transcriptPanel: true || false,
 *       evaluation: { // ResultEvaluation
 *         method: "reranker" || "model",
 *         maxSearchResults: Number("int"),
 *         maxResults: Number("int"),
 *         judge: {
 *           model: "STRING_VALUE",
 *           temperature: Number("float"),
 *           topP: Number("float"),
 *           topK: Number("int"),
 *           maxOutputTokens: Number("int"),
 *           maxAttempts: Number("int"),
 *           reasoning: "<ReasoningSettings>",
 *         },
 *         reranker: "STRING_VALUE",
 *       },
 *     },
 *   ],
 *   policies: [ // PolicyBindingList
 *     { // PolicyBinding
 *       policyId: "STRING_VALUE", // required
 *     },
 *   ],
 *   connectors: [ // ConnectorBindingList
 *     { // ConnectorBinding
 *       connectorId: "STRING_VALUE", // required
 *     },
 *   ],
 *   workflow: { // AgentWorkflow
 *     entryPhase: "STRING_VALUE",
 *     phases: [ // PhaseList
 *       { // Phase
 *         id: "STRING_VALUE", // required
 *         kind: "conversational" || "gather_info" || "take_action" || "policy_review", // required
 *         instructions: "STRING_VALUE",
 *         tools: [ // PhaseToolList
 *           { // PhaseTool
 *             name: "STRING_VALUE",
 *             mcpServerId: "STRING_VALUE",
 *             tools: [ // ToolNameList
 *               "STRING_VALUE",
 *             ],
 *             excludedTools: [
 *               "STRING_VALUE",
 *             ],
 *             description: "STRING_VALUE",
 *             enabled: true || false,
 *             use: "answer" || "context" || "default",
 *             citationLabel: "STRING_VALUE",
 *             search: { // ToolSearchSettings
 *               modes: [ // SearchModeList // required
 *                 "evaluated" || "unevaluated",
 *               ],
 *               version: "STRING_VALUE", // required
 *             },
 *           },
 *         ],
 *         transitions: [ // PhaseTransitionList
 *           { // PhaseTransition
 *             to: "STRING_VALUE", // required
 *             condition: "STRING_VALUE", // required
 *             kind: "completion" || "alternative" || "skip",
 *             skipLabel: "STRING_VALUE",
 *             requiresUserChoice: true || false,
 *             when: { // TransitionMatch
 *               source: "tool_result" || "saved_field",
 *               field: "STRING_VALUE", // required
 *               equals: "DOCUMENT_VALUE", // required
 *             },
 *             handover: "STRING_VALUE",
 *             startedIn: [ // PhaseIdList
 *               "STRING_VALUE",
 *             ],
 *             notStartedIn: [
 *               "STRING_VALUE",
 *             ],
 *           },
 *         ],
 *         maxSteps: Number("int"),
 *         reasoning: "<ReasoningSettings>",
 *         opening: { // PhaseOpening
 *           message: "STRING_VALUE",
 *           input: "DOCUMENT_VALUE",
 *           onEveryEntry: true || false,
 *         },
 *         step: { // JourneyStep
 *           id: "STRING_VALUE", // required
 *           label: "STRING_VALUE", // required
 *           doneWhen: "STRING_VALUE",
 *         },
 *         onEnd: { // PhaseEnd
 *           type: "restart" || "close", // required
 *           restartIn: "STRING_VALUE",
 *           closingMessage: "STRING_VALUE",
 *         },
 *         unattended: true || false,
 *         repliesOnEntry: true || false,
 *         toolCallChecks: { // ToolCallChecks
 *           policy: "STRING_VALUE", // required
 *           model: "STRING_VALUE",
 *           maxRetries: Number("int"),
 *         },
 *         attributionChecks: { // AttributionChecks
 *           model: "STRING_VALUE",
 *           maxRetries: Number("int"),
 *           mode: "record" || "enforce",
 *         },
 *         fields: [ // PhaseFieldList
 *           { // PhaseField
 *             id: "STRING_VALUE", // required
 *             kind: "field" || "prerequisite",
 *             description: "STRING_VALUE",
 *             request: "STRING_VALUE",
 *             optional: true || false,
 *             type: "text" || "document" || "date" || "number" || "boolean",
 *             acceptedTypes: [ // DocumentExtensionList
 *               "STRING_VALUE",
 *             ],
 *             maxByteSize: Number("long"),
 *             documentField: "STRING_VALUE",
 *             sources: [ // FieldSourceList
 *               { // FieldSource
 *                 kind: "tool_result" || "allowed_values" || "earlier_phase" || "person", // required
 *                 toolName: "STRING_VALUE",
 *                 path: "STRING_VALUE",
 *                 values: [ // AllowedValueList
 *                   "STRING_VALUE",
 *                 ],
 *                 phase: "STRING_VALUE",
 *                 field: "STRING_VALUE",
 *               },
 *             ],
 *             remembersAnswer: true || false,
 *             prerequisite: "STRING_VALUE",
 *           },
 *         ],
 *         next: "STRING_VALUE",
 *         handover: "STRING_VALUE",
 *         outcomeDescription: "STRING_VALUE",
 *         responses: [ // PhaseResponseList
 *           { // PhaseResponse
 *             id: "STRING_VALUE", // required
 *             description: "STRING_VALUE", // required
 *             request: "STRING_VALUE", // required
 *           },
 *         ],
 *         action: { // PhaseAction
 *           description: "STRING_VALUE", // required
 *           requiredTools: [
 *             "STRING_VALUE",
 *           ],
 *           completesOnRequiredTool: true || false,
 *         },
 *         policyRules: [ // PolicyRuleRefList
 *           "STRING_VALUE",
 *         ],
 *         review: { // PolicyReviewSettings
 *           policyId: "STRING_VALUE", // required
 *           ruleIds: [ // PolicyRuleIdList
 *             "STRING_VALUE",
 *           ],
 *           reviewStageId: "STRING_VALUE",
 *         },
 *       },
 *     ],
 *     capabilities: [ // CapabilityList
 *       { // Capability
 *         id: "STRING_VALUE", // required
 *         description: "STRING_VALUE", // required
 *         instructions: "STRING_VALUE",
 *         phases: [ // required
 *           "STRING_VALUE",
 *         ],
 *         conversationScope: "organisation" || "workspace",
 *       },
 *     ],
 *   },
 *   answers: { // AnswerSettings
 *     followUpQuestions: true || false,
 *     citations: { // CitationSettings
 *       citesUserMessages: true || false,
 *     },
 *     mediaEmbeds: { // MediaEmbedSettings
 *       enabled: true || false,
 *       reservedResultCount: Number("int"),
 *     },
 *   },
 *   conversation: { // ConversationSettings
 *     inputPlaceholder: "STRING_VALUE",
 *     timeZone: "STRING_VALUE",
 *   },
 *   attachments: { // AttachmentSettings
 *     enabled: true || false,
 *     maxFiles: Number("int"),
 *     maxByteSize: Number("long"),
 *     acceptedTypes: [
 *       "STRING_VALUE",
 *     ],
 *   },
 *   contentSafety: { // ContentSafety
 *     guardrail: "STRING_VALUE",
 *   },
 *   revealsWithheldDocuments: true || false,
 *   memory: { // MemorySettings
 *     enabled: true || false,
 *     memoryStoreId: "STRING_VALUE",
 *     minimumRelevance: Number("float"),
 *     maxResults: Number("int"),
 *     remembersPreferences: true || false,
 *     remembersSummaries: true || false,
 *   },
 *   voice: { // VoiceSettings
 *     provider: "browser" || "cloud",
 *     voiceId: "STRING_VALUE",
 *     quality: "natural" || "standard",
 *     language: "STRING_VALUE",
 *   },
 *   liveAvatar: { // LiveAvatarSettings
 *     provider: "heygen",
 *     secretId: "STRING_VALUE", // required
 *     answerVersion: "STRING_VALUE",
 *     triggerPhrases: [ // PhraseList // required
 *       "STRING_VALUE",
 *     ],
 *     avatarId: "STRING_VALUE", // required
 *     voiceId: "STRING_VALUE", // required
 *     contextId: "STRING_VALUE", // required
 *     language: "STRING_VALUE", // required
 *     holdingPhrases: { // HoldingPhrases
 *       openers: [
 *         "STRING_VALUE",
 *       ],
 *       groups: [ // PhraseGroupList
 *         "<PhraseList>",
 *       ],
 *       stillProcessing: "STRING_VALUE",
 *       followUp: "STRING_VALUE",
 *       intervalMs: Number("int"),
 *       skipChance: Number("float"),
 *     },
 *     muteWhileSpeaking: true || false,
 *     speechToText: "deepgram" || "assembly_ai" || "gladia" || "elevenlabs",
 *     inactivityTimeoutMs: Number("long"),
 *     videoAlignment: "STRING_VALUE",
 *     voiceTuning: { // AvatarVoiceTuning
 *       speed: Number("float"),
 *       model: "STRING_VALUE",
 *       stability: Number("float"),
 *       style: Number("float"),
 *     },
 *     pauseAndResume: { // PauseAndResume
 *       openingIntro: "STRING_VALUE", // required
 *       resumeIntro: "STRING_VALUE", // required
 *       pausedTimeoutMs: Number("int"),
 *     },
 *   },
 *   journey: { // JourneySettings
 *     poster: { // JourneyPoster
 *       label: "STRING_VALUE", // required
 *       footer: [ // JourneyLineList
 *         "STRING_VALUE",
 *       ],
 *     },
 *     start: { // JourneyIntroduction
 *       eyebrow: "STRING_VALUE",
 *       title: "STRING_VALUE", // required
 *       lead: "STRING_VALUE",
 *       buttonLabel: "STRING_VALUE", // required
 *     },
 *     resume: {
 *       eyebrow: "STRING_VALUE",
 *       title: "STRING_VALUE", // required
 *       lead: "STRING_VALUE",
 *       buttonLabel: "STRING_VALUE", // required
 *     },
 *   },
 *   runAs: { // RunAs
 *     roleId: "STRING_VALUE", // required
 *   },
 *   unattended: { // UnattendedSettings
 *     notice: "STRING_VALUE",
 *     progress: "phases" || "policy_sections",
 *     emails: { // UnattendedRunEmails
 *       succeeded: { // UnattendedRunEmail
 *         subject: "STRING_VALUE", // required
 *         actionLabel: "STRING_VALUE",
 *         blocks: [ // EmailBlockList // required
 *           { // EmailBlock
 *             kind: "paragraph" || "heading" || "list", // required
 *             text: "STRING_VALUE",
 *             items: [ // EmailTextList
 *               "STRING_VALUE",
 *             ],
 *             shownWhen: "recipient_name" || "agent_name" || "run_title" || "run_id" || "status" || "outcome" || "started_at" || "ended_at" || "link",
 *           },
 *         ],
 *       },
 *       needsPerson: {
 *         subject: "STRING_VALUE", // required
 *         actionLabel: "STRING_VALUE",
 *         blocks: [ // required
 *           {
 *             kind: "paragraph" || "heading" || "list", // required
 *             text: "STRING_VALUE",
 *             items: [
 *               "STRING_VALUE",
 *             ],
 *             shownWhen: "recipient_name" || "agent_name" || "run_title" || "run_id" || "status" || "outcome" || "started_at" || "ended_at" || "link",
 *           },
 *         ],
 *       },
 *       failed: {
 *         subject: "STRING_VALUE", // required
 *         actionLabel: "STRING_VALUE",
 *         blocks: [ // required
 *           {
 *             kind: "paragraph" || "heading" || "list", // required
 *             text: "STRING_VALUE",
 *             items: [
 *               "STRING_VALUE",
 *             ],
 *             shownWhen: "recipient_name" || "agent_name" || "run_title" || "run_id" || "status" || "outcome" || "started_at" || "ended_at" || "link",
 *           },
 *         ],
 *       },
 *       interrupted: {
 *         subject: "STRING_VALUE", // required
 *         actionLabel: "STRING_VALUE",
 *         blocks: [ // required
 *           {
 *             kind: "paragraph" || "heading" || "list", // required
 *             text: "STRING_VALUE",
 *             items: [
 *               "STRING_VALUE",
 *             ],
 *             shownWhen: "recipient_name" || "agent_name" || "run_title" || "run_id" || "status" || "outcome" || "started_at" || "ended_at" || "link",
 *           },
 *         ],
 *       },
 *     },
 *     recipients: { // UnattendedRunRecipients
 *       emailsInvoker: true || false,
 *       addresses: [ // EmailAddressList
 *         "STRING_VALUE",
 *       ],
 *       addressesWhen: "always" || "invoker_not_emailed",
 *     },
 *   },
 *   agentId: "STRING_VALUE", // required
 *   ifMatch: "STRING_VALUE",
 *   clear: [ // ClearableDraftFieldList
 *     "guidance.identity" || "guidance.instructions" || "guidance.relevance" || "guidance.definitions" || "guidance.searchTopics" || "guidance.resultEvaluation" || "guidance.limitedEvidence" || "models.answer" || "models.planning" || "models.summary" || "models.classification" || "models.searchTopics" || "models.title" || "conversation.inputPlaceholder" || "workflow.capabilities" || "memory" || "voice" || "liveAvatar" || "journey" || "runAs" || "unattended" || "unattended.notice" || "unattended.progress" || "unattended.emails" || "unattended.recipients",
 *   ],
 * };
 * const command = new UpdateDraftVersionCommand(input);
 * const response = await client.send(command);
 * // { // UpdateDraftVersionOutput
 * //   requestId: "STRING_VALUE",
 * //   apiVersion: "STRING_VALUE",
 * //   etag: "STRING_VALUE", // required
 * //   version: { // AgentVersion
 * //     agentId: "STRING_VALUE", // required
 * //     name: "STRING_VALUE",
 * //     versionId: "STRING_VALUE",
 * //     liveVersion: "STRING_VALUE",
 * //     liveVersionId: "STRING_VALUE",
 * //     source: "save" || "publish" || "migration" || "import",
 * //     basedOn: "STRING_VALUE",
 * //     createdAt: new Date("TIMESTAMP"), // required
 * //     createdBy: { // Actor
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
 * // };
 *
 * ```
 *
 * @param UpdateDraftVersionCommandInput - {@link UpdateDraftVersionCommandInput}
 * @returns {@link UpdateDraftVersionCommandOutput}
 * @see {@link UpdateDraftVersionCommandInput} for command's `input` shape.
 * @see {@link UpdateDraftVersionCommandOutput} for command's `response` shape.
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
 * @example Change the instructions and clear the identity
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   clear: [
 *     "guidance.identity"
 *   ],
 *   guidance: {
 *     instructions: "Answer leave and pay questions. Quote the policy clause you relied on."
 *   },
 *   ifMatch: `"draft-UyTfLfEiNQC6RTIF"`
 * };
 * const command = new UpdateDraftVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"draft-ZmeDr4VIILFpik5n"`,
 *   version: {
 *     agentId: "GHT7YRWXPL",
 *     basedOn: "november-release",
 *     changedMembers: [
 *       "guidance.identity",
 *       "guidance.instructions"
 *     ],
 *     configuration: {
 *       guidance: {
 *         instructions: "Answer leave and pay questions. Quote the policy clause you relied on."
 *       },
 *       models: {
 *         answer: {
 *           model: "claude-sonnet-5-5"
 *         }
 *       }
 *     },
 *     createdAt: "2026-11-02T03:04:05.000Z",
 *     etag: `"draft-ZmeDr4VIILFpik5n"`,
 *     name: "draft"
 *   }
 * }
 * *\/
 * ```
 *
 * @example The draft changed since it was read
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   guidance: {
 *     instructions: "Answer leave questions."
 *   },
 *   ifMatch: `"draft-D0xHBHKiojWLi1EK"`
 * };
 * const command = new UpdateDraftVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example Tell the people a run is for, and the privacy team for a trigger's runs, how it ended
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   ifMatch: `"draft-ZmeDr4VIILFpik5n"`,
 *   unattended: {
 *     emails: {
 *       succeeded: {
 *         actionLabel: "Open the assessment",
 *         blocks: [
 *           {
 *             kind: "paragraph",
 *             text: "Kia ora {{recipient_name}}, {{agent_name}} has finished {{run_title}}."
 *           }
 *         ],
 *         subject: "{{run_title}} is ready"
 *       }
 *     },
 *     notice: "You can close this page; we'll email you when your assessment is ready.",
 *     progress: "policy_sections",
 *     recipients: {
 *       addresses: [
 *         "privacy-team@agency-a.govt.nz"
 *       ]
 *     }
 *   }
 * };
 * const command = new UpdateDraftVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"draft-Qm4vX2a9LtR7cW1e"`,
 *   version: {
 *     agentId: "GHT7YRWXPL",
 *     basedOn: "november-release",
 *     changedMembers: [
 *       "unattended"
 *     ],
 *     configuration: {
 *       models: {
 *         answer: {
 *           model: "claude-sonnet-5-5"
 *         }
 *       },
 *       unattended: {
 *         emails: {
 *           succeeded: {
 *             actionLabel: "Open the assessment",
 *             blocks: [
 *               {
 *                 kind: "paragraph",
 *                 text: "Kia ora {{recipient_name}}, {{agent_name}} has finished {{run_title}}."
 *               }
 *             ],
 *             subject: "{{run_title}} is ready"
 *           }
 *         },
 *         notice: "You can close this page; we'll email you when your assessment is ready.",
 *         progress: "policy_sections",
 *         recipients: {
 *           addresses: [
 *             "privacy-team@agency-a.govt.nz"
 *           ]
 *         }
 *       }
 *     },
 *     createdAt: "2026-11-02T03:04:05.000Z",
 *     etag: `"draft-Qm4vX2a9LtR7cW1e"`,
 *     name: "draft"
 *   }
 * }
 * *\/
 * ```
 *
 * @example An email that names a value the platform does not fill
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   ifMatch: `"draft-ZmeDr4VIILFpik5n"`,
 *   unattended: {
 *     emails: {
 *       failed: {
 *         blocks: [
 *           {
 *             kind: "paragraph",
 *             text: "Quote {{run_id}}."
 *           }
 *         ],
 *         subject: "{{agent_answer}} went wrong"
 *       }
 *     }
 *   }
 * };
 * const command = new UpdateDraftVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example Saying when fixed addresses are emailed, with no addresses
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   ifMatch: `"draft-ZmeDr4VIILFpik5n"`,
 *   unattended: {
 *     recipients: {
 *       addressesWhen: "always"
 *     }
 *   }
 * };
 * const command = new UpdateDraftVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example A configuration over the size limit
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   guidance: {
 *     instructions: "…"
 *   },
 *   ifMatch: `"draft-ZmeDr4VIILFpik5n"`
 * };
 * const command = new UpdateDraftVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @example The draft kept changing while it was updated
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   guidance: {
 *     instructions: "Answer leave questions."
 *   }
 * };
 * const command = new UpdateDraftVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class UpdateDraftVersionCommand extends command<UpdateDraftVersionCommandInput, UpdateDraftVersionCommandOutput>(
  _ep0,
  _mw0,
  "UpdateDraftVersion",
  UpdateDraftVersion$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: UpdateDraftVersionInput;
      output: UpdateDraftVersionOutput;
    };
    sdk: {
      input: UpdateDraftVersionCommandInput;
      output: UpdateDraftVersionCommandOutput;
    };
  };
}
