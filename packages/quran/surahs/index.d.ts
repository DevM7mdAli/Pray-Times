import type { QuranSurah } from "@pray-times/core";

/** One loader per surah, in order: `loadSurah[0]` is Al-Fatihah. */
export declare const loadSurah: readonly (() => Promise<{ default: QuranSurah }>)[];
