import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import {
  footnotedParts,
  quranBlockAyahs,
  type QuranSurah,
  type QuranSurahList,
} from "@pray-times/core";

const read = (name: string) =>
  JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), "utf8")) as unknown;

const list = read("surah-list.json") as QuranSurahList;
const surahs = list.surahs.map(({ number }) => read(`surahs/${number}.json`) as QuranSurah);
const ayah = (surah: number, number: number) => surahs[surah - 1]?.ayahs[number - 1];

test("the Arabic is Tanzil's text, unchanged", () => {
  const text = surahs.map(({ basmala, ayahs }) => ({ basmala, ayahs: ayahs.map(({ ar }) => ar) }));
  // Never update this to make the test pass: it changes only when Tanzil's own text does.
  assert.equal(
    createHash("sha256").update(JSON.stringify(text)).digest("hex"),
    "bbfdfac33875ab5867c8463ffedcf09a935f216ee6ab2e42ac6baee56155fd26"
  );
});

test("every surah and ayah is there", () => {
  assert.equal(surahs.length, 114);
  assert.equal(readdirSync(new URL("../surahs/", import.meta.url)).length, 114 + 2);
  assert.equal(surahs.flatMap(({ ayahs }) => ayahs).length, 6236);
  for (const [index, { ayahCount, number }] of list.surahs.entries()) {
    assert.equal(number, index + 1);
    assert.equal(surahs[index]?.number, number);
    assert.equal(surahs[index]?.ayahs.length, ayahCount);
  }
});

test("the basmala stands apart, except where it is an ayah or absent", () => {
  assert.deepEqual(
    surahs.filter(({ basmala }) => !basmala).map(({ number }) => number),
    [1, 9]
  );
  assert.equal(ayah(1, 1)?.ar, surahs[1]?.basmala);
});

test("the notices the sources ask for are in every file", () => {
  for (const { notice } of surahs) {
    assert.match(notice, /Tanzil Quran Text \(Uthmani, Version [\d.]+\)/);
    assert.match(notice, /CHANGING IT IS NOT ALLOWED/);
    assert.ok(notice.includes(`QuranEnc.com, version ${list.translationVersion}`));
  }
});

test("each ayah is translated, and its marks match its notes", () => {
  for (const { ayahs, number } of surahs) {
    for (const { en, notes = [] } of ayahs) {
      assert.ok(en, `surah ${number}`);
      const marks = footnotedParts(en).flatMap((part) => (part.kind === "note" ? part.number : []));
      assert.deepEqual(
        marks,
        notes.map((_, index) => index + 1)
      );
      assert.ok(notes.every(Boolean));
    }
  }
});

test("the blocks cover each surah once, over 604 pages and 30 juz", () => {
  for (const surah of surahs) {
    const covered = surah.blocks.flatMap((_, index) =>
      quranBlockAyahs(surah, index).map(({ number }) => number)
    );
    assert.deepEqual(
      covered,
      surah.ayahs.map((_, index) => index + 1)
    );
  }
  const blocks = surahs.flatMap((surah) => surah.blocks);
  const pages = [...new Set(blocks.map(({ page }) => page))];
  assert.deepEqual(
    pages,
    Array.from({ length: 604 }, (_, index) => index + 1)
  );
  assert.deepEqual(
    blocks.flatMap(({ juz }) => juz ?? []),
    Array.from({ length: 30 }, (_, index) => index + 1)
  );
});

test("well-known places are where the Madinah mushaf has them", () => {
  const blockOf = (surah: number, number: number) =>
    surahs[surah - 1]?.blocks.filter(({ from }) => from <= number).at(-1);
  assert.equal(blockOf(2, 255)?.page, 42);
  assert.deepEqual(blockOf(3, 93), { from: 93, page: 62, juz: 4 });
  assert.equal(list.surahs[17]?.page, 293);
  assert.equal(list.surahs[66]?.page, 562);
  assert.equal(list.surahs[113]?.page, 604);
});
