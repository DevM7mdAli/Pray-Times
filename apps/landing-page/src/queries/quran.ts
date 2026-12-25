import { queryOptions } from "@tanstack/react-query";
import type { QuranSurah } from "@pray-times/core";
import { loadSurah } from "@pray-times/quran/surahs";

/** Each surah is a file of its own, so a reader downloads only what they open. */
export function surahQuery(number: number) {
  return queryOptions({
    queryKey: ["surah", number],
    queryFn: async (): Promise<QuranSurah> => {
      const load = loadSurah[number - 1];
      if (!load) throw new Error(`There is no surah ${number}`);
      return (await load()).default;
    },
    staleTime: Number.POSITIVE_INFINITY,
  });
}
