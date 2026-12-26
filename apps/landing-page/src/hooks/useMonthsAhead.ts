import { useQueries } from "@tanstack/react-query";
import { addMonthsToYearMonth, localYearMonth, type City, type PrayerDay } from "@pray-times/core";
import { prayerMonthQuery } from "../queries/prayerMonth";

/**
 * This month and the next, because Hijri dates past today are only known from
 * verified days. Empty without a day to start from, while they load, or when
 * they cannot be fetched: the prayer times stand without them.
 */
export function useMonthsAhead(city: City, day: PrayerDay | undefined): PrayerDay[] {
  const month = day && localYearMonth(day.requestedDate);
  const months = month ? [month, addMonthsToYearMonth(month.year, month.month, 1)] : [];
  const results = useQueries({ queries: months.map((entry) => prayerMonthQuery(city, entry)) });
  return results.flatMap((result) => result.data ?? []);
}
