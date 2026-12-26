import type { Dua } from "@pray-times/core";

/** One loader per dua, by its id in dua-list.json. */
export declare const loadDua: Readonly<Record<string, () => Promise<{ default: Dua }>>>;
