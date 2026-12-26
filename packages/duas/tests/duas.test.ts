import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import { addDaysToLocalDate, duasForDate, type Dua, type DuaGroup } from "@pray-times/core";
import { APPROVED_LINES } from "../src/approved-lines.js";
import { loadDua } from "../texts/index.js";

const read = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`../${name}`, import.meta.url), "utf8"));
const groups = read("dua-list.json") as DuaGroup[];
const infos = groups.flatMap(({ duas }) => duas);
const duas = infos.map(({ id }) => read(`texts/${id}.json`) as Dua);
const dua = (id: string) => duas.find((candidate) => candidate.id === id)!;

test("every dua in the contents has its own text and loader, and no text is left over", () => {
  const ids = infos.map(({ id }) => id).sort();
  assert.equal(ids.length, 135);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(Object.keys(loadDua).sort(), ids);
  assert.deepEqual(
    readdirSync(new URL("../texts", import.meta.url))
      .filter((file) => file.endsWith(".json"))
      .map((file) => file.replace(".json", ""))
      .sort(),
    ids
  );
  for (const [index, { id }] of infos.entries()) assert.equal(duas[index]?.id, id);
});

test("the words are those of duas.pro, except in the approved lines", () => {
  const approved = (id: string, number: number) =>
    APPROVED_LINES.find((item) => item.id === id && item.line === number);
  const text = duas.map(({ id, lines }) => ({
    id,
    lines: lines.map(({ ar, en }, index) => [approved(id, index + 1)?.source ?? ar, en]),
  }));
  // Never update this to make the test pass: it changes only when duas.pro's own texts do.
  assert.equal(
    createHash("sha256").update(JSON.stringify(text)).digest("hex"),
    "41e9cf22a804394c9d72c5ae0d0300b72471b573c5b7c645fc639febb6874a20"
  );
});

test("exactly the approved lines are shown as they were approved", () => {
  assert.equal(APPROVED_LINES.length, 9);
  for (const { id, line, approved } of APPROVED_LINES) {
    assert.equal(dua(id).lines[line - 1]?.ar, approved);
  }
});

test("everything is in both languages", () => {
  for (const { id, title } of infos) assert.ok(title.ar && title.en, id);
  for (const { id, lines } of duas) {
    assert.ok(lines.length > 0, id);
    for (const { ar, en } of lines) assert.ok(ar.trim() && en.trim(), id);
  }
});

test("Jawshan Kabir has its hundred sections, in order", () => {
  const sections = dua("dua-jawshan-kabir").lines.flatMap(({ section }) => section ?? []);
  assert.equal(sections.length, 100);
  sections.forEach(({ en }, index) => assert.match(en, new RegExp(`^Section ${index + 1}(?::|$)`)));
});

test("what to do is told apart from what is recited, and what is repeated is counted", () => {
  const raising = dua("dua-amaal-quran").lines;
  assert.deepEqual(
    raising.flatMap(({ isInstruction }, index) => (isInstruction ? index + 1 : [])),
    [1, 5]
  );
  assert.equal(raising.filter(({ repeat }) => repeat === 10).length, 15);
  assert.equal(dua("dua-iftar").lines.filter(({ isInstruction }) => isInstruction).length, 3);
});

test("the duas of every weekday are there, under that day's name", () => {
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  names.forEach((name, index) => {
    // 3 January 2027 is a Sunday.
    const today = duasForDate(addDaysToLocalDate("03-01-2027", index)).map(
      (id) => infos.find((info) => info.id === id)?.title.en
    );
    assert.deepEqual(today, [
      `Dua for ${name}`,
      `Ziyarah for ${name}`,
      "Dua al-Ahd",
      "Dua al-Faraj (Allahumma kun li-waliyyik)",
    ]);
  });
});

test("each recording has a named reciter and a time for every line", () => {
  const recited = duas.filter(({ recitations }) => recitations);
  assert.equal(recited.length, 24);
  assert.deepEqual(
    recited.map(({ id }) => id),
    infos.filter(({ isRecited }) => isRecited).map(({ id }) => id)
  );
  const recordings = recited.flatMap(({ lines, recitations = [] }) =>
    recitations.map((recitation) => ({ ...recitation, lines: lines.length }))
  );
  assert.equal(recordings.length, 45);
  for (const { id, lines, reciter, starts, url } of recordings) {
    assert.equal(starts.length, lines, id);
    assert.ok(reciter.ar && reciter.en, id);
    assert.match(reciter.ar, /^[\u0621-\u064a ]+$/);
    assert.match(url, /^https:\/\/[^?]+\.mp3$/);
  }
});
