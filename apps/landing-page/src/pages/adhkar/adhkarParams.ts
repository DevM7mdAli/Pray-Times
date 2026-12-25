import type { AdhkarBook, AdhkarChapter } from "@pray-times/core";

const CHAPTER_PARAM = "chapter";

/** Where a chapter is, from anywhere in the book. */
export function chapterLink(chapter: Pick<AdhkarChapter, "id">): string {
  return `?${CHAPTER_PARAM}=${chapter.id}`;
}

export type ChapterView = {
  chapter: AdhkarChapter;
  previous: AdhkarChapter | undefined;
  next: AdhkarChapter | undefined;
};

/** The chapter an address asks for, with its neighbours. An unknown one opens the contents. */
export function chapterFrom(book: AdhkarBook, params: URLSearchParams): ChapterView | undefined {
  const index = book.chapters.findIndex(({ id }) => id === params.get(CHAPTER_PARAM));
  const chapter = book.chapters[index];
  if (!chapter) return undefined;
  return { chapter, previous: book.chapters[index - 1], next: book.chapters[index + 1] };
}
