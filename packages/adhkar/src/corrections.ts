/**
 * The few places where the author's file does not say what his printed book
 * says. Nothing here is a judgement about the text: each one follows the first
 * printing of 1436 AH, page by page, or replaces a character that only means
 * something in the font the file was set in.
 */

/** Honorifics and Quranic letters that the file draws with a decorative font. */
export const GLYPHS: readonly (readonly [glyph: string | RegExp, text: string])[] = [
  ["\uf049", "سبحانه وتعالى"],
  ["\uf072", "ﷺ"],
  ["×", "ﷺ"],
  ["\uf074", "رضي الله عنه"],
  ["^", "رضي الله عنهما"],
  ["’", "رضي الله عنها"],
  ["‘", "رحمه الله"],
  [/ﭑ\s*ﭒ\s*ﭓ/g, "بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ"],
  ["الـ%ـم%", "الم"],
  // The print sets the blessing as one glyph, without the file's dashes.
  [/-\s*صلى الله عليه وسلم\s*-/g, "ﷺ"],
];

export type Correction = { entry: number; from: string; to: string };

export const ARABIC_CORRECTIONS: readonly Correction[] = [
  // Page 32: two phrases of the night prayer's opening are missing from the file.
  {
    entry: 32,
    from: "مَا أَعْلَنْتُ] [أَنْتَ ال",
    to: "مَا أَعْلَنْتُ] [وَمَا أَنْتَ أَعْلَمُ بِهِ مِنِّي] [أَنْتَ ال",
  },
  {
    entry: 32,
    from: "[أَنْتَ إِلَهِي لاَ إِلَهَ إِلاَّ أَنْتَ]»",
    to: "[أَنْتَ إِلَهِي لاَ إِلَهَ إِلاَّ أَنْتَ] [وَلاَ حَوْلَ وَلاَ قُوَّةَ إِلاَّ بِاللَّهِ]»",
  },
];

export const ENGLISH_CORRECTIONS: readonly Correction[] = [
  // The translation repeats this sentence, which the Arabic says once.
  {
    entry: 74,
    from: " He said: In all matters, as he used to teach us a Surah of the Qur’an. He says:",
    to: " He would say:",
  },
];

/**
 * How many times the book says to repeat an entry, for the entries repeated
 * whole. The build checks each one against the book's own words, given here
 * without their vowels. An entry that repeats only a part of itself is not here.
 */
export const REPEATS: Readonly<Record<number, readonly [times: number, words: string]>> = {
  33: [3, "ثلاث مرات"],
  41: [3, "ثلاث مرات"],
  72: [10, "عشر مرات"],
  76: [3, "ثلاث مرات"],
  80: [4, "اربع مرات"],
  82: [3, "ثلاث مرات"],
  83: [7, "سبع مرات"],
  86: [3, "ثلاث مرات"],
  87: [3, "ثلاث مرات"],
  91: [100, "ماية مرة"],
  92: [10, "عشر مرات"],
  93: [100, "ماية مرة"],
  94: [3, "ثلاث مرات"],
  96: [100, "ماية مرة"],
  97: [3, "ثلاث مرات"],
  98: [10, "عشر مرات"],
  99: [3, "ثلاث مرات"],
  119: [3, "ثلاث مرات"],
  130: [3, "ثلاث مرات"],
  148: [7, "سبع مرات"],
};
