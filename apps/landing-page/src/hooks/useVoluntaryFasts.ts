import { useQueries } from "@tanstack/react-query";
import {
  addMonthsToYearMonth,
  isRamadan,
  localYearMonth,
  voluntaryFastsFor,
  type City,
  type PrayerDay,
  type VoluntaryFasts,
} from "@pray-times/core";
import { prayerMonthQuery } from "../queries/prayerMonth";

/**
 * The fasts ahead, read from this month and the next because Hijri dates past
 * today are only known from verified days. Undefined while they load or when
 * they cannot be fetched: the prayer times stand without them.
 */
export function useVoluntaryFasts(
  city: City,
  day: PrayerDay | undefined,
  now: Date
): VoluntaryFasts | undefined {
  const month = day && !isRamadan(day) ? localYearMonth(day.requestedDate) : undefined;
  const months = month ? [month, addMonthsToYearMonth(month.year, month.month, 1)] : [];
  const results = useQueries({ queries: months.map((entry) => prayerMonthQuery(city, entry)) });
  if (results.length === 0) return undefined;
  return voluntaryFastsFor(
    results.flatMap((result) => result.data ?? []),
    now
  );
}
