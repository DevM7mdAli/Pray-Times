import assert from "node:assert/strict";
import test from "node:test";
import type { AdhkarBook } from "@pray-times/core";
import { chapterFrom } from "../src/pages/adhkar/adhkarParams.js";

const book: AdhkarBook = {
  source: "",
  chapters: ["introduction", "1", "2"].map((id) => ({
    id,
    title: { ar: id, en: id },
    entries: [],
  })),
};
const open = (search: string) => chapterFrom(book, new URLSearchParams(search));

test("an address opens its chapter between its neighbours", () => {
  const view = open("chapter=1&lang=ar");
  assert.equal(view?.chapter.id, "1");
  assert.equal(view?.previous?.id, "introduction");
  assert.equal(view?.next?.id, "2");
});

test("the book ends at its first and last chapters", () => {
  assert.equal(open("chapter=introduction")?.previous, undefined);
  assert.equal(open("chapter=2")?.next, undefined);
});

test("no chapter, or one the book lacks, opens the contents", () => {
  assert.equal(open("lang=en"), undefined);
  assert.equal(open("chapter=133"), undefined);
});
