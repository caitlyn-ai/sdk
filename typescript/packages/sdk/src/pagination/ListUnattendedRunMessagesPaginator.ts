// smithy-typescript generated code
import { createPaginator } from "@smithy/core";
import type { Paginator } from "@smithy/types";

import { CaitlynClient } from "../CaitlynClient";
import {
  ListUnattendedRunMessagesCommand,
  ListUnattendedRunMessagesCommandInput,
  ListUnattendedRunMessagesCommandOutput,
} from "../commands/ListUnattendedRunMessagesCommand";
import type { CaitlynPaginationConfiguration } from "./Interfaces";

/**
 * @public
 */
export const paginateListUnattendedRunMessages: (
  config: CaitlynPaginationConfiguration,
  input: ListUnattendedRunMessagesCommandInput,
  ...rest: any[]
) => Paginator<ListUnattendedRunMessagesCommandOutput> = createPaginator<
  CaitlynPaginationConfiguration,
  ListUnattendedRunMessagesCommandInput,
  ListUnattendedRunMessagesCommandOutput
>(CaitlynClient, ListUnattendedRunMessagesCommand, "cursor", "nextCursor", "limit");
