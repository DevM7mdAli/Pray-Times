import { queryOptions } from "@tanstack/react-query";
import type { Dua } from "@pray-times/core";
import { loadDua } from "@pray-times/duas/texts";

/** Each dua is a file of its own, so a reader downloads only what they open. */
export function duaQuery(id: string) {
  return queryOptions({
    queryKey: ["dua", id],
    queryFn: async (): Promise<Dua> => {
      const load = loadDua[id];
      if (!load) throw new Error(`There is no dua ${id}`);
      return (await load()).default;
    },
    staleTime: Number.POSITIVE_INFINITY,
  });
}
