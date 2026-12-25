import type { QuranPlace, QuranSurahInfo } from "@pray-times/core";

/** Where a surah is, from anywhere in the reader, optionally at one of its ayahs. */
export function surahLink({ surah, ayah }: Pick<QuranPlace, "surah"> & { ayah?: number }): string {
  return ayah && ayah > 1 ? `?surah=${surah}&ayah=${ayah}` : `?surah=${surah}`;
}

/** The surah and ayah an address asks for. An unknown surah opens the list, an unknown ayah the start. */
export function placeFrom(
  surahs: readonly QuranSurahInfo[],
  params: URLSearchParams
): { surah: QuranSurahInfo; ayah: number } | undefined {
  const surah = surahs.find(({ number }) => String(number) === params.get("surah"));
  if (!surah) return undefined;
  const ayah = Number(params.get("ayah"));
  const isKnown = Number.isInteger(ayah) && ayah >= 1 && ayah <= surah.ayahCount;
  return { surah, ayah: isKnown ? ayah : 1 };
}
