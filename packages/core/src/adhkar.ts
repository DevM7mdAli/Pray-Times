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

export type AdhkarTextPart = { kind: "text"; text: string } | { kind: "note"; number: number };

/** Splits a text at its footnote marks, so each app can draw them its own way. */
export function adhkarTextParts(text: string): AdhkarTextPart[] {
  return text.split(/(\[\^\d+\])/).flatMap((part): AdhkarTextPart[] => {
    const number = /^\[\^(\d+)\]$/.exec(part)?.[1];
    if (number) return [{ kind: "note", number: Number(number) }];
    return part ? [{ kind: "text", text: part }] : [];
  });
}

/** Ignores vowel marks and the spellings of alef, so a plain keyboard finds a title. */
function searchable(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\p{Mn}\u0640]/gu, "")
    .replaceAll("ٱ", "ا")
    .replaceAll("ى", "ي")
    .replaceAll("ة", "ه")
    .replace(/[‘’ʿʾ']/g, "")
    .toLowerCase()
    .trim();
}

export function findAdhkarChapters(
  chapters: readonly AdhkarChapter[],
  query: string
): AdhkarChapter[] {
  const words = searchable(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [...chapters];
  return chapters.filter(({ title }) => {
    const haystack = searchable(`${title.ar} ${title.en}`);
    return words.every((word) => haystack.includes(word));
  });
}
