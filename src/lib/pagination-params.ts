import { parseAsInteger, createSearchParamsCache } from "nuqs/server";

export const paginationParams = createSearchParamsCache({
  page: parseAsInteger.withDefault(1),
});
