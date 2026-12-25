import {
  ramadanTimetable,
  type PrayerDay,
  type RamadanStart,
  type RamadanTimetable,
} from "@pray-times/core";

/** The part of a month's query that decides what the reader is shown. */
export type MonthResult = {
  data: PrayerDay[] | undefined;
  isPending: boolean;
  /** Waiting for a connection rather than for a reply. */
  isPaused: boolean;
};

export type RamadanMonths = { days: PrayerDay[]; isLoading: boolean; hasEveryMonth: boolean };

export type RamadanState =
  | { status: "ready"; timetable: RamadanTimetable }
  | { status: "loading" }
  /** Something did not arrive, so asking again may help. */
  | { status: "failed" }
  /** Everything arrived and the place still has no usable times; asking again will not help. */
  | { status: "no-usable-times" };

/** A query that is paused offline stays pending indefinitely, so it does not count as loading. */
export function isAwaitingReply(result: Pick<MonthResult, "isPending" | "isPaused">): boolean {
  return result.isPending && !result.isPaused;
}

export function collectMonths(results: readonly MonthResult[]): RamadanMonths {
  return {
    // Whatever arrived: the padded window can include a month Ramadan never
    // reaches, and core refuses the rest if a day it needs is missing.
    days: results.flatMap((result) => result.data ?? []),
    isLoading: results.some(isAwaitingReply),
    hasEveryMonth: results.length > 0 && results.every((result) => result.data !== undefined),
  };
}

export function ramadanStateFor(months: RamadanMonths, start?: RamadanStart): RamadanState {
  const timetable = ramadanTimetable(months.days, start);
  if (timetable) return { status: "ready", timetable };
  if (months.isLoading) return { status: "loading" };
  return { status: months.hasEveryMonth ? "no-usable-times" : "failed" };
}
