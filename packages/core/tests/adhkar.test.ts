import assert from "node:assert/strict";
import test from "node:test";
import { adhkarTextParts, findAdhkarChapters, type AdhkarChapter } from "../src/index.js";

const chapter = (id: string, ar: string, en: string): AdhkarChapter => ({
  id,
  title: { ar, en },
  entries: [],
});
const chapters = [
  chapter("28", "أَذْكَارُ النَّوْمِ", "Adhkār of sleep"),
  chapter("19", "دُعَاءُ السُّجُودِ", "Supplication of Sujūd (prostration)"),
  chapter("26", "دُعَاءُ صَلاَةِ الاسْتِخَارَةِ", "Supplication of Istikhārah prayer"),
];
const found = (query: string) => findAdhkarChapters(chapters, query).map(({ id }) => id);

test("a text splits at its footnote marks", () => {
  assert.deepEqual(adhkarTextParts("one[^1] two [3] three[^12]"), [
    { kind: "text", text: "one" },
    { kind: "note", number: 1 },
    { kind: "text", text: " two [3] three" },
    { kind: "note", number: 12 },
  ]);
});

test("a plain keyboard finds a vowelled Arabic title", () => {
  assert.deepEqual(found("اذكار النوم"), ["28"]);
  assert.deepEqual(found("صلاة الإستخاره"), ["26"]);
});

test("a title is found without its Latin accents, in either language", () => {
  assert.deepEqual(found("adhkar"), ["28"]);
  assert.deepEqual(found("SUJUD"), ["19"]);
});

test("every word must match, and no words means every chapter", () => {
  assert.deepEqual(found("supplication sleep"), []);
  assert.deepEqual(found("  "), ["28", "19", "26"]);
});
