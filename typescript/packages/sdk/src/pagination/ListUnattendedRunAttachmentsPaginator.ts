// smithy-typescript generated code
import { createPaginator } from "@smithy/core";
import type { Paginator } from "@smithy/types";

import { CaitlynClient } from "../CaitlynClient";
import {
  ListUnattendedRunAttachmentsCommand,
  ListUnattendedRunAttachmentsCommandInput,
  ListUnattendedRunAttachmentsCommandOutput,
} from "../commands/ListUnattendedRunAttachmentsCommand";
import type { CaitlynPaginationConfiguration } from "./Interfaces";

/**
 * @public
 */
export const paginateListUnattendedRunAttachments: (
  config: CaitlynPaginationConfiguration,
  input: ListUnattendedRunAttachmentsCommandInput,
  ...rest: any[]
) => Paginator<ListUnattendedRunAttachmentsCommandOutput> = createPaginator<
  CaitlynPaginationConfiguration,
  ListUnattendedRunAttachmentsCommandInput,
  ListUnattendedRunAttachmentsCommandOutput
>(CaitlynClient, ListUnattendedRunAttachmentsCommand, "cursor", "nextCursor", "limit");
