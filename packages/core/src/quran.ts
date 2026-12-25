import { z } from "zod";
import { matchesSearch, searchable } from "./search.js";

export type QuranSurahInfo = {
  number: number;
  /** In Arabic, without the word "surah". */
  name: string;
  transliteration: string;
  meaning: string;
  ayahCount: number;
  revelation: "meccan" | "medinan";
  /** The page of the Madinah mushaf it starts on. */
  page: number;
};

export type QuranSurahList = {
  textVersion: string;
  translationVersion: string;
  surahs: QuranSurahInfo[];
};

export type QuranAyah = {
  ar: string;
  /** Marks its footnotes as `[^1]`, `[^2]`… */
  en: string;
  notes?: string[];
};

/** The ayahs of one surah that share a page of the Madinah mushaf, and a juz. */
export type QuranBlock = {
  /** The first ayah. The block runs up to the next one's. */
  from: number;
  page: number;
  /** Set when this juz starts here. */
  juz?: number;
};

export type QuranSurah = {
  notice: string;
  number: number;
  /** Written above the first ayah. Al-Fatihah counts it as an ayah, and At-Tawbah has none. */
  basmala?: string;
  ayahs: QuranAyah[];
  blocks: QuranBlock[];
};

/** By number, or by any part of a name in Arabic, in Latin letters or in translation. */
export function findSurahs(surahs: readonly QuranSurahInfo[], query: string): QuranSurahInfo[] {
  const number = searchable(query);
  if (/^\d+$/.test(number)) return surahs.filter((surah) => surah.number === Number(number));
  return surahs.filter(({ name, transliteration, meaning }) =>
    matchesSearch(`سورة ${name} ${transliteration} ${meaning}`, query)
  );
}

/** Where a reader stopped. */
export const quranPlaceSchema = z.object({
  surah: z.number().int().min(1).max(114),
  ayah: z.number().int().min(1),
  page: z.number().int().min(1).max(604),
});

export type QuranPlace = z.infer<typeof quranPlaceSchema>;

export const quranPlacesSchema = z.array(quranPlaceSchema);

const PLACES_KEPT = 3;

/**
 * Puts a place first, one per surah. Several are kept, so that opening Al-Kahf on
 * a Friday does not lose the page of someone reading the whole Quran in order.
 * `finished` is the surah the reader has just gone on from.
 */
export function rememberQuranPlace(
  places: readonly QuranPlace[],
  place: QuranPlace,
  finished?: number
): QuranPlace[] {
  const others = places.filter(({ surah }) => surah !== place.surah && surah !== finished);
  return [place, ...others].slice(0, PLACES_KEPT);
}

/** The block an ayah is in, or the nearest one when the surah has no such ayah. */
export function quranBlockIndex(blocks: readonly QuranBlock[], ayah: number): number {
  return Math.max(0, blocks.filter(({ from }) => from <= ayah).length - 1);
}

export function quranBlockAyahs(
  surah: QuranSurah,
  index: number
): { number: number; ayah: QuranAyah }[] {
  const from = surah.blocks[index]?.from ?? 1;
  const to = surah.blocks[index + 1]?.from ?? surah.ayahs.length + 1;
  return surah.ayahs
    .slice(from - 1, to - 1)
    .map((ayah, offset) => ({ number: from + offset, ayah }));
}
