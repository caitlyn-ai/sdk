// smithy-typescript generated code
import { createPaginator } from "@smithy/core";
import type { Paginator } from "@smithy/types";

import { CaitlynClient } from "../CaitlynClient";
import {
  ListUnattendedRunsCommand,
  ListUnattendedRunsCommandInput,
  ListUnattendedRunsCommandOutput,
} from "../commands/ListUnattendedRunsCommand";
import type { CaitlynPaginationConfiguration } from "./Interfaces";

/**
 * @public
 */
export const paginateListUnattendedRuns: (
  config: CaitlynPaginationConfiguration,
  input: ListUnattendedRunsCommandInput,
  ...rest: any[]
) => Paginator<ListUnattendedRunsCommandOutput> = createPaginator<
  CaitlynPaginationConfiguration,
  ListUnattendedRunsCommandInput,
  ListUnattendedRunsCommandOutput
>(CaitlynClient, ListUnattendedRunsCommand, "cursor", "nextCursor", "limit");
