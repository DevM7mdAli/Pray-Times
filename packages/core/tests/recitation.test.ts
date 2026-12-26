import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  BASMALA,
  DEFAULT_RECITER,
  RECITERS,
  recitationStart,
  recitationUrl,
  reciterById,
  type QuranSurahList,
} from "../src/index.ts";

const list = new URL("../../quran/surah-list.json", import.meta.url);
const { surahs } = JSON.parse(await readFile(list, "utf8")) as QuranSurahList;

const numberOf = (surah: number, ayah: number) =>
  /\/(\d+)\.mp3$/.exec(recitationUrl(DEFAULT_RECITER, surahs, surah, ayah))?.[1];

test("an ayah's recording is numbered through the whole Quran", () => {
  assert.equal(numberOf(1, 1), "1");
  assert.equal(numberOf(2, 1), "8");
  assert.equal(numberOf(2, 255), "262");
  assert.equal(numberOf(114, 6), "6236");
  assert.equal(numberOf(2, BASMALA), "1");
});

test("the basmala opens every surah but the two that do without it", () => {
  assert.equal(recitationStart(2, 1, DEFAULT_RECITER), BASMALA);
  assert.equal(recitationStart(1, 1, DEFAULT_RECITER), 1, "it is Al-Fatihah's first ayah");
  assert.equal(recitationStart(9, 1, DEFAULT_RECITER), 1, "At-Tawbah has none");
  assert.equal(recitationStart(2, 5, DEFAULT_RECITER), 5);
});

test("a reciter whose recording already has the basmala does not say it twice", () => {
  assert.equal(recitationStart(2, 1, reciterById("ar.parhizgar")), 1);
});

test("a reciter who is no longer offered gives way to the default", () => {
  assert.equal(reciterById("ar.husary").id, "ar.husary");
  assert.equal(reciterById("gone"), DEFAULT_RECITER);
  assert.equal(reciterById(undefined), DEFAULT_RECITER);
  assert.equal(new Set(RECITERS.map(({ id }) => id)).size, RECITERS.length);
});
