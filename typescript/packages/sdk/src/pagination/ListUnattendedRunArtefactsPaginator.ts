// smithy-typescript generated code
import { createPaginator } from "@smithy/core";
import type { Paginator } from "@smithy/types";

import { CaitlynClient } from "../CaitlynClient";
import {
  ListUnattendedRunArtefactsCommand,
  ListUnattendedRunArtefactsCommandInput,
  ListUnattendedRunArtefactsCommandOutput,
} from "../commands/ListUnattendedRunArtefactsCommand";
import type { CaitlynPaginationConfiguration } from "./Interfaces";

/**
 * @public
 */
export const paginateListUnattendedRunArtefacts: (
  config: CaitlynPaginationConfiguration,
  input: ListUnattendedRunArtefactsCommandInput,
  ...rest: any[]
) => Paginator<ListUnattendedRunArtefactsCommandOutput> = createPaginator<
  CaitlynPaginationConfiguration,
  ListUnattendedRunArtefactsCommandInput,
  ListUnattendedRunArtefactsCommandOutput
>(CaitlynClient, ListUnattendedRunArtefactsCommand, "cursor", "nextCursor", "limit");
