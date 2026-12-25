import { queryOptions } from "@tanstack/react-query";
import type { AdhkarBook } from "@pray-times/core";

/** The book is part of the site, but is only downloaded by those who open it. */
export function adhkarQuery() {
  return queryOptions({
    queryKey: ["adhkar"],
    queryFn: async (): Promise<AdhkarBook> =>
      (await import("@pray-times/adhkar/hisn-al-muslim.json")).default,
    staleTime: Number.POSITIVE_INFINITY,
    gcTime: Number.POSITIVE_INFINITY,
  });
}
