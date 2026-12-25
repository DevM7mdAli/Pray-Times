/**
 * Regenerates surah-list.json and everything in surahs/.
 *
 *   node --import tsx packages/quran/src/build.ts <work directory>
 *
 * The Arabic is the Tanzil Project's Uthmani text, copied exactly: its terms
 * forbid any change, and require the notice that every generated file carries.
 * The English is the Rowwad Translation Center's, from QuranEnc.com, whose terms
 * also forbid changes. Only its footnote marks are respelled, from [1] to [^1],
 * so that they cannot be confused with a translator's own brackets.
 *
 * The downloads stay in the work directory, so a second run uses the same ones.
 */
import { createHash } from "node:crypto";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { QuranAyah, QuranBlock, QuranSurah, QuranSurahList } from "@pray-times/core";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));

const TEXT_URL =
  "https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=xml&agree=true" +
  "&marks=true&sajdah=true&rub=true&alef=true";
/**
 * Of the ayahs alone, because the notice above them changes with the year. A new
 * value means Tanzil corrected the text: read https://tanzil.net/updates/ first.
 */
const TEXT_SHA256 = "bbfdfac33875ab5867c8463ffedcf09a935f216ee6ab2e42ac6baee56155fd26";
const STRUCTURE_URL = "https://tanzil.net/res/text/metadata/quran-data.xml";
const TRANSLATION_VERSION = "1.0.22";
const TRANSLATION_URL = `https://quranenc.com/downloads/xml/english_rwwad_v${TRANSLATION_VERSION}-xml.1.xml`;

const SURAH_COUNT = 114;
const AYAH_COUNT = 6236;
const PAGE_COUNT = 604;
const JUZ_COUNT = 30;

/** Hamzas that Tanzil's list of names, which is not part of the text, has wrong. */
const NAME_CORRECTIONS: Readonly<Record<string, string>> = {
  ابراهيم: "إبراهيم",
  الانسان: "الإنسان",
  الإنفطار: "الانفطار",
  الإنشقاق: "الانشقاق",
};

type Start = { surah: number; ayah: number };

async function download(work: string, name: string, url: string): Promise<string> {
  const file = path.join(work, name);
  const saved = await access(file).then(
    () => true,
    () => false
  );
  if (!saved) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    await writeFile(file, Buffer.from(await response.arrayBuffer()));
  }
  return readFile(file, "utf8");
}

/** The attributes of every element with this name, in order. None of them needs unescaping. */
function elements(xml: string, name: string): Record<string, string>[] {
  return [...xml.matchAll(new RegExp(`<${name} ([^>]*?)/?>`, "g"))].map(([, attributes = ""]) => {
    if (attributes.includes("&")) throw new Error(`An escaped character in ${attributes}`);
    return Object.fromEntries(
      [...attributes.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key = "", value = ""]) => [
        key,
        value,
      ])
    );
  });
}

function required(attributes: Record<string, string>, key: string): string {
  const value = attributes[key];
  if (!value) throw new Error(`${key} is missing from ${JSON.stringify(attributes)}`);
  return value;
}

function readText(xml: string) {
  const surahs = [...xml.matchAll(/<sura [^>]*>([\s\S]*?)<\/sura>/g)].map(([, body = ""]) => {
    const ayahs = elements(body, "aya");
    return { basmala: ayahs[0]?.bismillah, ayahs: ayahs.map((ayah) => required(ayah, "text")) };
  });
  const digest = createHash("sha256").update(JSON.stringify(surahs)).digest("hex");
  if (digest !== TEXT_SHA256) throw new Error(`Tanzil's text has changed: ${digest}`);
  const notice = /<!--([\s\S]*?)-->/.exec(xml)?.[1];
  const version = /Version ([\d.]+)/.exec(notice ?? "")?.[1];
  if (!notice || !version) throw new Error("Tanzil's notice was not found");
  return { surahs, notice, version };
}

function readTranslation(xml: string): QuranAyah[][] {
  return [...xml.matchAll(/<sura number="\d+">([\s\S]*?)<\/sura>/g)].map(([, body = ""]) =>
    [...body.matchAll(/<aya number="(\d+)">([\s\S]*?)<\/aya>/g)].map(([, number, content = ""]) => {
      const field = (name: string) =>
        new RegExp(`<${name}>(?:<!\\[CDATA\\[([\\s\\S]*?)\\]\\]>)?</${name}>`).exec(content)?.[1] ??
        "";
      const notes = field("footnotes")
        .split(/(?:^|\n)\s*\[\d+\]/)
        .slice(1)
        .map((note) => note.trim());
      let marks = 0;
      const en = field("translation").replace(/\[(\d+)\]/g, (_, mark: string) => {
        marks += 1;
        if (Number(mark) !== marks)
          throw new Error(`Marks out of order in ayah ${number}: ${body}`);
        return `[^${mark}]`;
      });
      if (!en || marks !== notes.length) throw new Error(`Notes do not match: ${content}`);
      return { ar: "", en, ...(notes.length > 0 ? { notes } : {}) };
    })
  );
}

function starts(xml: string, name: string, count: number): Start[] {
  const found = elements(xml, name).map((element) => ({
    surah: Number(required(element, "sura")),
    ayah: Number(required(element, "aya")),
  }));
  if (found.length !== count) throw new Error(`${found.length} of ${count} ${name} starts`);
  return found;
}

const isAt = (start: Start, surah: number, ayah: number) =>
  start.surah === surah && start.ayah === ayah;

/** Splits a surah wherever a page or a juz begins. */
function blocksOf(surah: number, ayahCount: number, pages: Start[], juzs: Start[]): QuranBlock[] {
  const blocks: QuranBlock[] = [];
  for (let ayah = 1; ayah <= ayahCount; ayah += 1) {
    const juz = juzs.findIndex((start) => isAt(start, surah, ayah)) + 1;
    if (ayah > 1 && !juz && !pages.some((start) => isAt(start, surah, ayah))) continue;
    // The page is the last one to have started by this ayah.
    const page = pages.filter(
      (start) => start.surah < surah || (start.surah === surah && start.ayah <= ayah)
    ).length;
    blocks.push({ from: ayah, page, ...(juz ? { juz } : {}) });
  }
  return blocks;
}

async function main(): Promise<void> {
  const work = process.argv[2];
  if (!work) throw new Error("Pass a directory to keep the downloads in");
  await mkdir(work, { recursive: true });

  const text = readText(await download(work, "text.xml", TEXT_URL));
  const structure = await download(work, "structure.xml", STRUCTURE_URL);
  const translation = readTranslation(await download(work, "translation.xml", TRANSLATION_URL));
  const details = elements(structure, "sura");
  const pages = starts(structure, "page", PAGE_COUNT);
  const juzs = starts(structure, "juz", JUZ_COUNT);

  const notice = [
    text.notice.trim(),
    `English: Rowwad Translation Center, published by QuranEnc.com, version ${TRANSLATION_VERSION}.`,
    "It may be republished without changes, naming the publisher, QuranEnc.com and the version.",
    "Built by packages/quran/src/build.ts.",
  ].join("\n");

  const surahs = text.surahs.map(({ basmala, ayahs }, index): QuranSurah => {
    const number = index + 1;
    const translated = translation[index] ?? [];
    if (translated.length !== ayahs.length || Number(details[index]?.ayas) !== ayahs.length) {
      throw new Error(`The sources disagree on the length of surah ${number}`);
    }
    return {
      notice,
      number,
      ...(basmala ? { basmala } : {}),
      ayahs: translated.map((ayah, position) => ({ ...ayah, ar: ayahs[position]! })),
      blocks: blocksOf(number, ayahs.length, pages, juzs),
    };
  });
  const total = surahs.reduce((sum, { ayahs }) => sum + ayahs.length, 0);
  if (surahs.length !== SURAH_COUNT || total !== AYAH_COUNT) {
    throw new Error(`${surahs.length} surahs and ${total} ayahs`);
  }

  const list: QuranSurahList = {
    textVersion: text.version,
    translationVersion: TRANSLATION_VERSION,
    surahs: surahs.map(({ number, ayahs, blocks }, index) => {
      const surah = details[index]!;
      const name = required(surah, "name");
      return {
        number,
        name: NAME_CORRECTIONS[name] ?? name,
        transliteration: required(surah, "tname"),
        meaning: required(surah, "ename"),
        ayahCount: ayahs.length,
        revelation: required(surah, "type") === "Meccan" ? "meccan" : "medinan",
        page: blocks[0]!.page,
      };
    }),
  };

  const write = (name: string, content: string) =>
    writeFile(path.join(packageRoot, name), `${content}\n`);
  await write("surah-list.json", JSON.stringify(list, null, 2));
  for (const surah of surahs) {
    await write(`surahs/${surah.number}.json`, JSON.stringify(surah, null, 2));
  }
  // Written out one by one, because neither bundler can follow a computed path into a package.
  await write(
    "surahs/index.js",
    [
      "// Generated by packages/quran/src/build.ts",
      "export const loadSurah = [",
      ...surahs.map(({ number }) => `  () => import("./${number}.json"),`),
      "];",
    ].join("\n")
  );
  console.log(`Wrote ${surahs.length} surahs and ${total} ayahs`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
