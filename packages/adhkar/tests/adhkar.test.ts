import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DAILY_ADHKAR_CHAPTERS, adhkarTextParts, type AdhkarBook } from "@pray-times/core";

const { chapters } = JSON.parse(
  readFileSync(new URL("../hisn-al-muslim.json", import.meta.url), "utf8")
) as AdhkarBook;

const entries = chapters.flatMap((chapter) => chapter.entries);
const entry = (number: number) => entries.find((candidate) => candidate.number === number);
const bare = (value = "") => value.normalize("NFD").replace(/\p{Mn}/gu, "");

test("the book is whole", () => {
  assert.deepEqual(
    chapters.map(({ id }) => id),
    ["introduction", "merit", ...Array.from({ length: 132 }, (_, index) => String(index + 1))]
  );
  assert.deepEqual(
    entries.flatMap(({ number }) => number ?? []),
    Array.from({ length: 267 }, (_, index) => index + 1)
  );
  assert.equal(entries.flatMap(({ notes }) => notes).length, 314);
});

test("everything has both languages", () => {
  for (const { title } of chapters) assert.ok(title.ar && title.en, title.ar);
  for (const { text, notes } of entries) {
    assert.ok(text.ar && text.en, text.ar);
    for (const note of notes) assert.ok(note.ar && note.en, note.ar);
  }
});

test("each footnote is marked once in the Arabic, in order", () => {
  for (const { text, notes } of entries) {
    const marks = (value: string) =>
      adhkarTextParts(value).flatMap((part) => (part.kind === "note" ? part.number : []));
    assert.deepEqual(
      marks(text.ar),
      notes.map((_, index) => index + 1),
      text.ar
    );
    for (const mark of marks(text.en)) assert.ok(notes[mark - 1], text.en);
  }
});

test("nothing is left that needs the font of the original file", () => {
  const texts = [
    ...chapters.map(({ title }) => title),
    ...entries.flatMap(({ text, notes }) => [text, ...notes]),
  ];
  for (const { ar } of texts) {
    assert.match(ar, /^[\u0600-\u066fﷺ﴿﴾«»\s\d\-–/()[\]^*.,:!،؛؟]+$/, ar);
    assert.doesNotMatch(ar, /\u0640/, ar);
    assert.doesNotMatch(ar, /\s\p{Mn}|وَ النَّاسِ/u, ar);
  }
});

test("the opening of the night prayer has the two phrases its file lost", () => {
  const text = bare(entry(32)?.text.ar);
  assert.ok(text.includes(bare("[وما أنت أعلم به مني] [أنت المقدم")));
  assert.ok(text.includes(bare("[ولا حول ولا قوة إلا بالله]»")));
});

test("entries that are repeated whole carry the book's count", () => {
  const morning = chapters.find(({ id }) => id === "27");
  assert.deepEqual(
    morning?.entries.flatMap(({ number, repeat }) => (repeat ? [[number, repeat]] : [])),
    [
      [76, 3],
      [80, 4],
      [82, 3],
      [83, 7],
      [86, 3],
      [87, 3],
      [91, 100],
      [92, 10],
      [93, 100],
      [94, 3],
      [96, 100],
      [97, 3],
      [98, 10],
    ]
  );
  // Counts its three phrases separately, so one counter would be wrong.
  assert.equal(entry(106)?.repeat, undefined);
});

test("the daily chapters are the ones their names say", () => {
  assert.deepEqual(
    DAILY_ADHKAR_CHAPTERS.map((id) => chapters.find((chapter) => chapter.id === id)?.title.en),
    [
      "Adhkār for waking up from sleep",
      "Adhkār after making Taslīm and ending the prayer",
      "Morning and evening Adhkār",
      "Adhkār of sleep",
    ]
  );
});
