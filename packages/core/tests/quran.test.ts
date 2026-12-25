import assert from "node:assert/strict";
import test from "node:test";
import {
  findSurahs,
  quranBlockAyahs,
  quranBlockIndex,
  rememberQuranPlace,
  type QuranPlace,
  type QuranSurah,
  type QuranSurahInfo,
} from "../src/index.js";

const info = (
  number: number,
  name: string,
  transliteration: string,
  meaning: string
): QuranSurahInfo => ({
  number,
  name,
  transliteration,
  meaning,
  ayahCount: 1,
  revelation: "meccan",
  page: 1,
});
const surahs = [
  info(1, "الفاتحة", "Al-Faatiha", "The Opening"),
  info(18, "الكهف", "Al-Kahf", "The Cave"),
  info(118, "الأنعام", "Al-An'aam", "The Cattle"),
];
const found = (query: string) => findSurahs(surahs, query).map(({ number }) => number);

test("a surah is found by its number in either script, and only by the whole number", () => {
  assert.deepEqual(found("18"), [18]);
  assert.deepEqual(found("١٨"), [18]);
});

test("a surah is found by any of its names", () => {
  assert.deepEqual(found("سورة الكهف"), [18]);
  assert.deepEqual(found("الانعام"), [118]);
  assert.deepEqual(found("anaam"), [118]);
  assert.deepEqual(found("cave"), [18]);
  assert.deepEqual(found(""), [1, 18, 118]);
  assert.deepEqual(found("zzz"), []);
});

const surah: QuranSurah = {
  notice: "",
  number: 3,
  ayahs: ["a", "b", "c", "d", "e"].map((ar) => ({ ar, en: ar })),
  blocks: [
    { from: 1, page: 1 },
    { from: 3, page: 1, juz: 2 },
    { from: 5, page: 2 },
  ],
};

test("a block runs up to the next one", () => {
  const numbers = (index: number) => quranBlockAyahs(surah, index).map(({ number }) => number);
  assert.deepEqual([numbers(0), numbers(1), numbers(2)], [[1, 2], [3, 4], [5]]);
});

test("an ayah leads to its block, and an impossible one to the start", () => {
  assert.equal(quranBlockIndex(surah.blocks, 4), 1);
  assert.equal(quranBlockIndex(surah.blocks, 5), 2);
  assert.equal(quranBlockIndex(surah.blocks, 0), 0);
  assert.equal(quranBlockIndex(surah.blocks, Number.NaN), 0);
});

const place = (number: number, ayah = 1): QuranPlace => ({ surah: number, ayah, page: 1 });

test("reading on moves a surah's place and brings it to the front", () => {
  assert.deepEqual(rememberQuranPlace([place(18), place(2, 10)], place(2, 20)), [
    place(2, 20),
    place(18),
  ]);
});

test("the oldest place is dropped after three", () => {
  assert.deepEqual(rememberQuranPlace([place(1), place(2), place(3)], place(4)), [
    place(4),
    place(1),
    place(2),
  ]);
});

test("going on to the next surah replaces the finished one", () => {
  assert.deepEqual(rememberQuranPlace([place(2, 283), place(18)], place(3), 2), [
    place(3),
    place(18),
  ]);
});
