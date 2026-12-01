// smithy-typescript generated code
import { createPaginator } from "@smithy/core";
import type { Paginator } from "@smithy/types";

import { CaitlynClient } from "../CaitlynClient";
import {
  ListUnattendedRunTriggersCommand,
  ListUnattendedRunTriggersCommandInput,
  ListUnattendedRunTriggersCommandOutput,
} from "../commands/ListUnattendedRunTriggersCommand";
import type { CaitlynPaginationConfiguration } from "./Interfaces";

/**
 * @public
 */
export const paginateListUnattendedRunTriggers: (
  config: CaitlynPaginationConfiguration,
  input: ListUnattendedRunTriggersCommandInput,
  ...rest: any[]
) => Paginator<ListUnattendedRunTriggersCommandOutput> = createPaginator<
  CaitlynPaginationConfiguration,
  ListUnattendedRunTriggersCommandInput,
  ListUnattendedRunTriggersCommandOutput
>(CaitlynClient, ListUnattendedRunTriggersCommand, "cursor", "nextCursor", "limit");
