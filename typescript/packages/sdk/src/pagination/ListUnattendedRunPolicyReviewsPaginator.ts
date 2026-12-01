// smithy-typescript generated code
import { createPaginator } from "@smithy/core";
import type { Paginator } from "@smithy/types";

import { CaitlynClient } from "../CaitlynClient";
import {
  ListUnattendedRunPolicyReviewsCommand,
  ListUnattendedRunPolicyReviewsCommandInput,
  ListUnattendedRunPolicyReviewsCommandOutput,
} from "../commands/ListUnattendedRunPolicyReviewsCommand";
import type { CaitlynPaginationConfiguration } from "./Interfaces";

/**
 * @public
 */
export const paginateListUnattendedRunPolicyReviews: (
  config: CaitlynPaginationConfiguration,
  input: ListUnattendedRunPolicyReviewsCommandInput,
  ...rest: any[]
) => Paginator<ListUnattendedRunPolicyReviewsCommandOutput> = createPaginator<
  CaitlynPaginationConfiguration,
  ListUnattendedRunPolicyReviewsCommandInput,
  ListUnattendedRunPolicyReviewsCommandOutput
>(CaitlynClient, ListUnattendedRunPolicyReviewsCommand, "cursor", "nextCursor", "limit");
