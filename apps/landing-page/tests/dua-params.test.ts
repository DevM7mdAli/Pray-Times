import assert from "node:assert/strict";
import test from "node:test";
import type { DuaGroup } from "@pray-times/core";
import { duaFrom, duaLink } from "../src/pages/duas/duaParams.js";

const info = (id: string) => ({ id, title: { ar: id, en: id } });
const groups: DuaGroup[] = [
  { id: "duas", duas: [info("a"), info("b")] },
  { id: "ziyarat", duas: [info("c")] },
];
const open = (search: string) => duaFrom(groups, new URLSearchParams(search));

test("a dua's link opens it between its neighbours, across the groups", () => {
  const view = open(duaLink({ id: "b" }));
  assert.equal(view?.info.id, "b");
  assert.equal(view?.previous?.id, "a");
  assert.equal(view?.next?.id, "c");
});

test("no dua, or one that is not there, opens the contents", () => {
  assert.equal(open("lang=en"), undefined);
  assert.equal(open("dua=d"), undefined);
  // A chapter of Hisn al-Muslim that someone shared.
  assert.equal(open("chapter=27"), undefined);
});
