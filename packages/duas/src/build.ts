/**
 * Regenerates dua-list.json and texts/ from duas.pro.
 *
 *   node --import tsx packages/duas/src/build.ts <work directory>
 *
 * The site gave permission to use its texts. The apps ship them, so reading one
 * contacts no one and works without a connection. The recordings are streamed
 * from duas.pro, so only their addresses and timings are here.
 *
 * The words are duas.pro's, except in the few lines of approved-lines.ts. A slip
 * in the typing is for duas.pro to correct, and a rebuild then brings it here.
 * How the words look is up to the apps. The build stops if duas.pro adds or drops a dua, or if a line has
 * only one of the two languages.
 *
 * The downloads stay in the work directory, so a second run uses the same ones.
 * Each download counts as a view on duas.pro, which is one more reason to keep them.
 */
import { access, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  arabicNumerals,
  type Dua,
  type DuaGroup,
  type DuaLine,
  type DuaRecitation,
} from "@pray-times/core";
import { APPROVED_LINES } from "./approved-lines.js";
import { RECITER_NAMES, TITLES } from "./titles.js";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const API_URL = "https://dhreftlcbkiqbsprhjqh.supabase.co/functions/v1";
const SOURCE = "duas.pro, used with permission, built by packages/duas/src/build.ts";

type SourceLine = {
  line_number: number;
  type?: string;
  repetitions_number?: number;
  translations: { language: string; text: string; section_title: string | null }[];
};

async function download(file: string, url: string): Promise<string> {
  const saved = await access(file).then(
    () => true,
    () => false
  );
  if (!saved) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`${url} answered ${response.status}`);
    await writeFile(file, await response.text());
  }
  return readFile(file, "utf8");
}

/** What duas.pro puts in place of the Arabic of an instruction it has only in English. */
const NO_ARABIC = "*";

/**
 * Where a heading is missing: duas.pro files the eighth section of Jawshan Kabir
 * under the seventh, though the refrain that ends every section stands between.
 */
const SECTION_STARTS: Readonly<Record<string, Readonly<Record<number, number>>>> = {
  "dua-jawshan-kabir": { 56: 8 },
};

/** A heading, from "Section 12: To seek help". The site has these in English only. */
function sectionFrom(id: string, line: number, title: string) {
  const unnamed = SECTION_STARTS[id]?.[line];
  const number = unnamed ?? Number(/^Section (\d+):/.exec(title)?.[1]);
  if (!number) throw new Error(`Not a numbered section: ${title}`);
  return {
    number,
    ar: `الفصل ${arabicNumerals(number)}`,
    en: unnamed ? `Section ${number}` : title.trim(),
  };
}

function approvedText(id: string, number: number, text: string): string {
  const line = APPROVED_LINES.find((item) => item.id === id && item.line === number);
  if (!line) return text;
  if (line.source !== text) {
    throw new Error(`duas.pro changed ${id} ${number}, so approved-lines.ts may not need it`);
  }
  return line.approved;
}

function readLines(id: string, source: readonly SourceLine[]): DuaLine[] {
  let current = 0;
  return source.map((line, index) => {
    const number = line.line_number;
    if (number !== index + 1) throw new Error(`${id} has no line ${index + 1}`);
    const arabic = line.translations.find(({ language }) => language === "ar");
    const english = line.translations.find(({ language }) => language === "en");
    if (!arabic?.text.trim() || !english?.text.trim()) {
      throw new Error(`${id} ${number} is not in both languages`);
    }

    const title = english.section_title;
    const section = title ? sectionFrom(id, number, title) : undefined;
    const begins = section !== undefined && section.number > current;
    if (begins) current = section.number;
    const repeat = line.repetitions_number;
    const isInstruction = line.type === "INSTRUCTION" || arabic.text === NO_ARABIC;
    return {
      ar: approvedText(id, number, arabic.text),
      en: english.text,
      ...(repeat && repeat > 1 ? { repeat } : {}),
      ...(isInstruction ? { isInstruction } : {}),
      ...(begins ? { section: { ar: section.ar, en: section.en } } : {}),
    };
  });
}

type SourceAudio = {
  audio_low_quality_url: string;
  duration_in_ms: number;
  reciter: { full_name_tl: string };
  startTimes: number[];
};

async function readRecitation(work: string, id: string, uuid: string, lines: number) {
  const { data } = JSON.parse(
    await download(path.join(work, `audio-${uuid}.json`), `${API_URL}/audios/${uuid}`)
  ) as { data: SourceAudio };
  const en = data.reciter.full_name_tl;
  const ar = RECITER_NAMES[en];
  if (!ar) throw new Error(`No Arabic name for the reciter ${en}`);
  const starts = data.startTimes;
  if (starts.length !== lines || starts.some((start) => start > data.duration_in_ms)) {
    throw new Error(`The timings of ${id} by ${en} do not fit its ${lines} lines`);
  }
  // 64 kbit/s: Jawshan Kabir is 84 minutes long, and may be heard on mobile data.
  const url = data.audio_low_quality_url.replace(/\?$/, "");
  return { id: uuid, reciter: { ar, en }, url, starts } satisfies DuaRecitation;
}

async function main(): Promise<void> {
  const work = process.argv[2];
  if (!work) throw new Error("Pass a directory to keep the downloads in");
  await mkdir(work, { recursive: true });

  const listing = JSON.parse(
    await download(path.join(work, "list.json"), `${API_URL}/duas?languages=ar,en&size=200`)
  ) as { data: { slug: string }[]; pagination: { totalCount: number } };
  const offered = new Set(listing.data.map(({ slug }) => slug));
  if (offered.size !== listing.pagination.totalCount) throw new Error("The list is not whole");

  const titles = Object.values(TITLES).flat();
  const named = new Set(titles.map(([slug]) => slug));
  const unnamed = [...offered].filter((slug) => !named.has(slug));
  const missing = [...named].filter((slug) => !offered.has(slug));
  if (unnamed.length || missing.length || named.size !== titles.length) {
    throw new Error(`No title for: ${unnamed.join()}. Not on duas.pro: ${missing.join()}`);
  }

  const duas: Dua[] = [];
  for (const [slug, , , id = slug] of titles) {
    const { data } = JSON.parse(
      await download(path.join(work, `${slug}.json`), `${API_URL}/duas/${slug}?languages=ar,en`)
    ) as { data: { slug: string; lines: SourceLine[]; recitations: { uuid: string }[] | null } };
    if (data.slug !== slug) throw new Error(`Asked for ${slug} and got ${data.slug}`);
    const recitations: DuaRecitation[] = [];
    for (const { uuid } of data.recitations ?? []) {
      recitations.push(await readRecitation(work, id, uuid, data.lines.length));
    }
    duas.push({
      source: SOURCE,
      id,
      lines: readLines(id, data.lines),
      ...(recitations.length > 0 ? { recitations } : {}),
    });
  }

  const groups = Object.entries(TITLES).map(([id, items]) => ({
    id: id as DuaGroup["id"],
    duas: items.map(([slug, ar, en, duaId = slug]) => ({
      id: duaId,
      title: { ar: arabicNumerals(ar), en },
      ...(duas.find((dua) => dua.id === duaId)?.recitations ? { isRecited: true } : {}),
    })),
  }));

  const write = (name: string, content: string) =>
    writeFile(path.join(packageRoot, name), `${content}\n`);
  await mkdir(path.join(packageRoot, "texts"), { recursive: true });
  for (const file of await readdir(path.join(packageRoot, "texts"))) {
    if (file.endsWith(".json")) await rm(path.join(packageRoot, "texts", file));
  }
  await write("dua-list.json", JSON.stringify(groups, null, 2));
  for (const dua of duas) await write(`texts/${dua.id}.json`, JSON.stringify(dua, null, 2));
  // Written out one by one, because neither bundler can follow a computed path into a package.
  await write(
    "texts/index.js",
    [
      "// Generated by packages/duas/src/build.ts",
      "export const loadDua = {",
      ...duas.map(({ id }) => `  "${id}": () => import("./${id}.json"),`),
      "};",
    ].join("\n")
  );
  const recordings = duas.flatMap(({ recitations = [] }) => recitations);
  console.log(
    `Wrote ${duas.length} duas, ${duas.flatMap(({ lines }) => lines).length} lines, ` +
      `${recordings.length} recordings`
  );
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
