import assert from "node:assert/strict";
import test from "node:test";
import type { QuranSurahInfo } from "@pray-times/core";
import { placeFrom, surahLink } from "../src/pages/quran/quranParams.js";

const surahs: QuranSurahInfo[] = [1, 2].map((number) => ({
  number,
  name: "",
  transliteration: "",
  meaning: "",
  ayahCount: number * 7,
  revelation: "meccan",
  page: number,
}));
const open = (search: string) => {
  const place = placeFrom(surahs, new URLSearchParams(search));
  return place && [place.surah.number, place.ayah];
};

test("a link opens the place it was made for", () => {
  assert.deepEqual(open(surahLink({ surah: 2, ayah: 9 })), [2, 9]);
  assert.deepEqual(open(surahLink({ surah: 2 })), [2, 1]);
});

test("an ayah the surah lacks opens its start", () => {
  for (const ayah of ["15", "0", "-1", "1.5", "x"]) {
    assert.deepEqual(open(`surah=2&ayah=${ayah}`), [2, 1]);
  }
});

test("no surah, or an unknown one, opens the list", () => {
  assert.equal(open(""), undefined);
  assert.equal(open("surah=115"), undefined);
});
