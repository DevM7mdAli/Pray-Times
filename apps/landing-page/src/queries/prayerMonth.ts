import { queryOptions } from "@tanstack/react-query";
import { fetchPrayerMonth, prayerMethodForCity, type City, type YearMonth } from "@pray-times/core";

/** A verified Gregorian month. Its times do not change, so one fetch serves the visit. */
export function prayerMonthQuery(city: City, { year, month }: YearMonth) {
  return queryOptions({
    queryKey: [
      "prayer-month",
      city.id,
      city.latitude,
      city.longitude,
      city.timeZone,
      prayerMethodForCity(city).id,
      year,
      month,
    ],
    queryFn: () => fetchPrayerMonth(city, { year, month }),
    staleTime: 24 * 60 * 60_000,
  });
}
