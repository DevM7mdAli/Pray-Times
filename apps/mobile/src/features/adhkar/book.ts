import type { AdhkarBook } from "@pray-times/core";

/**
 * The book ships inside the app, so it opens without a connection. It is read on
 * first use rather than imported, because the router loads every screen's file
 * when the app starts.
 */
export function adhkarBook(): AdhkarBook {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("@pray-times/adhkar/hisn-al-muslim.json") as AdhkarBook;
}
