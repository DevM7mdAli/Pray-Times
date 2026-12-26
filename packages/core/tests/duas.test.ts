import assert from "node:assert/strict";
import test from "node:test";
import {
  duaLineAt,
  duaLineStart,
  findDuas,
  type DuaGroup,
  type DuaRecitation,
} from "../src/index.ts";

const groups: DuaGroup[] = [
  {
    id: "duas",
    duas: [
      { id: "dua-kumayl", title: { ar: "دعاء كميل", en: "Dua Kumayl" } },
      { id: "dua-aahad", title: { ar: "دعاء العهد", en: "Dua al-Ahd" } },
    ],
  },
  { id: "ziyarat", duas: [{ id: "ziyarat-ashura", title: { ar: "زيارة عاشوراء", en: "Ashura" } }] },
];
const found = (query: string) =>
  findDuas(groups, query).map(({ id, duas }) => [id, duas.map((dua) => dua.id)]);

test("a search keeps the groups that have a match, in either language", () => {
  assert.deepEqual(found("kumayl"), [["duas", ["dua-kumayl"]]]);
  assert.deepEqual(found("زياره"), [["ziyarat", ["ziyarat-ashura"]]]);
  assert.deepEqual(found("aahad"), [["duas", ["dua-aahad"]]]);
  assert.deepEqual(found("xyz"), []);
});

test("an empty search keeps everything", () => {
  assert.equal(found("").length, 2);
});

const recitation = (starts: number[]): DuaRecitation => ({
  id: "a",
  reciter: { ar: "أ", en: "A" },
  url: "",
  starts,
});

test("a recording sent to a line is on that line, even when it lands a moment early", () => {
  const recording = recitation([0, 4455, 4705, 11167]);
  for (const line of [0, 1, 2, 3]) {
    assert.equal(duaLineAt(recording, duaLineStart(recording, line)), line);
  }
  assert.equal(duaLineAt(recording, 11.1), 3);
  assert.equal(duaLineAt(recording, 9), 2);
  assert.equal(duaLineAt(recording, 600), 3);
});

test("a first line that is timed after the second still comes first", () => {
  const recording = recitation([8178, 2072, 9000]);
  assert.equal(duaLineStart(recording, 0), 0);
  assert.equal(duaLineAt(recording, 0), 0);
  assert.equal(duaLineAt(recording, 9), 2);
});
