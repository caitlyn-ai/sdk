// smithy-typescript generated code
import type { MetadataBearer as __MetadataBearer } from "@smithy/types";

import { _ep0, _mw0, command } from "../commandBuilder";
import type { ReplaceDraftVersionInput, ReplaceDraftVersionOutput } from "../models/models_0";
import { ReplaceDraftVersion$ } from "../schemas/schemas_0";

/**
 * @public
 */
export type { __MetadataBearer };
/**
 * @public
 *
 * The input for {@link ReplaceDraftVersionCommand}.
 */
export interface ReplaceDraftVersionCommandInput extends ReplaceDraftVersionInput {}
/**
 * @public
 *
 * The output of {@link ReplaceDraftVersionCommand}.
 */
export interface ReplaceDraftVersionCommandOutput extends ReplaceDraftVersionOutput, __MetadataBearer {}

/**
 * Replaces the draft with a whole configuration; `If-Match` is optional.
 *
 * The draft becomes exactly the configuration sent, with defaults for every absent member: this is
 * how configuration kept as code is applied. Every reference is checked as UpdateDraftVersion checks
 * it, and a configuration over 256 KiB is refused with 400 `CONFIGURATION_TOO_LARGE`. Returns the
 * draft and its new ETag.
 * @example
 * Use a bare-bones client and the command you need to make an API call.
 * ```javascript
 * import { CaitlynClient, ReplaceDraftVersionCommand } from "@caitlyn-ai/sdk"; // ES Modules import
 * // const { CaitlynClient, ReplaceDraftVersionCommand } = require("@caitlyn-ai/sdk"); // CommonJS import
 * // import type { CaitlynClientConfig } from "@caitlyn-ai/sdk";
 * const config = {}; // type is CaitlynClientConfig
 * const client = new CaitlynClient(config);
 * const input = { // ReplaceDraftVersionInput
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
 * };
 * const command = new ReplaceDraftVersionCommand(input);
 * const response = await client.send(command);
 * // { // ReplaceDraftVersionOutput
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
 * @param ReplaceDraftVersionCommandInput - {@link ReplaceDraftVersionCommandInput}
 * @returns {@link ReplaceDraftVersionCommandOutput}
 * @see {@link ReplaceDraftVersionCommandInput} for command's `input` shape.
 * @see {@link ReplaceDraftVersionCommandOutput} for command's `response` shape.
 * @see {@link CaitlynClientResolvedConfig | config} for CaitlynClient's `config` shape.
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
 * filter or sort field the operation does not define; its cursor is not valid for this list; it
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
 * @example Apply a configuration kept in a repository
 * ```javascript
 * //
 * const input = {
 *   agentId: "GHT7YRWXPL",
 *   guidance: {
 *     instructions: "Answer leave and pay questions. Quote the policy clause you relied on."
 *   },
 *   ifMatch: `"draft-ZmeDr4VIILFpik5n"`,
 *   knowledgeBases: [
 *     {
 *       knowledgeBaseId: "KB4T7YQ2WL"
 *     }
 *   ],
 *   models: {
 *     answer: {
 *       model: "claude-sonnet-5-5"
 *     }
 *   },
 *   workflow: {
 *     phases: [
 *       {
 *         id: "answer",
 *         kind: "conversational"
 *       }
 *     ]
 *   }
 * };
 * const command = new ReplaceDraftVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * {
 *   etag: `"draft-7EOdoCHrjkjnmFvT"`,
 *   version: {
 *     agentId: "GHT7YRWXPL",
 *     basedOn: "november-release",
 *     changedMembers: [
 *       "knowledgeBases[KB4T7YQ2WL].resultsPerSearch"
 *     ],
 *     configuration: {
 *       guidance: {
 *         instructions: "Answer leave and pay questions. Quote the policy clause you relied on."
 *       },
 *       knowledgeBases: [
 *         {
 *           knowledgeBaseId: "KB4T7YQ2WL"
 *         }
 *       ],
 *       models: {
 *         answer: {
 *           model: "claude-sonnet-5-5"
 *         }
 *       },
 *       workflow: {
 *         entryPhase: "answer",
 *         phases: [
 *           {
 *             id: "answer",
 *             kind: "conversational"
 *           }
 *         ]
 *       }
 *     },
 *     createdAt: "2026-11-02T03:04:05.000Z",
 *     etag: `"draft-7EOdoCHrjkjnmFvT"`,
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
 *   ifMatch: `"draft-UyTfLfEiNQC6RTIF"`
 * };
 * const command = new ReplaceDraftVersionCommand(input);
 * const response = await client.send(command);
 * /* response is
 * { /* metadata only *\/ }
 * *\/
 * ```
 *
 * @public
 */
export class ReplaceDraftVersionCommand extends command<ReplaceDraftVersionCommandInput, ReplaceDraftVersionCommandOutput>(
  _ep0,
  _mw0,
  "ReplaceDraftVersion",
  ReplaceDraftVersion$
) {
  /** @internal type navigation helper, not in runtime. */
  protected declare static __types: {
    api: {
      input: ReplaceDraftVersionInput;
      output: ReplaceDraftVersionOutput;
    };
    sdk: {
      input: ReplaceDraftVersionCommandInput;
      output: ReplaceDraftVersionCommandOutput;
    };
  };
}
