// smithy-typescript generated code
import { getCaitlynSdkPlugin } from "@caitlyn-ai/sdk-core";
import {
  DefaultIdentityProviderConfig,
  getHttpAuthSchemeEndpointRuleSetPlugin,
  getHttpSigningPlugin,
} from "@smithy/core";
import {
  type DefaultsMode as __DefaultsMode,
  type SmithyConfiguration as __SmithyConfiguration,
  type SmithyResolvedConfiguration as __SmithyResolvedConfiguration,
  Client as __Client,
} from "@smithy/core/client";
import {
  type EndpointInputConfig,
  type EndpointRequiredInputConfig,
  type EndpointRequiredResolvedConfig,
  type EndpointResolvedConfig,
  resolveEndpointConfig,
  resolveEndpointRequiredConfig,
} from "@smithy/core/endpoints";
import { type HttpHandlerUserInput as __HttpHandlerUserInput, getContentLengthPlugin } from "@smithy/core/protocols";
import {
  type RetryInputConfig,
  type RetryResolvedConfig,
  getRetryPlugin,
  resolveRetryConfig,
} from "@smithy/core/retry";
import { getSchemaSerdePlugin } from "@smithy/core/schema";
import type {
  BodyLengthCalculator as __BodyLengthCalculator,
  CheckOptionalClientConfig as __CheckOptionalClientConfig,
  ChecksumConstructor as __ChecksumConstructor,
  Decoder as __Decoder,
  Encoder as __Encoder,
  HashConstructor as __HashConstructor,
  HttpHandlerOptions as __HttpHandlerOptions,
  Logger as __Logger,
  Provider as __Provider,
  SdkStreamMixinInjector as __SdkStreamMixinInjector,
  StreamCollector as __StreamCollector,
  UrlParser as __UrlParser,
} from "@smithy/types";

import {
  type HttpAuthSchemeInputConfig,
  type HttpAuthSchemeResolvedConfig,
  defaultCaitlynHttpAuthSchemeParametersProvider,
  resolveHttpAuthSchemeConfig,
} from "./auth/httpAuthSchemeProvider";
import type {
  ArchiveAgentVersionCommandInput,
  ArchiveAgentVersionCommandOutput,
} from "./commands/ArchiveAgentVersionCommand";
import type {
  BatchCreateIngestionBatchItemsCommandInput,
  BatchCreateIngestionBatchItemsCommandOutput,
} from "./commands/BatchCreateIngestionBatchItemsCommand";
import type {
  BatchDeleteDocumentsCommandInput,
  BatchDeleteDocumentsCommandOutput,
} from "./commands/BatchDeleteDocumentsCommand";
import type {
  CancelDocumentProcessingCommandInput,
  CancelDocumentProcessingCommandOutput,
} from "./commands/CancelDocumentProcessingCommand";
import type {
  CancelIngestionBatchCommandInput,
  CancelIngestionBatchCommandOutput,
} from "./commands/CancelIngestionBatchCommand";
import type {
  CancelIngestionBatchItemCommandInput,
  CancelIngestionBatchItemCommandOutput,
} from "./commands/CancelIngestionBatchItemCommand";
import type { CancelOperationCommandInput, CancelOperationCommandOutput } from "./commands/CancelOperationCommand";
import type {
  CancelUnattendedRunCommandInput,
  CancelUnattendedRunCommandOutput,
} from "./commands/CancelUnattendedRunCommand";
import type {
  CompareAgentVersionsCommandInput,
  CompareAgentVersionsCommandOutput,
} from "./commands/CompareAgentVersionsCommand";
import type {
  CompleteIngestionBatchUploadsCommandInput,
  CompleteIngestionBatchUploadsCommandOutput,
} from "./commands/CompleteIngestionBatchUploadsCommand";
import type { CreateAgentCommandInput, CreateAgentCommandOutput } from "./commands/CreateAgentCommand";
import type {
  CreateConversationCommandInput,
  CreateConversationCommandOutput,
} from "./commands/CreateConversationCommand";
import type { CreateDocumentCommandInput, CreateDocumentCommandOutput } from "./commands/CreateDocumentCommand";
import type {
  CreateDocumentVersionCommandInput,
  CreateDocumentVersionCommandOutput,
} from "./commands/CreateDocumentVersionCommand";
import type { CreateFieldCommandInput, CreateFieldCommandOutput } from "./commands/CreateFieldCommand";
import type { CreateFolderCommandInput, CreateFolderCommandOutput } from "./commands/CreateFolderCommand";
import type {
  CreateIngestionBatchCommandInput,
  CreateIngestionBatchCommandOutput,
} from "./commands/CreateIngestionBatchCommand";
import type {
  CreateIngestionBatchUploadPolicyCommandInput,
  CreateIngestionBatchUploadPolicyCommandOutput,
} from "./commands/CreateIngestionBatchUploadPolicyCommand";
import type {
  CreateKnowledgeBaseCommandInput,
  CreateKnowledgeBaseCommandOutput,
} from "./commands/CreateKnowledgeBaseCommand";
import type {
  CreateUnattendedRunCommandInput,
  CreateUnattendedRunCommandOutput,
} from "./commands/CreateUnattendedRunCommand";
import type {
  CreateUnattendedRunTriggerCommandInput,
  CreateUnattendedRunTriggerCommandOutput,
} from "./commands/CreateUnattendedRunTriggerCommand";
import type { CreateUploadCommandInput, CreateUploadCommandOutput } from "./commands/CreateUploadCommand";
import type { DeleteAgentCommandInput, DeleteAgentCommandOutput } from "./commands/DeleteAgentCommand";
import type {
  DeleteAgentVersionCommandInput,
  DeleteAgentVersionCommandOutput,
} from "./commands/DeleteAgentVersionCommand";
import type { DeleteDocumentCommandInput, DeleteDocumentCommandOutput } from "./commands/DeleteDocumentCommand";
import type {
  DeleteDocumentVersionCommandInput,
  DeleteDocumentVersionCommandOutput,
} from "./commands/DeleteDocumentVersionCommand";
import type { DeleteFieldCommandInput, DeleteFieldCommandOutput } from "./commands/DeleteFieldCommand";
import type { DeleteFolderCommandInput, DeleteFolderCommandOutput } from "./commands/DeleteFolderCommand";
import type {
  DeleteKnowledgeBaseCommandInput,
  DeleteKnowledgeBaseCommandOutput,
} from "./commands/DeleteKnowledgeBaseCommand";
import type {
  DeleteUnattendedRunCommandInput,
  DeleteUnattendedRunCommandOutput,
} from "./commands/DeleteUnattendedRunCommand";
import type {
  DeleteUnattendedRunTriggerCommandInput,
  DeleteUnattendedRunTriggerCommandOutput,
} from "./commands/DeleteUnattendedRunTriggerCommand";
import type {
  EnableLayoutAwareSearchCommandInput,
  EnableLayoutAwareSearchCommandOutput,
} from "./commands/EnableLayoutAwareSearchCommand";
import type {
  EstimateDocumentVersionCommandInput,
  EstimateDocumentVersionCommandOutput,
} from "./commands/EstimateDocumentVersionCommand";
import type {
  EstimateFillInFieldsCommandInput,
  EstimateFillInFieldsCommandOutput,
} from "./commands/EstimateFillInFieldsCommand";
import type {
  EstimateIngestionCommandInput,
  EstimateIngestionCommandOutput,
} from "./commands/EstimateIngestionCommand";
import type {
  EstimateLayoutAwareSearchCommandInput,
  EstimateLayoutAwareSearchCommandOutput,
} from "./commands/EstimateLayoutAwareSearchCommand";
import type {
  EstimateReprocessDocumentsCommandInput,
  EstimateReprocessDocumentsCommandOutput,
} from "./commands/EstimateReprocessDocumentsCommand";
import type { FillInFieldsCommandInput, FillInFieldsCommandOutput } from "./commands/FillInFieldsCommand";
import type { GetAccessCommandInput, GetAccessCommandOutput } from "./commands/GetAccessCommand";
import type { GetAgentCommandInput, GetAgentCommandOutput } from "./commands/GetAgentCommand";
import type { GetAgentVersionCommandInput, GetAgentVersionCommandOutput } from "./commands/GetAgentVersionCommand";
import type { GetCallerCommandInput, GetCallerCommandOutput } from "./commands/GetCallerCommand";
import type { GetConversationCommandInput, GetConversationCommandOutput } from "./commands/GetConversationCommand";
import type { GetDocumentCommandInput, GetDocumentCommandOutput } from "./commands/GetDocumentCommand";
import type {
  GetDocumentContentCommandInput,
  GetDocumentContentCommandOutput,
} from "./commands/GetDocumentContentCommand";
import type {
  GetDocumentDownloadCommandInput,
  GetDocumentDownloadCommandOutput,
} from "./commands/GetDocumentDownloadCommand";
import type {
  GetDocumentVersionCommandInput,
  GetDocumentVersionCommandOutput,
} from "./commands/GetDocumentVersionCommand";
import type { GetFieldCommandInput, GetFieldCommandOutput } from "./commands/GetFieldCommand";
import type { GetHistoryEntryCommandInput, GetHistoryEntryCommandOutput } from "./commands/GetHistoryEntryCommand";
import type {
  GetIngestionBatchCommandInput,
  GetIngestionBatchCommandOutput,
} from "./commands/GetIngestionBatchCommand";
import type {
  GetIngestionBatchItemCommandInput,
  GetIngestionBatchItemCommandOutput,
} from "./commands/GetIngestionBatchItemCommand";
import type { GetKnowledgeBaseCommandInput, GetKnowledgeBaseCommandOutput } from "./commands/GetKnowledgeBaseCommand";
import type {
  GetKnowledgeBaseFilterRulesCommandInput,
  GetKnowledgeBaseFilterRulesCommandOutput,
} from "./commands/GetKnowledgeBaseFilterRulesCommand";
import type {
  GetNextVersionNameCommandInput,
  GetNextVersionNameCommandOutput,
} from "./commands/GetNextVersionNameCommand";
import type { GetOperationCommandInput, GetOperationCommandOutput } from "./commands/GetOperationCommand";
import type { GetOrganisationCommandInput, GetOrganisationCommandOutput } from "./commands/GetOrganisationCommand";
import type {
  GetOrganisationCostSettingsCommandInput,
  GetOrganisationCostSettingsCommandOutput,
} from "./commands/GetOrganisationCostSettingsCommand";
import type { GetToolCallCommandInput, GetToolCallCommandOutput } from "./commands/GetToolCallCommand";
import type {
  GetUnattendedRunArtefactDownloadCommandInput,
  GetUnattendedRunArtefactDownloadCommandOutput,
} from "./commands/GetUnattendedRunArtefactDownloadCommand";
import type {
  GetUnattendedRunAttachmentDownloadCommandInput,
  GetUnattendedRunAttachmentDownloadCommandOutput,
} from "./commands/GetUnattendedRunAttachmentDownloadCommand";
import type { GetUnattendedRunCommandInput, GetUnattendedRunCommandOutput } from "./commands/GetUnattendedRunCommand";
import type {
  GetUnattendedRunTriggerCommandInput,
  GetUnattendedRunTriggerCommandOutput,
} from "./commands/GetUnattendedRunTriggerCommand";
import type { GetUploadCommandInput, GetUploadCommandOutput } from "./commands/GetUploadCommand";
import type { GetWorkspaceCommandInput, GetWorkspaceCommandOutput } from "./commands/GetWorkspaceCommand";
import type { ListAgentsCommandInput, ListAgentsCommandOutput } from "./commands/ListAgentsCommand";
import type {
  ListAgentVersionsCommandInput,
  ListAgentVersionsCommandOutput,
} from "./commands/ListAgentVersionsCommand";
import type {
  ListConversationsCommandInput,
  ListConversationsCommandOutput,
} from "./commands/ListConversationsCommand";
import type { ListDocumentsCommandInput, ListDocumentsCommandOutput } from "./commands/ListDocumentsCommand";
import type {
  ListDocumentVersionsCommandInput,
  ListDocumentVersionsCommandOutput,
} from "./commands/ListDocumentVersionsCommand";
import type { ListFieldsCommandInput, ListFieldsCommandOutput } from "./commands/ListFieldsCommand";
import type { ListFoldersCommandInput, ListFoldersCommandOutput } from "./commands/ListFoldersCommand";
import type { ListGuardrailsCommandInput, ListGuardrailsCommandOutput } from "./commands/ListGuardrailsCommand";
import type {
  ListHistoryEntriesCommandInput,
  ListHistoryEntriesCommandOutput,
} from "./commands/ListHistoryEntriesCommand";
import type {
  ListIngestionBatchesCommandInput,
  ListIngestionBatchesCommandOutput,
} from "./commands/ListIngestionBatchesCommand";
import type {
  ListIngestionBatchItemsCommandInput,
  ListIngestionBatchItemsCommandOutput,
} from "./commands/ListIngestionBatchItemsCommand";
import type {
  ListKnowledgeBasesCommandInput,
  ListKnowledgeBasesCommandOutput,
} from "./commands/ListKnowledgeBasesCommand";
import type { ListMemoryStoresCommandInput, ListMemoryStoresCommandOutput } from "./commands/ListMemoryStoresCommand";
import type { ListMessagesCommandInput, ListMessagesCommandOutput } from "./commands/ListMessagesCommand";
import type { ListModelsCommandInput, ListModelsCommandOutput } from "./commands/ListModelsCommand";
import type { ListOperationsCommandInput, ListOperationsCommandOutput } from "./commands/ListOperationsCommand";
import type { ListToolsCommandInput, ListToolsCommandOutput } from "./commands/ListToolsCommand";
import type {
  ListUnattendedRunArtefactsCommandInput,
  ListUnattendedRunArtefactsCommandOutput,
} from "./commands/ListUnattendedRunArtefactsCommand";
import type {
  ListUnattendedRunAttachmentsCommandInput,
  ListUnattendedRunAttachmentsCommandOutput,
} from "./commands/ListUnattendedRunAttachmentsCommand";
import type {
  ListUnattendedRunMessagesCommandInput,
  ListUnattendedRunMessagesCommandOutput,
} from "./commands/ListUnattendedRunMessagesCommand";
import type {
  ListUnattendedRunPolicyReviewsCommandInput,
  ListUnattendedRunPolicyReviewsCommandOutput,
} from "./commands/ListUnattendedRunPolicyReviewsCommand";
import type {
  ListUnattendedRunsCommandInput,
  ListUnattendedRunsCommandOutput,
} from "./commands/ListUnattendedRunsCommand";
import type {
  ListUnattendedRunTriggersCommandInput,
  ListUnattendedRunTriggersCommandOutput,
} from "./commands/ListUnattendedRunTriggersCommand";
import type { ListVoicesCommandInput, ListVoicesCommandOutput } from "./commands/ListVoicesCommand";
import type {
  PublishAgentVersionCommandInput,
  PublishAgentVersionCommandOutput,
} from "./commands/PublishAgentVersionCommand";
import type { PutAccessCommandInput, PutAccessCommandOutput } from "./commands/PutAccessCommand";
import type {
  ReplaceDraftVersionCommandInput,
  ReplaceDraftVersionCommandOutput,
} from "./commands/ReplaceDraftVersionCommand";
import type {
  ReplayUnattendedRunCommandInput,
  ReplayUnattendedRunCommandOutput,
} from "./commands/ReplayUnattendedRunCommand";
import type {
  ReprocessDocumentsCommandInput,
  ReprocessDocumentsCommandOutput,
} from "./commands/ReprocessDocumentsCommand";
import type {
  ResetDraftVersionCommandInput,
  ResetDraftVersionCommandOutput,
} from "./commands/ResetDraftVersionCommand";
import type {
  RestoreAgentVersionCommandInput,
  RestoreAgentVersionCommandOutput,
} from "./commands/RestoreAgentVersionCommand";
import type { RetryDocumentCommandInput, RetryDocumentCommandOutput } from "./commands/RetryDocumentCommand";
import type {
  RotateUnattendedRunTriggerCommandInput,
  RotateUnattendedRunTriggerCommandOutput,
} from "./commands/RotateUnattendedRunTriggerCommand";
import type { SaveDraftVersionCommandInput, SaveDraftVersionCommandOutput } from "./commands/SaveDraftVersionCommand";
import type {
  SearchKnowledgeBaseCommandInput,
  SearchKnowledgeBaseCommandOutput,
} from "./commands/SearchKnowledgeBaseCommand";
import type { SendMessageCommandInput, SendMessageCommandOutput } from "./commands/SendMessageCommand";
import type {
  SendUnattendedRunTriggerDeliveryCommandInput,
  SendUnattendedRunTriggerDeliveryCommandOutput,
} from "./commands/SendUnattendedRunTriggerDeliveryCommand";
import type {
  StartIngestionBatchCommandInput,
  StartIngestionBatchCommandOutput,
} from "./commands/StartIngestionBatchCommand";
import type { UpdateAgentCommandInput, UpdateAgentCommandOutput } from "./commands/UpdateAgentCommand";
import type {
  UpdateAgentVersionCommandInput,
  UpdateAgentVersionCommandOutput,
} from "./commands/UpdateAgentVersionCommand";
import type { UpdateDocumentCommandInput, UpdateDocumentCommandOutput } from "./commands/UpdateDocumentCommand";
import type {
  UpdateDraftVersionCommandInput,
  UpdateDraftVersionCommandOutput,
} from "./commands/UpdateDraftVersionCommand";
import type { UpdateFieldCommandInput, UpdateFieldCommandOutput } from "./commands/UpdateFieldCommand";
import type { UpdateFolderCommandInput, UpdateFolderCommandOutput } from "./commands/UpdateFolderCommand";
import type {
  UpdateIngestionBatchCommandInput,
  UpdateIngestionBatchCommandOutput,
} from "./commands/UpdateIngestionBatchCommand";
import type {
  UpdateIngestionBatchItemCommandInput,
  UpdateIngestionBatchItemCommandOutput,
} from "./commands/UpdateIngestionBatchItemCommand";
import type {
  UpdateKnowledgeBaseCommandInput,
  UpdateKnowledgeBaseCommandOutput,
} from "./commands/UpdateKnowledgeBaseCommand";
import type {
  UpdateOrganisationCostSettingsCommandInput,
  UpdateOrganisationCostSettingsCommandOutput,
} from "./commands/UpdateOrganisationCostSettingsCommand";
import type {
  UpdateUnattendedRunCommandInput,
  UpdateUnattendedRunCommandOutput,
} from "./commands/UpdateUnattendedRunCommand";
import type {
  UpdateUnattendedRunTriggerCommandInput,
  UpdateUnattendedRunTriggerCommandOutput,
} from "./commands/UpdateUnattendedRunTriggerCommand";
import type { UpdateWorkspaceCommandInput, UpdateWorkspaceCommandOutput } from "./commands/UpdateWorkspaceCommand";
import type {
  WatchConversationCommandInput,
  WatchConversationCommandOutput,
} from "./commands/WatchConversationCommand";
import type {
  WatchKnowledgeBaseCommandInput,
  WatchKnowledgeBaseCommandOutput,
} from "./commands/WatchKnowledgeBaseCommand";
import type { WatchOperationCommandInput, WatchOperationCommandOutput } from "./commands/WatchOperationCommand";
import type {
  WatchUnattendedRunCommandInput,
  WatchUnattendedRunCommandOutput,
} from "./commands/WatchUnattendedRunCommand";
import type {
  WatchWorkspaceEventsCommandInput,
  WatchWorkspaceEventsCommandOutput,
} from "./commands/WatchWorkspaceEventsCommand";
import {
  type ClientInputEndpointParameters,
  type ClientResolvedEndpointParameters,
  type EndpointParameters,
  resolveClientEndpointParameters,
} from "./endpoint/EndpointParameters";
import { getRuntimeConfig as __getRuntimeConfig } from "./runtimeConfig";
import { type RuntimeExtension, type RuntimeExtensionsConfig, resolveRuntimeExtensions } from "./runtimeExtensions";

export { __Client };

/**
 * @public
 */
export type ServiceInputTypes =
  | ArchiveAgentVersionCommandInput
  | BatchCreateIngestionBatchItemsCommandInput
  | BatchDeleteDocumentsCommandInput
  | CancelDocumentProcessingCommandInput
  | CancelIngestionBatchCommandInput
  | CancelIngestionBatchItemCommandInput
  | CancelOperationCommandInput
  | CancelUnattendedRunCommandInput
  | CompareAgentVersionsCommandInput
  | CompleteIngestionBatchUploadsCommandInput
  | CreateAgentCommandInput
  | CreateConversationCommandInput
  | CreateDocumentCommandInput
  | CreateDocumentVersionCommandInput
  | CreateFieldCommandInput
  | CreateFolderCommandInput
  | CreateIngestionBatchCommandInput
  | CreateIngestionBatchUploadPolicyCommandInput
  | CreateKnowledgeBaseCommandInput
  | CreateUnattendedRunCommandInput
  | CreateUnattendedRunTriggerCommandInput
  | CreateUploadCommandInput
  | DeleteAgentCommandInput
  | DeleteAgentVersionCommandInput
  | DeleteDocumentCommandInput
  | DeleteDocumentVersionCommandInput
  | DeleteFieldCommandInput
  | DeleteFolderCommandInput
  | DeleteKnowledgeBaseCommandInput
  | DeleteUnattendedRunCommandInput
  | DeleteUnattendedRunTriggerCommandInput
  | EnableLayoutAwareSearchCommandInput
  | EstimateDocumentVersionCommandInput
  | EstimateFillInFieldsCommandInput
  | EstimateIngestionCommandInput
  | EstimateLayoutAwareSearchCommandInput
  | EstimateReprocessDocumentsCommandInput
  | FillInFieldsCommandInput
  | GetAccessCommandInput
  | GetAgentCommandInput
  | GetAgentVersionCommandInput
  | GetCallerCommandInput
  | GetConversationCommandInput
  | GetDocumentCommandInput
  | GetDocumentContentCommandInput
  | GetDocumentDownloadCommandInput
  | GetDocumentVersionCommandInput
  | GetFieldCommandInput
  | GetHistoryEntryCommandInput
  | GetIngestionBatchCommandInput
  | GetIngestionBatchItemCommandInput
  | GetKnowledgeBaseCommandInput
  | GetKnowledgeBaseFilterRulesCommandInput
  | GetNextVersionNameCommandInput
  | GetOperationCommandInput
  | GetOrganisationCommandInput
  | GetOrganisationCostSettingsCommandInput
  | GetToolCallCommandInput
  | GetUnattendedRunArtefactDownloadCommandInput
  | GetUnattendedRunAttachmentDownloadCommandInput
  | GetUnattendedRunCommandInput
  | GetUnattendedRunTriggerCommandInput
  | GetUploadCommandInput
  | GetWorkspaceCommandInput
  | ListAgentVersionsCommandInput
  | ListAgentsCommandInput
  | ListConversationsCommandInput
  | ListDocumentVersionsCommandInput
  | ListDocumentsCommandInput
  | ListFieldsCommandInput
  | ListFoldersCommandInput
  | ListGuardrailsCommandInput
  | ListHistoryEntriesCommandInput
  | ListIngestionBatchItemsCommandInput
  | ListIngestionBatchesCommandInput
  | ListKnowledgeBasesCommandInput
  | ListMemoryStoresCommandInput
  | ListMessagesCommandInput
  | ListModelsCommandInput
  | ListOperationsCommandInput
  | ListToolsCommandInput
  | ListUnattendedRunArtefactsCommandInput
  | ListUnattendedRunAttachmentsCommandInput
  | ListUnattendedRunMessagesCommandInput
  | ListUnattendedRunPolicyReviewsCommandInput
  | ListUnattendedRunTriggersCommandInput
  | ListUnattendedRunsCommandInput
  | ListVoicesCommandInput
  | PublishAgentVersionCommandInput
  | PutAccessCommandInput
  | ReplaceDraftVersionCommandInput
  | ReplayUnattendedRunCommandInput
  | ReprocessDocumentsCommandInput
  | ResetDraftVersionCommandInput
  | RestoreAgentVersionCommandInput
  | RetryDocumentCommandInput
  | RotateUnattendedRunTriggerCommandInput
  | SaveDraftVersionCommandInput
  | SearchKnowledgeBaseCommandInput
  | SendMessageCommandInput
  | SendUnattendedRunTriggerDeliveryCommandInput
  | StartIngestionBatchCommandInput
  | UpdateAgentCommandInput
  | UpdateAgentVersionCommandInput
  | UpdateDocumentCommandInput
  | UpdateDraftVersionCommandInput
  | UpdateFieldCommandInput
  | UpdateFolderCommandInput
  | UpdateIngestionBatchCommandInput
  | UpdateIngestionBatchItemCommandInput
  | UpdateKnowledgeBaseCommandInput
  | UpdateOrganisationCostSettingsCommandInput
  | UpdateUnattendedRunCommandInput
  | UpdateUnattendedRunTriggerCommandInput
  | UpdateWorkspaceCommandInput
  | WatchConversationCommandInput
  | WatchKnowledgeBaseCommandInput
  | WatchOperationCommandInput
  | WatchUnattendedRunCommandInput
  | WatchWorkspaceEventsCommandInput;

/**
 * @public
 */
export type ServiceOutputTypes =
  | ArchiveAgentVersionCommandOutput
  | BatchCreateIngestionBatchItemsCommandOutput
  | BatchDeleteDocumentsCommandOutput
  | CancelDocumentProcessingCommandOutput
  | CancelIngestionBatchCommandOutput
  | CancelIngestionBatchItemCommandOutput
  | CancelOperationCommandOutput
  | CancelUnattendedRunCommandOutput
  | CompareAgentVersionsCommandOutput
  | CompleteIngestionBatchUploadsCommandOutput
  | CreateAgentCommandOutput
  | CreateConversationCommandOutput
  | CreateDocumentCommandOutput
  | CreateDocumentVersionCommandOutput
  | CreateFieldCommandOutput
  | CreateFolderCommandOutput
  | CreateIngestionBatchCommandOutput
  | CreateIngestionBatchUploadPolicyCommandOutput
  | CreateKnowledgeBaseCommandOutput
  | CreateUnattendedRunCommandOutput
  | CreateUnattendedRunTriggerCommandOutput
  | CreateUploadCommandOutput
  | DeleteAgentCommandOutput
  | DeleteAgentVersionCommandOutput
  | DeleteDocumentCommandOutput
  | DeleteDocumentVersionCommandOutput
  | DeleteFieldCommandOutput
  | DeleteFolderCommandOutput
  | DeleteKnowledgeBaseCommandOutput
  | DeleteUnattendedRunCommandOutput
  | DeleteUnattendedRunTriggerCommandOutput
  | EnableLayoutAwareSearchCommandOutput
  | EstimateDocumentVersionCommandOutput
  | EstimateFillInFieldsCommandOutput
  | EstimateIngestionCommandOutput
  | EstimateLayoutAwareSearchCommandOutput
  | EstimateReprocessDocumentsCommandOutput
  | FillInFieldsCommandOutput
  | GetAccessCommandOutput
  | GetAgentCommandOutput
  | GetAgentVersionCommandOutput
  | GetCallerCommandOutput
  | GetConversationCommandOutput
  | GetDocumentCommandOutput
  | GetDocumentContentCommandOutput
  | GetDocumentDownloadCommandOutput
  | GetDocumentVersionCommandOutput
  | GetFieldCommandOutput
  | GetHistoryEntryCommandOutput
  | GetIngestionBatchCommandOutput
  | GetIngestionBatchItemCommandOutput
  | GetKnowledgeBaseCommandOutput
  | GetKnowledgeBaseFilterRulesCommandOutput
  | GetNextVersionNameCommandOutput
  | GetOperationCommandOutput
  | GetOrganisationCommandOutput
  | GetOrganisationCostSettingsCommandOutput
  | GetToolCallCommandOutput
  | GetUnattendedRunArtefactDownloadCommandOutput
  | GetUnattendedRunAttachmentDownloadCommandOutput
  | GetUnattendedRunCommandOutput
  | GetUnattendedRunTriggerCommandOutput
  | GetUploadCommandOutput
  | GetWorkspaceCommandOutput
  | ListAgentVersionsCommandOutput
  | ListAgentsCommandOutput
  | ListConversationsCommandOutput
  | ListDocumentVersionsCommandOutput
  | ListDocumentsCommandOutput
  | ListFieldsCommandOutput
  | ListFoldersCommandOutput
  | ListGuardrailsCommandOutput
  | ListHistoryEntriesCommandOutput
  | ListIngestionBatchItemsCommandOutput
  | ListIngestionBatchesCommandOutput
  | ListKnowledgeBasesCommandOutput
  | ListMemoryStoresCommandOutput
  | ListMessagesCommandOutput
  | ListModelsCommandOutput
  | ListOperationsCommandOutput
  | ListToolsCommandOutput
  | ListUnattendedRunArtefactsCommandOutput
  | ListUnattendedRunAttachmentsCommandOutput
  | ListUnattendedRunMessagesCommandOutput
  | ListUnattendedRunPolicyReviewsCommandOutput
  | ListUnattendedRunTriggersCommandOutput
  | ListUnattendedRunsCommandOutput
  | ListVoicesCommandOutput
  | PublishAgentVersionCommandOutput
  | PutAccessCommandOutput
  | ReplaceDraftVersionCommandOutput
  | ReplayUnattendedRunCommandOutput
  | ReprocessDocumentsCommandOutput
  | ResetDraftVersionCommandOutput
  | RestoreAgentVersionCommandOutput
  | RetryDocumentCommandOutput
  | RotateUnattendedRunTriggerCommandOutput
  | SaveDraftVersionCommandOutput
  | SearchKnowledgeBaseCommandOutput
  | SendMessageCommandOutput
  | SendUnattendedRunTriggerDeliveryCommandOutput
  | StartIngestionBatchCommandOutput
  | UpdateAgentCommandOutput
  | UpdateAgentVersionCommandOutput
  | UpdateDocumentCommandOutput
  | UpdateDraftVersionCommandOutput
  | UpdateFieldCommandOutput
  | UpdateFolderCommandOutput
  | UpdateIngestionBatchCommandOutput
  | UpdateIngestionBatchItemCommandOutput
  | UpdateKnowledgeBaseCommandOutput
  | UpdateOrganisationCostSettingsCommandOutput
  | UpdateUnattendedRunCommandOutput
  | UpdateUnattendedRunTriggerCommandOutput
  | UpdateWorkspaceCommandOutput
  | WatchConversationCommandOutput
  | WatchKnowledgeBaseCommandOutput
  | WatchOperationCommandOutput
  | WatchUnattendedRunCommandOutput
  | WatchWorkspaceEventsCommandOutput;

/**
 * @public
 */
export interface ClientDefaults extends Partial<__SmithyConfiguration<__HttpHandlerOptions>> {
  /**
   * The HTTP handler to use or its constructor options. Fetch in browser and Https in Nodejs.
   */
  requestHandler?: __HttpHandlerUserInput;

  /**
   * A constructor for a class implementing the {@link @smithy/types#ChecksumConstructor} interface
   * that computes the SHA-256 HMAC or checksum of a string or binary buffer.
   * @internal
   */
  sha256?: __ChecksumConstructor | __HashConstructor;

  /**
   * The function that will be used to convert strings into HTTP endpoints.
   * @internal
   */
  urlParser?: __UrlParser;

  /**
   * A function that can calculate the length of a request body.
   * @internal
   */
  bodyLengthChecker?: __BodyLengthCalculator;

  /**
   * A function that converts a stream into an array of bytes.
   * @internal
   */
  streamCollector?: __StreamCollector;

  /**
   * The function that will be used to convert a base64-encoded string to a byte array.
   * @internal
   */
  base64Decoder?: __Decoder;

  /**
   * The function that will be used to convert binary data to a base64-encoded string.
   * @internal
   */
  base64Encoder?: __Encoder;

  /**
   * The function that will be used to convert a UTF8-encoded string to a byte array.
   * @internal
   */
  utf8Decoder?: __Decoder;

  /**
   * The function that will be used to convert binary data to a UTF-8 encoded string.
   * @internal
   */
  utf8Encoder?: __Encoder;

  /**
   * The runtime environment.
   * @internal
   */
  runtime?: string;

  /**
   * Disable dynamically changing the endpoint of the client based on the hostPrefix
   * trait of an operation.
   */
  disableHostPrefix?: boolean;

  /**
   * Value for how many times a request will be made at most in case of retry.
   */
  maxAttempts?: number | __Provider<number>;

  /**
   * Specifies which retry algorithm to use.
   * Accepted values are "standard" and "adaptive".
   * @see https://docs.aws.amazon.com/sdkref/latest/guide/feature-retry-behavior.html
   *
   */
  retryMode?: string | __Provider<string>;

  /**
   * Optional logger for logging debug/info/warn/error.
   */
  logger?: __Logger;

  /**
   * Optional extensions
   */
  extensions?: RuntimeExtension[];

  /**
   * The {@link @smithy/smithy-client#DefaultsMode} that will be used to determine how certain default configuration options are resolved in the SDK.
   */
  defaultsMode?: __DefaultsMode | __Provider<__DefaultsMode>;
  /**
   * The internal function that inject utilities to runtime-specific stream to help users consume the data
   * @internal
   */
  sdkStreamMixin?: __SdkStreamMixinInjector;

  /**
   * The SDK package version, sent in the user agent.
   * @internal
   */
  caitlynSdkVersion?: string;

}

/**
 * @public
 */
export type CaitlynClientConfigType = Partial<__SmithyConfiguration<__HttpHandlerOptions>> &
  ClientDefaults &
  RetryInputConfig &
  EndpointInputConfig<EndpointParameters> &
  EndpointRequiredInputConfig &
  HttpAuthSchemeInputConfig &
  ClientInputEndpointParameters;
/**
 * @public
 *
 *  The configuration interface of CaitlynClient class constructor that set the region, credentials and other options.
 */
export interface CaitlynClientConfig extends CaitlynClientConfigType {}

/**
 * @public
 */
export type CaitlynClientResolvedConfigType = __SmithyResolvedConfiguration<__HttpHandlerOptions> &
  Required<ClientDefaults> &
  RuntimeExtensionsConfig &
  RetryResolvedConfig &
  EndpointResolvedConfig<EndpointParameters> &
  EndpointRequiredResolvedConfig &
  HttpAuthSchemeResolvedConfig &
  ClientResolvedEndpointParameters;
/**
 * @public
 *
 *  The resolved configuration interface of CaitlynClient class. This is resolved and normalized from the {@link CaitlynClientConfig | constructor configuration interface}.
 */
export interface CaitlynClientResolvedConfig extends CaitlynClientResolvedConfigType {}

/**
 * The Caitlyn v3 API.
 *
 * Every request is made to a workspace's own hostname, which names the workspace, and carries a
 * short-lived Caitlyn bearer token, however the caller signed in. The `session` sign-in mode (the
 * browser cookie) is handled by the SDKs' runtime and is not modelled per operation.
 * @public
 */
export class CaitlynClient extends __Client<
  __HttpHandlerOptions,
  ServiceInputTypes,
  ServiceOutputTypes,
  CaitlynClientResolvedConfig
> {
  /**
   * The resolved configuration of CaitlynClient class. This is resolved and normalized from the {@link CaitlynClientConfig | constructor configuration interface}.
   */
  readonly config: CaitlynClientResolvedConfig;

  constructor(...[configuration]: __CheckOptionalClientConfig<CaitlynClientConfig>) {
    const _config_0 = __getRuntimeConfig(configuration || {});
    super(_config_0 as any);
    this.initConfig = _config_0;
    const _config_1 = resolveClientEndpointParameters(_config_0);
    const _config_2 = resolveRetryConfig(_config_1);
    const _config_3 = resolveEndpointConfig(_config_2);
    const _config_4 = resolveEndpointRequiredConfig(_config_3);
    const _config_5 = resolveHttpAuthSchemeConfig(_config_4);
    const _config_6 = resolveRuntimeExtensions(_config_5, configuration?.extensions || []);
    this.config = _config_6;
    this.middlewareStack.use(getSchemaSerdePlugin(this.config));
    this.middlewareStack.use(getRetryPlugin(this.config));
    this.middlewareStack.use(getContentLengthPlugin(this.config));
    this.middlewareStack.use(
      getHttpAuthSchemeEndpointRuleSetPlugin(this.config, {
        httpAuthSchemeParametersProvider: defaultCaitlynHttpAuthSchemeParametersProvider,
        identityProviderConfigProvider: async (config: CaitlynClientResolvedConfig) =>
          new DefaultIdentityProviderConfig({
            "smithy.api#httpBearerAuth": config.token,
          }),
      })
    );
    this.middlewareStack.use(getHttpSigningPlugin(this.config));
    this.middlewareStack.use(getCaitlynSdkPlugin(this.config, {
      'filters': ['SearchKnowledgeBase|filters|/v3/knowledge-bases/{knowledgeBaseId}/filter-rules|knowledgeBaseId'], 'ranges': ['BatchCreateIngestionBatchItems|body|/items/*/byteSize|1|', 'CreateAgent|body|/configuration/models/answer/temperature|0|1', 'CreateAgent|body|/configuration/models/answer/topP|0|1', 'CreateAgent|body|/configuration/models/answer/topK|0|250', 'CreateAgent|body|/configuration/models/answer/maxOutputTokens|1|16384', 'CreateAgent|body|/configuration/models/answer/maxAttempts|1|10', 'CreateAgent|body|/configuration/models/answer/maxContinuations|0|5', 'CreateAgent|body|/configuration/models/planning/temperature|0|1', 'CreateAgent|body|/configuration/models/planning/topP|0|1', 'CreateAgent|body|/configuration/models/planning/topK|0|250', 'CreateAgent|body|/configuration/models/planning/maxOutputTokens|1|16384', 'CreateAgent|body|/configuration/models/planning/maxAttempts|1|10', 'CreateAgent|body|/configuration/models/summary/temperature|0|1', 'CreateAgent|body|/configuration/models/summary/topP|0|1', 'CreateAgent|body|/configuration/models/summary/topK|0|250', 'CreateAgent|body|/configuration/models/summary/maxOutputTokens|1|16384', 'CreateAgent|body|/configuration/models/summary/maxAttempts|1|10', 'CreateAgent|body|/configuration/models/classification/temperature|0|1', 'CreateAgent|body|/configuration/models/classification/topP|0|1', 'CreateAgent|body|/configuration/models/classification/topK|0|250', 'CreateAgent|body|/configuration/models/classification/maxOutputTokens|1|16384', 'CreateAgent|body|/configuration/models/classification/maxAttempts|1|10', 'CreateAgent|body|/configuration/models/searchTopics/temperature|0|1', 'CreateAgent|body|/configuration/models/searchTopics/topP|0|1', 'CreateAgent|body|/configuration/models/searchTopics/topK|0|250', 'CreateAgent|body|/configuration/models/searchTopics/maxOutputTokens|1|16384', 'CreateAgent|body|/configuration/models/searchTopics/maxAttempts|1|10', 'CreateAgent|body|/configuration/models/title/maxOutputTokens|1|512', 'CreateAgent|body|/configuration/models/title/maxAttempts|1|10', 'CreateAgent|body|/configuration/knowledgeBases/*/maxQueries|1|20', 'CreateAgent|body|/configuration/knowledgeBases/*/resultsPerSearch|1|50', 'CreateAgent|body|/configuration/knowledgeBases/*/minimumScore|0|1', 'CreateAgent|body|/configuration/knowledgeBases/*/minimumRelevance|0|1', 'CreateAgent|body|/configuration/knowledgeBases/*/evaluation/maxSearchResults|1|100', 'CreateAgent|body|/configuration/knowledgeBases/*/evaluation/maxResults|1|100', 'CreateAgent|body|/configuration/knowledgeBases/*/evaluation/judge/temperature|0|1', 'CreateAgent|body|/configuration/knowledgeBases/*/evaluation/judge/topP|0|1', 'CreateAgent|body|/configuration/knowledgeBases/*/evaluation/judge/topK|0|250', 'CreateAgent|body|/configuration/knowledgeBases/*/evaluation/judge/maxOutputTokens|1|16384', 'CreateAgent|body|/configuration/knowledgeBases/*/evaluation/judge/maxAttempts|1|10', 'CreateAgent|body|/configuration/workflow/phases/*/maxSteps|1|50', 'CreateAgent|body|/configuration/workflow/phases/*/toolCallChecks/maxRetries|0|10', 'CreateAgent|body|/configuration/workflow/phases/*/attributionChecks/maxRetries|0|10', 'CreateAgent|body|/configuration/workflow/phases/*/fields/*/maxByteSize|1|', 'CreateAgent|body|/configuration/answers/mediaEmbeds/reservedResultCount|0|10', 'CreateAgent|body|/configuration/attachments/maxFiles|1|10', 'CreateAgent|body|/configuration/attachments/maxByteSize|102400|10485760', 'CreateAgent|body|/configuration/memory/minimumRelevance|0|1', 'CreateAgent|body|/configuration/memory/maxResults|1|100', 'CreateAgent|body|/configuration/liveAvatar/holdingPhrases/intervalMs|1000|60000', 'CreateAgent|body|/configuration/liveAvatar/holdingPhrases/skipChance|0|1', 'CreateAgent|body|/configuration/liveAvatar/inactivityTimeoutMs|0|', 'CreateAgent|body|/configuration/liveAvatar/voiceTuning/speed|0.8|1.2', 'CreateAgent|body|/configuration/liveAvatar/voiceTuning/stability|0|1', 'CreateAgent|body|/configuration/liveAvatar/voiceTuning/style|0|1', 'CreateAgent|body|/configuration/liveAvatar/pauseAndResume/pausedTimeoutMs|60000|3600000', 'CreateIngestionBatch|body|/items/*/byteSize|1|', 'CreateIngestionBatch|body|/uploadWindowSeconds|60|3600', 'CreateKnowledgeBase|body|/retrieval/resultsPerSearch|1|50', 'CreateKnowledgeBase|body|/retrieval/minimumMatch|0|1', 'CreateKnowledgeBase|body|/retrieval/minimumRelevance|0|1', 'CreateKnowledgeBase|body|/features/nearbyPassages/count|0|2', 'CreateUnattendedRunTrigger|body|/webhook/maxDeliveriesPerMinute|1|60', 'CreateUpload|body|/byteSize|1|', 'CreateUpload|body|/expiresInSeconds|60|3600', 'EstimateDocumentVersion|body|/file/byteSize|1|', 'EstimateDocumentVersion|body|/file/hints/pageCount|0|1000000', 'EstimateDocumentVersion|body|/file/hints/textPageCount|0|1000000', 'EstimateDocumentVersion|body|/file/hints/graphicPageCount|0|1000000', 'EstimateDocumentVersion|body|/file/hints/scannedPageCount|0|1000000', 'EstimateDocumentVersion|body|/file/hints/pictureCount|0|10000000', 'EstimateDocumentVersion|body|/file/hints/mediaSeconds|0|10000000', 'EstimateDocumentVersion|body|/file/hints/characterCount|0|1000000000', 'EstimateIngestion|body|/documents/*/byteSize|1|', 'EstimateIngestion|body|/documents/*/hints/pageCount|0|1000000', 'EstimateIngestion|body|/documents/*/hints/textPageCount|0|1000000', 'EstimateIngestion|body|/documents/*/hints/graphicPageCount|0|1000000', 'EstimateIngestion|body|/documents/*/hints/scannedPageCount|0|1000000', 'EstimateIngestion|body|/documents/*/hints/pictureCount|0|10000000', 'EstimateIngestion|body|/documents/*/hints/mediaSeconds|0|10000000', 'EstimateIngestion|body|/documents/*/hints/characterCount|0|1000000000', 'ListAgents|query|limit|1|100', 'ListAgentVersions|query|limit|1|100', 'ListConversations|query|limit|1|100', 'ListDocuments|query|limit|1|100', 'ListDocumentVersions|query|limit|1|100', 'ListFields|query|limit|1|100', 'ListFolders|query|limit|1|100', 'ListGuardrails|query|limit|1|100', 'ListHistoryEntries|query|limit|1|100', 'ListIngestionBatches|query|limit|1|100', 'ListIngestionBatchItems|query|limit|1|1000', 'ListKnowledgeBases|query|limit|1|100', 'ListMemoryStores|query|limit|1|100', 'ListMessages|query|limit|1|100', 'ListModels|query|limit|1|100', 'ListOperations|query|limit|1|100', 'ListTools|query|limit|1|100', 'ListUnattendedRunArtefacts|query|limit|1|100', 'ListUnattendedRunAttachments|query|limit|1|100', 'ListUnattendedRunMessages|query|limit|1|100', 'ListUnattendedRunPolicyReviews|query|limit|1|100', 'ListUnattendedRuns|query|limit|1|100', 'ListUnattendedRunTriggers|query|limit|1|100', 'ListVoices|query|limit|1|100', 'ReplaceDraftVersion|body|/models/answer/temperature|0|1', 'ReplaceDraftVersion|body|/models/answer/topP|0|1', 'ReplaceDraftVersion|body|/models/answer/topK|0|250', 'ReplaceDraftVersion|body|/models/answer/maxOutputTokens|1|16384', 'ReplaceDraftVersion|body|/models/answer/maxAttempts|1|10', 'ReplaceDraftVersion|body|/models/answer/maxContinuations|0|5', 'ReplaceDraftVersion|body|/models/planning/temperature|0|1', 'ReplaceDraftVersion|body|/models/planning/topP|0|1', 'ReplaceDraftVersion|body|/models/planning/topK|0|250', 'ReplaceDraftVersion|body|/models/planning/maxOutputTokens|1|16384', 'ReplaceDraftVersion|body|/models/planning/maxAttempts|1|10', 'ReplaceDraftVersion|body|/models/summary/temperature|0|1', 'ReplaceDraftVersion|body|/models/summary/topP|0|1', 'ReplaceDraftVersion|body|/models/summary/topK|0|250', 'ReplaceDraftVersion|body|/models/summary/maxOutputTokens|1|16384', 'ReplaceDraftVersion|body|/models/summary/maxAttempts|1|10', 'ReplaceDraftVersion|body|/models/classification/temperature|0|1', 'ReplaceDraftVersion|body|/models/classification/topP|0|1', 'ReplaceDraftVersion|body|/models/classification/topK|0|250', 'ReplaceDraftVersion|body|/models/classification/maxOutputTokens|1|16384', 'ReplaceDraftVersion|body|/models/classification/maxAttempts|1|10', 'ReplaceDraftVersion|body|/models/searchTopics/temperature|0|1', 'ReplaceDraftVersion|body|/models/searchTopics/topP|0|1', 'ReplaceDraftVersion|body|/models/searchTopics/topK|0|250', 'ReplaceDraftVersion|body|/models/searchTopics/maxOutputTokens|1|16384', 'ReplaceDraftVersion|body|/models/searchTopics/maxAttempts|1|10', 'ReplaceDraftVersion|body|/models/title/maxOutputTokens|1|512', 'ReplaceDraftVersion|body|/models/title/maxAttempts|1|10', 'ReplaceDraftVersion|body|/knowledgeBases/*/maxQueries|1|20', 'ReplaceDraftVersion|body|/knowledgeBases/*/resultsPerSearch|1|50', 'ReplaceDraftVersion|body|/knowledgeBases/*/minimumScore|0|1', 'ReplaceDraftVersion|body|/knowledgeBases/*/minimumRelevance|0|1', 'ReplaceDraftVersion|body|/knowledgeBases/*/evaluation/maxSearchResults|1|100', 'ReplaceDraftVersion|body|/knowledgeBases/*/evaluation/maxResults|1|100', 'ReplaceDraftVersion|body|/knowledgeBases/*/evaluation/judge/temperature|0|1', 'ReplaceDraftVersion|body|/knowledgeBases/*/evaluation/judge/topP|0|1', 'ReplaceDraftVersion|body|/knowledgeBases/*/evaluation/judge/topK|0|250', 'ReplaceDraftVersion|body|/knowledgeBases/*/evaluation/judge/maxOutputTokens|1|16384', 'ReplaceDraftVersion|body|/knowledgeBases/*/evaluation/judge/maxAttempts|1|10', 'ReplaceDraftVersion|body|/workflow/phases/*/maxSteps|1|50', 'ReplaceDraftVersion|body|/workflow/phases/*/toolCallChecks/maxRetries|0|10', 'ReplaceDraftVersion|body|/workflow/phases/*/attributionChecks/maxRetries|0|10', 'ReplaceDraftVersion|body|/workflow/phases/*/fields/*/maxByteSize|1|', 'ReplaceDraftVersion|body|/answers/mediaEmbeds/reservedResultCount|0|10', 'ReplaceDraftVersion|body|/attachments/maxFiles|1|10', 'ReplaceDraftVersion|body|/attachments/maxByteSize|102400|10485760', 'ReplaceDraftVersion|body|/memory/minimumRelevance|0|1', 'ReplaceDraftVersion|body|/memory/maxResults|1|100', 'ReplaceDraftVersion|body|/liveAvatar/holdingPhrases/intervalMs|1000|60000', 'ReplaceDraftVersion|body|/liveAvatar/holdingPhrases/skipChance|0|1', 'ReplaceDraftVersion|body|/liveAvatar/inactivityTimeoutMs|0|', 'ReplaceDraftVersion|body|/liveAvatar/voiceTuning/speed|0.8|1.2', 'ReplaceDraftVersion|body|/liveAvatar/voiceTuning/stability|0|1', 'ReplaceDraftVersion|body|/liveAvatar/voiceTuning/style|0|1', 'ReplaceDraftVersion|body|/liveAvatar/pauseAndResume/pausedTimeoutMs|60000|3600000', 'SearchKnowledgeBase|query|limit|1|50', 'SearchKnowledgeBase|query|minimumScore|0|1', 'UpdateAgentVersion|body|/models/answer/temperature|0|1', 'UpdateAgentVersion|body|/models/answer/topP|0|1', 'UpdateAgentVersion|body|/models/answer/topK|0|250', 'UpdateAgentVersion|body|/models/answer/maxOutputTokens|1|16384', 'UpdateAgentVersion|body|/models/answer/maxAttempts|1|10', 'UpdateAgentVersion|body|/models/answer/maxContinuations|0|5', 'UpdateAgentVersion|body|/models/planning/temperature|0|1', 'UpdateAgentVersion|body|/models/planning/topP|0|1', 'UpdateAgentVersion|body|/models/planning/topK|0|250', 'UpdateAgentVersion|body|/models/planning/maxOutputTokens|1|16384', 'UpdateAgentVersion|body|/models/planning/maxAttempts|1|10', 'UpdateAgentVersion|body|/models/summary/temperature|0|1', 'UpdateAgentVersion|body|/models/summary/topP|0|1', 'UpdateAgentVersion|body|/models/summary/topK|0|250', 'UpdateAgentVersion|body|/models/summary/maxOutputTokens|1|16384', 'UpdateAgentVersion|body|/models/summary/maxAttempts|1|10', 'UpdateAgentVersion|body|/models/classification/temperature|0|1', 'UpdateAgentVersion|body|/models/classification/topP|0|1', 'UpdateAgentVersion|body|/models/classification/topK|0|250', 'UpdateAgentVersion|body|/models/classification/maxOutputTokens|1|16384', 'UpdateAgentVersion|body|/models/classification/maxAttempts|1|10', 'UpdateAgentVersion|body|/models/searchTopics/temperature|0|1', 'UpdateAgentVersion|body|/models/searchTopics/topP|0|1', 'UpdateAgentVersion|body|/models/searchTopics/topK|0|250', 'UpdateAgentVersion|body|/models/searchTopics/maxOutputTokens|1|16384', 'UpdateAgentVersion|body|/models/searchTopics/maxAttempts|1|10', 'UpdateAgentVersion|body|/models/title/maxOutputTokens|1|512', 'UpdateAgentVersion|body|/models/title/maxAttempts|1|10', 'UpdateAgentVersion|body|/knowledgeBases/*/maxQueries|1|20', 'UpdateAgentVersion|body|/knowledgeBases/*/resultsPerSearch|1|50', 'UpdateAgentVersion|body|/knowledgeBases/*/minimumScore|0|1', 'UpdateAgentVersion|body|/knowledgeBases/*/minimumRelevance|0|1', 'UpdateAgentVersion|body|/knowledgeBases/*/evaluation/maxSearchResults|1|100', 'UpdateAgentVersion|body|/knowledgeBases/*/evaluation/maxResults|1|100', 'UpdateAgentVersion|body|/knowledgeBases/*/evaluation/judge/temperature|0|1', 'UpdateAgentVersion|body|/knowledgeBases/*/evaluation/judge/topP|0|1', 'UpdateAgentVersion|body|/knowledgeBases/*/evaluation/judge/topK|0|250', 'UpdateAgentVersion|body|/knowledgeBases/*/evaluation/judge/maxOutputTokens|1|16384', 'UpdateAgentVersion|body|/knowledgeBases/*/evaluation/judge/maxAttempts|1|10', 'UpdateAgentVersion|body|/workflow/phases/*/maxSteps|1|50', 'UpdateAgentVersion|body|/workflow/phases/*/toolCallChecks/maxRetries|0|10', 'UpdateAgentVersion|body|/workflow/phases/*/attributionChecks/maxRetries|0|10', 'UpdateAgentVersion|body|/workflow/phases/*/fields/*/maxByteSize|1|', 'UpdateAgentVersion|body|/answers/mediaEmbeds/reservedResultCount|0|10', 'UpdateAgentVersion|body|/attachments/maxFiles|1|10', 'UpdateAgentVersion|body|/attachments/maxByteSize|102400|10485760', 'UpdateAgentVersion|body|/memory/minimumRelevance|0|1', 'UpdateAgentVersion|body|/memory/maxResults|1|100', 'UpdateAgentVersion|body|/liveAvatar/holdingPhrases/intervalMs|1000|60000', 'UpdateAgentVersion|body|/liveAvatar/holdingPhrases/skipChance|0|1', 'UpdateAgentVersion|body|/liveAvatar/inactivityTimeoutMs|0|', 'UpdateAgentVersion|body|/liveAvatar/voiceTuning/speed|0.8|1.2', 'UpdateAgentVersion|body|/liveAvatar/voiceTuning/stability|0|1', 'UpdateAgentVersion|body|/liveAvatar/voiceTuning/style|0|1', 'UpdateAgentVersion|body|/liveAvatar/pauseAndResume/pausedTimeoutMs|60000|3600000', 'UpdateDraftVersion|body|/models/answer/temperature|0|1', 'UpdateDraftVersion|body|/models/answer/topP|0|1', 'UpdateDraftVersion|body|/models/answer/topK|0|250', 'UpdateDraftVersion|body|/models/answer/maxOutputTokens|1|16384', 'UpdateDraftVersion|body|/models/answer/maxAttempts|1|10', 'UpdateDraftVersion|body|/models/answer/maxContinuations|0|5', 'UpdateDraftVersion|body|/models/planning/temperature|0|1', 'UpdateDraftVersion|body|/models/planning/topP|0|1', 'UpdateDraftVersion|body|/models/planning/topK|0|250', 'UpdateDraftVersion|body|/models/planning/maxOutputTokens|1|16384', 'UpdateDraftVersion|body|/models/planning/maxAttempts|1|10', 'UpdateDraftVersion|body|/models/summary/temperature|0|1', 'UpdateDraftVersion|body|/models/summary/topP|0|1', 'UpdateDraftVersion|body|/models/summary/topK|0|250', 'UpdateDraftVersion|body|/models/summary/maxOutputTokens|1|16384', 'UpdateDraftVersion|body|/models/summary/maxAttempts|1|10', 'UpdateDraftVersion|body|/models/classification/temperature|0|1', 'UpdateDraftVersion|body|/models/classification/topP|0|1', 'UpdateDraftVersion|body|/models/classification/topK|0|250', 'UpdateDraftVersion|body|/models/classification/maxOutputTokens|1|16384', 'UpdateDraftVersion|body|/models/classification/maxAttempts|1|10', 'UpdateDraftVersion|body|/models/searchTopics/temperature|0|1', 'UpdateDraftVersion|body|/models/searchTopics/topP|0|1', 'UpdateDraftVersion|body|/models/searchTopics/topK|0|250', 'UpdateDraftVersion|body|/models/searchTopics/maxOutputTokens|1|16384', 'UpdateDraftVersion|body|/models/searchTopics/maxAttempts|1|10', 'UpdateDraftVersion|body|/models/title/maxOutputTokens|1|512', 'UpdateDraftVersion|body|/models/title/maxAttempts|1|10', 'UpdateDraftVersion|body|/knowledgeBases/*/maxQueries|1|20', 'UpdateDraftVersion|body|/knowledgeBases/*/resultsPerSearch|1|50', 'UpdateDraftVersion|body|/knowledgeBases/*/minimumScore|0|1', 'UpdateDraftVersion|body|/knowledgeBases/*/minimumRelevance|0|1', 'UpdateDraftVersion|body|/knowledgeBases/*/evaluation/maxSearchResults|1|100', 'UpdateDraftVersion|body|/knowledgeBases/*/evaluation/maxResults|1|100', 'UpdateDraftVersion|body|/knowledgeBases/*/evaluation/judge/temperature|0|1', 'UpdateDraftVersion|body|/knowledgeBases/*/evaluation/judge/topP|0|1', 'UpdateDraftVersion|body|/knowledgeBases/*/evaluation/judge/topK|0|250', 'UpdateDraftVersion|body|/knowledgeBases/*/evaluation/judge/maxOutputTokens|1|16384', 'UpdateDraftVersion|body|/knowledgeBases/*/evaluation/judge/maxAttempts|1|10', 'UpdateDraftVersion|body|/workflow/phases/*/maxSteps|1|50', 'UpdateDraftVersion|body|/workflow/phases/*/toolCallChecks/maxRetries|0|10', 'UpdateDraftVersion|body|/workflow/phases/*/attributionChecks/maxRetries|0|10', 'UpdateDraftVersion|body|/workflow/phases/*/fields/*/maxByteSize|1|', 'UpdateDraftVersion|body|/answers/mediaEmbeds/reservedResultCount|0|10', 'UpdateDraftVersion|body|/attachments/maxFiles|1|10', 'UpdateDraftVersion|body|/attachments/maxByteSize|102400|10485760', 'UpdateDraftVersion|body|/memory/minimumRelevance|0|1', 'UpdateDraftVersion|body|/memory/maxResults|1|100', 'UpdateDraftVersion|body|/liveAvatar/holdingPhrases/intervalMs|1000|60000', 'UpdateDraftVersion|body|/liveAvatar/holdingPhrases/skipChance|0|1', 'UpdateDraftVersion|body|/liveAvatar/inactivityTimeoutMs|0|', 'UpdateDraftVersion|body|/liveAvatar/voiceTuning/speed|0.8|1.2', 'UpdateDraftVersion|body|/liveAvatar/voiceTuning/stability|0|1', 'UpdateDraftVersion|body|/liveAvatar/voiceTuning/style|0|1', 'UpdateDraftVersion|body|/liveAvatar/pauseAndResume/pausedTimeoutMs|60000|3600000', 'UpdateKnowledgeBase|body|/retrieval/resultsPerSearch|1|50', 'UpdateKnowledgeBase|body|/retrieval/minimumMatch|0|1', 'UpdateKnowledgeBase|body|/retrieval/minimumRelevance|0|1', 'UpdateKnowledgeBase|body|/features/nearbyPassages/count|0|2', 'UpdateOrganisationCostSettings|body|/monthlyPlanUsd|0.01|10000000', 'UpdateUnattendedRunTrigger|body|/webhook/maxDeliveriesPerMinute|1|60'], 'retrySafeOperations': ['ArchiveAgentVersion', 'BatchDeleteDocuments', 'CancelDocumentProcessing', 'CancelIngestionBatch', 'CancelIngestionBatchItem', 'CancelOperation', 'CancelUnattendedRun', 'CompareAgentVersions', 'CompleteIngestionBatchUploads', 'CreateAgent', 'CreateConversation', 'CreateDocument', 'CreateDocumentVersion', 'CreateField', 'CreateFolder', 'CreateIngestionBatch', 'CreateIngestionBatchUploadPolicy', 'CreateKnowledgeBase', 'CreateUnattendedRun', 'CreateUnattendedRunTrigger', 'CreateUpload', 'DeleteAgent', 'DeleteAgentVersion', 'DeleteDocument', 'DeleteDocumentVersion', 'DeleteField', 'DeleteFolder', 'DeleteKnowledgeBase', 'DeleteUnattendedRun', 'DeleteUnattendedRunTrigger', 'EstimateDocumentVersion', 'EstimateFillInFields', 'EstimateIngestion', 'EstimateLayoutAwareSearch', 'EstimateReprocessDocuments', 'FillInFields', 'GetAccess', 'GetAgent', 'GetAgentVersion', 'GetCaller', 'GetConversation', 'GetDocument', 'GetDocumentContent', 'GetDocumentDownload', 'GetDocumentVersion', 'GetField', 'GetHistoryEntry', 'GetIngestionBatch', 'GetIngestionBatchItem', 'GetKnowledgeBase', 'GetKnowledgeBaseFilterRules', 'GetNextVersionName', 'GetOperation', 'GetOrganisation', 'GetOrganisationCostSettings', 'GetToolCall', 'GetUnattendedRun', 'GetUnattendedRunArtefactDownload', 'GetUnattendedRunAttachmentDownload', 'GetUnattendedRunTrigger', 'GetUpload', 'GetWorkspace', 'ListAgentVersions', 'ListAgents', 'ListConversations', 'ListDocumentVersions', 'ListDocuments', 'ListFields', 'ListFolders', 'ListGuardrails', 'ListHistoryEntries', 'ListIngestionBatchItems', 'ListIngestionBatches', 'ListKnowledgeBases', 'ListMemoryStores', 'ListMessages', 'ListModels', 'ListOperations', 'ListTools', 'ListUnattendedRunArtefacts', 'ListUnattendedRunAttachments', 'ListUnattendedRunMessages', 'ListUnattendedRunPolicyReviews', 'ListUnattendedRunTriggers', 'ListUnattendedRuns', 'ListVoices', 'PublishAgentVersion', 'PutAccess', 'ReplaceDraftVersion', 'ReplayUnattendedRun', 'ReprocessDocuments', 'ResetDraftVersion', 'RestoreAgentVersion', 'SaveDraftVersion', 'SearchKnowledgeBase', 'UpdateAgent', 'UpdateDocument', 'UpdateDraftVersion', 'UpdateField', 'UpdateFolder', 'UpdateIngestionBatch', 'UpdateIngestionBatchItem', 'UpdateKnowledgeBase', 'UpdateOrganisationCostSettings', 'UpdateUnattendedRun', 'UpdateUnattendedRunTrigger', 'UpdateWorkspace', 'WatchConversation', 'WatchKnowledgeBase', 'WatchOperation', 'WatchUnattendedRun', 'WatchWorkspaceEvents'], sdkModel: '6.10.0', 'since': ['ArchiveAgentVersion=5.165.0', 'BatchCreateIngestionBatchItems=5.149.0', 'BatchDeleteDocuments=5.149.0', 'CancelDocumentProcessing=5.149.0', 'CancelIngestionBatch=5.149.0', 'CancelIngestionBatchItem=5.149.0', 'CancelOperation=5.149.0', 'CancelUnattendedRun=5.163.0', 'CompareAgentVersions=5.149.0', 'CompleteIngestionBatchUploads=5.149.0', 'CreateAgent=5.149.0', 'CreateConversation=5.149.0', 'CreateDocument=5.149.0', 'CreateDocumentVersion=5.149.0', 'CreateField=5.149.0', 'CreateFolder=5.149.0', 'CreateIngestionBatch.uploadWindowSeconds=5.149.0', 'CreateIngestionBatch=5.149.0', 'CreateIngestionBatchUploadPolicy=5.149.0', 'CreateKnowledgeBase=5.149.0', 'CreateUnattendedRun.sendEmail=5.166.0', 'CreateUnattendedRun=5.163.0', 'CreateUnattendedRunTrigger.sendEmail=5.166.0', 'CreateUnattendedRunTrigger=5.163.0', 'CreateUpload.expiresInSeconds=5.149.0', 'CreateUpload.purpose=5.149.0', 'CreateUpload=5.149.0', 'DeleteAgent=5.149.0', 'DeleteAgentVersion.deleteTriggers=5.165.0', 'DeleteAgentVersion=5.149.0', 'DeleteDocument=5.149.0', 'DeleteDocumentVersion=5.149.0', 'DeleteField=5.149.0', 'DeleteFolder=5.149.0', 'DeleteKnowledgeBase=5.149.0', 'DeleteUnattendedRun=5.163.0', 'DeleteUnattendedRunTrigger=5.163.0', 'EnableLayoutAwareSearch=5.149.0', 'EstimateDocumentVersion=5.149.0', 'EstimateFillInFields=5.149.0', 'EstimateIngestion=5.149.0', 'EstimateLayoutAwareSearch=5.149.0', 'EstimateReprocessDocuments=5.149.0', 'FillInFields=5.149.0', 'GetAccess=5.149.0', 'GetAgent=5.149.0', 'GetAgentVersion=5.149.0', 'GetCaller=5.149.0', 'GetConversation=5.149.0', 'GetDocument=5.149.0', 'GetDocumentContent=5.149.0', 'GetDocumentDownload=5.149.0', 'GetDocumentVersion=5.149.0', 'GetField=5.149.0', 'GetHistoryEntry=5.149.0', 'GetIngestionBatch=5.149.0', 'GetIngestionBatchItem=5.149.0', 'GetKnowledgeBase=5.149.0', 'GetKnowledgeBaseFilterRules=6.10.0', 'GetNextVersionName=5.219.0', 'GetOperation=5.149.0', 'GetOrganisation=5.181.0', 'GetOrganisationCostSettings=6.4.0', 'GetToolCall=5.218.0', 'GetUnattendedRun=5.163.0', 'GetUnattendedRunArtefactDownload=5.163.0', 'GetUnattendedRunAttachmentDownload=5.163.0', 'GetUnattendedRunTrigger=5.163.0', 'GetUpload=5.149.0', 'GetWorkspace=5.181.0', 'ListAgentVersions.status=5.165.0', 'ListAgentVersions=5.149.0', 'ListAgents=5.149.0', 'ListConversations=5.149.0', 'ListDocumentVersions=5.149.0', 'ListDocuments=5.149.0', 'ListFields=5.149.0', 'ListFolders=5.149.0', 'ListGuardrails=5.149.0', 'ListHistoryEntries=5.149.0', 'ListIngestionBatchItems=5.149.0', 'ListIngestionBatches=5.149.0', 'ListKnowledgeBases=5.149.0', 'ListMemoryStores=5.149.0', 'ListMessages=5.149.0', 'ListModels=5.149.0', 'ListOperations=5.149.0', 'ListTools=5.149.0', 'ListUnattendedRunArtefacts=5.163.0', 'ListUnattendedRunAttachments=5.163.0', 'ListUnattendedRunMessages=5.163.0', 'ListUnattendedRunPolicyReviews=5.163.0', 'ListUnattendedRunTriggers=5.163.0', 'ListUnattendedRuns.hostConversationId=5.166.0', 'ListUnattendedRuns.replayedFrom=5.166.0', 'ListUnattendedRuns=5.163.0', 'ListVoices=5.149.0', 'PublishAgentVersion=5.149.0', 'PutAccess=5.149.0', 'ReplaceDraftVersion.revealsWithheldDocuments=5.176.0', 'ReplaceDraftVersion.unattended=5.166.0', 'ReplaceDraftVersion=5.149.0', 'ReplayUnattendedRun.sendEmail=5.166.0', 'ReplayUnattendedRun=5.163.0', 'ReprocessDocuments=5.149.0', 'ResetDraftVersion=5.149.0', 'RestoreAgentVersion=5.165.0', 'RetryDocument=5.149.0', 'RotateUnattendedRunTrigger=5.163.0', 'SaveDraftVersion.from=5.219.0', 'SaveDraftVersion=5.149.0', 'SearchKnowledgeBase=6.10.0', 'SendMessage.inputAnswers=6.2.2', 'SendMessage=5.149.0', 'SendUnattendedRunTriggerDelivery=5.163.0', 'StartIngestionBatch=5.149.0', 'UpdateAgent=5.149.0', 'UpdateAgentVersion.revealsWithheldDocuments=5.176.0', 'UpdateAgentVersion.unattended=5.166.0', 'UpdateAgentVersion=5.165.0', 'UpdateDocument=5.149.0', 'UpdateDraftVersion.revealsWithheldDocuments=5.176.0', 'UpdateDraftVersion.unattended=5.166.0', 'UpdateDraftVersion=5.149.0', 'UpdateField=5.149.0', 'UpdateFolder=5.149.0', 'UpdateIngestionBatch=5.149.0', 'UpdateIngestionBatchItem=5.149.0', 'UpdateKnowledgeBase=5.149.0', 'UpdateOrganisationCostSettings=6.4.0', 'UpdateUnattendedRun=5.163.0', 'UpdateUnattendedRunTrigger.sendEmail=5.166.0', 'UpdateUnattendedRunTrigger=5.163.0', 'UpdateWorkspace=5.181.0', 'WatchConversation=5.149.0', 'WatchKnowledgeBase=5.149.0', 'WatchOperation=5.149.0', 'WatchUnattendedRun=5.163.0', 'WatchWorkspaceEvents.agentIds=5.163.0', 'WatchWorkspaceEvents=5.149.0'], }));
  }

  /**
   * Destroy underlying resources, like sockets. It's usually not necessary to do this.
   * However in Node.js, it's best to explicitly shut down the client's agent when it is no longer needed.
   * Otherwise, sockets might stay open for quite a long time before the server terminates them.
   */
  destroy(): void {
    super.destroy();
  }
}
