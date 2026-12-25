import { matchesSearch } from "./search.js";
import type { SupportedLocale } from "./time.js";

type Bilingual = Record<SupportedLocale, string>;

/** One paragraph of the book. Both texts mark their footnotes as `[^1]`, `[^2]`… */
export type AdhkarEntry = {
  /** The book's own number, which it uses to refer to an entry elsewhere. */
  number?: number;
  text: Bilingual;
  notes: Bilingual[];
  /** Set when the book says to repeat the whole entry a given number of times. */
  repeat?: number;
};

export type AdhkarChapter = {
  /** The book's chapter number, or a name for the two parts before chapter 1. */
  id: string;
  title: Bilingual;
  entries: AdhkarEntry[];
};

export type AdhkarBook = {
  source: string;
  chapters: AdhkarChapter[];
};

/** The chapters people open every day, in the order the day brings them. */
export const DAILY_ADHKAR_CHAPTERS = ["1", "25", "27", "28"] as const;

export function findAdhkarChapters(
  chapters: readonly AdhkarChapter[],
  query: string
): AdhkarChapter[] {
  return chapters.filter(({ title }) => matchesSearch(`${title.ar} ${title.en}`, query));
}
