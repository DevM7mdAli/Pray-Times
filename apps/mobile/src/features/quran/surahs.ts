import { queryOptions } from "@tanstack/react-query";
import type { QuranSurahInfo, QuranSurahList } from "@pray-times/core";
import surahList from "@pray-times/quran/surah-list.json";
import { loadSurah } from "@pray-times/quran/surahs";

export const { surahs, textVersion, translationVersion } = surahList as QuranSurahList;

/** The text ships inside the app, so it opens without a connection. */
export function surahQuery(number: number) {
  return queryOptions({
    queryKey: ["quran-surah", number],
    queryFn: async () => (await loadSurah[number - 1]!()).default,
    networkMode: "always",
    staleTime: Infinity,
  });
}

/** The surah and ayah a route asks for. An unknown ayah opens the start. */
export function placeFrom(params: {
  surah?: string;
  ayah?: string;
}): { surah: QuranSurahInfo; ayah: number } | undefined {
  const surah = surahs.find(({ number }) => String(number) === params.surah);
  if (!surah) return undefined;
  const ayah = Number(params.ayah);
  const isKnown = Number.isInteger(ayah) && ayah >= 1 && ayah <= surah.ayahCount;
  return { surah, ayah: isKnown ? ayah : 1 };
}
