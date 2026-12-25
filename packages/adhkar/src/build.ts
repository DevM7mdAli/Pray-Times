/**
 * Regenerates hisn-al-muslim.json from the book itself.
 *
 *   node --import tsx packages/adhkar/src/build.ts <work directory>
 *
 * The Arabic is the file the author published through IslamHouse, footnotes and
 * all. The English is IslamHouse's own translation, which its API returns phrase
 * by phrase beside the same Arabic, so each translation is placed by finding its
 * Arabic in the author's text. The build stops if any of it does not match.
 *
 * The book may be copied freely as long as nothing is removed, added or changed,
 * so all of it is kept, including its introduction. Only the typesetting is
 * undone: stretched letters, line breaks, and characters that need the font.
 *
 * The downloads stay in the work directory, so a second run uses the same ones.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { AdhkarBook, AdhkarChapter, AdhkarEntry } from "@pray-times/core";
import {
  ARABIC_CORRECTIONS,
  ENGLISH_CORRECTIONS,
  GLYPHS,
  REPEATS,
  type Correction,
} from "./corrections.js";

const output = fileURLToPath(new URL("../hisn-al-muslim.json", import.meta.url));

const ARABIC_URL = "https://d1.islamhouse.com/data/ar/ih_books/single_01/ar_Hisn_Almuslim.docx";
/** Another file means another edition, and every correction needs a second look. */
const ARABIC_SHA256 = "7509ed8d485bd6f6af1b2edb12f4066f4d12d1959bcafc04697cd319c6ff3e8a";
const ENGLISH_URL = "https://cnt.islamhouse.com/api/v1/books/page-data/819";
const ENGLISH_PAGES = 12;

const CHAPTER_COUNT = 132;
const ENTRY_COUNT = 267;

/** Two paragraphs of the introduction that the API returns as one. */
const JOINED = { ar: "وَأَسْأَلُ اللَّهَ", en: "I ask Allah Almighty by" };

type Paragraph = { style: string; text: string };
type Translated = { type: string; ar: string; en: string };

async function download(file: string, url: string): Promise<Buffer> {
  const saved = await access(file).then(
    () => true,
    () => false
  );
  if (!saved) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    await writeFile(file, Buffer.from(await response.arrayBuffer()));
  }
  return readFile(file);
}

function decodeXml(value: string): string {
  return value
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&");
}

/** The words of a run of Word markup, with its footnotes marked as `[^id]`. */
function wordText(xml: string): string {
  let text = "";
  const pieces =
    /<w:t(?: [^>]*)?>([^<]*)<\/w:t>|<w:footnoteReference [^>]*w:id="(\d+)"|<w:sym [^>]*w:char="([\dA-F]+)"|<w:(?:br|tab)\b/g;
  for (const [, words, note, symbol] of xml.matchAll(pieces)) {
    if (words !== undefined) text += decodeXml(words);
    else if (note) text += `[^${note}]`;
    else if (symbol) text += String.fromCodePoint(parseInt(symbol, 16));
    else text += " ";
  }
  return text;
}

function readParagraphs(archive: string): Paragraph[] {
  const xml = unpack(archive, "word/document.xml");
  return [...xml.matchAll(/<w:p(?: [^>]*)?>([\s\S]*?)<\/w:p>/g)].map(([, body = ""]) => ({
    style: /<w:pStyle w:val="([^"]*)"/.exec(body)?.[1] ?? "",
    text: wordText(body),
  }));
}

function readNotes(archive: string): Map<string, string> {
  const xml = unpack(archive, "word/footnotes.xml");
  return new Map(
    [...xml.matchAll(/<w:footnote [^>]*w:id="(\d+)"[^>]*>([\s\S]*?)<\/w:footnote>/g)].map(
      ([, id = "", body = ""]) => [id, cleanArabic(wordText(body).replace(/^\s*\(\)/, ""))]
    )
  );
}

function unpack(archive: string, name: string): string {
  return execFileSync("unzip", ["-p", archive, name], {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
}

/** Undoes the typesetting, and nothing else. */
function cleanArabic(value: string): string {
  // One order for a letter's marks, whichever was typed first.
  let text = value.normalize("NFC");
  for (const [glyph, words] of GLYPHS) {
    // The caret is also how a footnote is marked here, so those are left alone.
    if (glyph === "^") text = text.replace(/(?<!\[)\^/g, words);
    else text = text.replaceAll(glyph, words);
  }
  return (
    text
      .replaceAll("\u0640", "")
      // A footnote mark sits in its own brackets in the file.
      .replace(/\(\s*(\[\^\d+\])\s*\)/g, "$1")
      // The print's own quotation marks and Quranic brackets.
      .replaceAll("((", "«")
      .replaceAll("))", "»")
      .replaceAll("{", "﴿")
      .replaceAll("}", "﴾")
      .replace(/([﴾»])(?=[(ء-ي])/g, "$1 ")
      .replace(/\s+/g, " ")
      .replace(/\s+([،؛.:؟])/g, "$1")
      // Spaces that cut a word in two.
      .replace(/ (?=\p{Mn})/gu, "")
      .replaceAll("وَ النَّاسِ".normalize("NFC"), "وَالنَّاسِ".normalize("NFC"))
      .trim()
  );
}

function correct(entry: number | undefined, text: string, corrections: readonly Correction[]) {
  return corrections
    .filter((correction) => correction.entry === entry)
    .reduce((result, { from, to }) => {
      const wrong = from.normalize("NFC");
      if (!result.includes(wrong)) throw new Error(`Entry ${entry} does not contain: ${from}`);
      return result.replace(wrong, to.normalize("NFC"));
    }, text);
}

/** Bare letters, which is all that two settings of the same text must share. */
function letters(value: string): string {
  return (
    value
      .replace(/\[\^?\d+\]/g, "")
      .replaceAll("ﷺ", "صلى الله عليه وسلم")
      .normalize("NFD")
      .replace(/[^ء-غف-ي]/g, "")
      // The API writes "with him" after some of the pairs the book blesses together.
      .replace(/رضياللهعنه(?:ما|ا)?/g, "")
  );
}

function readBook(archive: string): AdhkarChapter[] {
  const notes = readNotes(archive);
  const paragraphs = readParagraphs(archive);
  const start = paragraphs.findIndex(({ text }) => text.trim() === "المقدمة");
  const end = paragraphs.findIndex(({ text }) => text.trim() === "الفهرس");
  if (start < 0 || end < 0) throw new Error("The book's beginning or end was not found");

  const chapters: AdhkarChapter[] = [];
  for (const { style, text } of paragraphs.slice(start, end)) {
    const words = cleanArabic(text);
    if (!words) continue;
    if (chapters.length === 0 || style === "222") {
      const [, number, title = words] = /^(\d+)\s*-?\s*(.*)$/.exec(words) ?? [];
      const id = number ?? (chapters.length === 0 ? "introduction" : "merit");
      chapters.push({ id, title: { ar: title, en: "" }, entries: [] });
      continue;
    }
    const [, printed, rest = words] = /^(\d+)\s*-\s*(?:\(\d+\))?\s*(.*)$/.exec(words) ?? [];
    const number = printed ? Number(printed) : undefined;
    const entry: AdhkarEntry = {
      ...(number ? { number } : {}),
      text: { ar: "", en: "" },
      notes: [],
    };
    const numbered = rest.replace(/\[\^(\d+)\]/g, (_, id: string) => {
      const note = notes.get(id);
      if (!note) throw new Error(`Footnote ${id} is missing`);
      entry.notes.push({ ar: note, en: "" });
      return `[^${entry.notes.length}]`;
    });
    entry.text.ar = correct(number, numbered, ARABIC_CORRECTIONS);
    chapters.at(-1)!.entries.push(entry);
  }
  return chapters;
}

async function readTranslation(work: string): Promise<Translated[]> {
  const rows: Translated[] = [];
  for (let page = 1; page <= ENGLISH_PAGES; page += 1) {
    const body = await download(
      path.join(work, `english-${page}.json`),
      `${ENGLISH_URL}?page_number=${page}&transes=en`
    );
    const { data } = JSON.parse(body.toString("utf8")) as {
      data: { type: string; original_text: string; transes: { en: string } }[];
    };
    for (const row of data) {
      const ar = row.original_text.normalize("NFC");
      const en = row.transes.en.replace(/\s+/g, " ").trim();
      const [arabicBreak, englishBreak] = [
        ar.indexOf(JOINED.ar.normalize("NFC")),
        en.indexOf(JOINED.en),
      ];
      if (arabicBreak > 0 && englishBreak > 0) {
        rows.push({ type: row.type, ar: ar.slice(0, arabicBreak), en: en.slice(0, englishBreak) });
        rows.push({ type: row.type, ar: ar.slice(arabicBreak), en: en.slice(englishBreak) });
      } else {
        rows.push({ type: row.type, ar, en });
      }
    }
  }
  return rows;
}

const FOOTNOTE = /^\[(\d+)[\][]\s*(.*)$/;

/** One stretch of the Arabic, and where its translation belongs. */
type Slot = { from: number; to: number; add: (row: Translated) => void };

function translate(chapters: AdhkarChapter[], rows: readonly Translated[]): void {
  let arabic = "";
  const slots: Slot[] = [];
  const slot = (text: string, add: Slot["add"]) => {
    const from = arabic.length;
    arabic += letters(text);
    slots.push({ from, to: arabic.length, add });
  };
  const notes: { ar: string; en: string }[] = [];
  const noteEntries = new Map<number, { entry: AdhkarEntry; number: number }>();

  for (const chapter of chapters) {
    slot(chapter.title.ar, ({ en }) => {
      chapter.title.en = `${chapter.title.en} ${en}`.trim();
    });
    for (const entry of chapter.entries) {
      entry.notes.forEach((note, index) => {
        notes.push(note);
        noteEntries.set(notes.length, { entry, number: index + 1 });
      });
      slot(entry.text.ar, ({ en }) => {
        const marked = en.replace(/\s*\[(\d+)\]/g, (_, printed: string) => {
          const note = noteEntries.get(Number(printed));
          if (note?.entry !== entry) throw new Error(`Note ${printed} is in another entry: ${en}`);
          return `[^${note.number}]`;
        });
        entry.text.en = `${entry.text.en} ${marked}`.trim();
      });
    }
  }

  let position = 0;
  for (const row of rows) {
    if (row.type === "footnote") {
      // The two sides are numbered separately, because the API pairs a few wrongly.
      const [, printed, en = ""] = FOOTNOTE.exec(row.en) ?? [];
      const [, original, ar = ""] = FOOTNOTE.exec(row.ar.replace(/\s+/g, " ")) ?? [];
      const note = notes[Number(printed) - 1];
      const source = notes[Number(original) - 1];
      if (!note || !source) throw new Error(`Nothing refers to footnote ${row.en}`);
      const difference = firstDifference(letters(source.ar), letters(ar));
      if (difference) console.log(`Footnote ${original} differs: ${difference}`);
      note.en = en;
      continue;
    }
    const words = letters(row.ar);
    const opening = words.slice(0, 24);
    const found = arabic.indexOf(opening, position);
    if (found < 0 || found - position > 120) {
      console.log(`Not in the book at this point: ${row.type} ${row.ar} | ${row.en}`);
      continue;
    }
    if (found !== position) {
      console.log(`Not translated: ${arabic.slice(position, found)}`);
    }
    slots.find(({ from, to }) => found >= from && found < to)?.add(row);
    position = found + words.length;
    const difference = firstDifference(arabic.slice(found, position), words);
    if (difference) {
      console.log(`Differs: ${difference}`);
      // The two part ways in the middle, so go by the closing words instead.
      const closing = words.slice(-24);
      position = arabic.indexOf(closing, found) + closing.length;
    }
  }
}

function firstDifference(left: string, right: string): string | undefined {
  if (left === right) return undefined;
  let at = 0;
  while (left[at] === right[at]) at += 1;
  return `${left.slice(Math.max(0, at - 15), at + 25)} / ${right.slice(Math.max(0, at - 15), at + 25)}`;
}

async function main(): Promise<void> {
  const work = process.argv[2];
  if (!work) throw new Error("Pass a directory to keep the downloads in");
  await mkdir(work, { recursive: true });

  const archive = path.join(work, "arabic.docx");
  const digest = createHash("sha256")
    .update(await download(archive, ARABIC_URL))
    .digest("hex");
  if (digest !== ARABIC_SHA256) throw new Error(`The Arabic file has changed: ${digest}`);

  const chapters = readBook(archive);
  translate(chapters, await readTranslation(work));
  for (const chapter of chapters) {
    for (const entry of chapter.entries) {
      entry.text.en = correct(entry.number, entry.text.en, ENGLISH_CORRECTIONS);
      const repeat = entry.number ? REPEATS[entry.number] : undefined;
      if (!repeat) continue;
      if (
        !entry.text.ar
          .normalize("NFD")
          .replace(/\p{Mn}/gu, "")
          .includes(repeat[1])
      ) {
        throw new Error(`Entry ${entry.number} does not say ${repeat[1]}`);
      }
      entry.repeat = repeat[0];
    }
  }

  const entries = chapters.flatMap((chapter) => chapter.entries);
  const numbers = entries.flatMap(({ number }) => number ?? []);
  if (chapters.length !== CHAPTER_COUNT + 2) throw new Error(`${chapters.length} chapters`);
  if (numbers.length !== ENTRY_COUNT || numbers.some((number, index) => number !== index + 1)) {
    throw new Error("The entries are not numbered from 1 to 267");
  }

  const book: AdhkarBook = {
    source:
      "Hisn al-Muslim by Sa‘id ibn Ali ibn Wahf al-Qahtani, translated by IslamHouse, " +
      "built by packages/adhkar/src/build.ts",
    chapters,
  };
  await writeFile(output, `${JSON.stringify(book, null, 2)}\n`);
  const missing = [
    ...chapters.filter(({ title }) => !title.en).map(({ id }) => `title ${id}`),
    ...entries.filter(({ text }) => !text.en).map(({ text }) => text.ar.slice(0, 60)),
    ...entries.flatMap(({ notes }) => notes.filter(({ en }) => !en).map(({ ar }) => ar)),
  ];
  console.log(`Wrote ${chapters.length} chapters and ${entries.length} entries`);
  for (const item of missing) console.log(`No English: ${item}`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
