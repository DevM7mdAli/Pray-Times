import { useMemo, useState } from "react";
import { useQueries, useQuery, type UseQueryResult } from "@tanstack/react-query";
import {
  prayerMethodForCity,
  ramadanMonthsFor,
  ramadanTimetable,
  type City,
  type PrayerDay,
  type RamadanStart,
  type RamadanTimetable,
  type YearMonth,
} from "@pray-times/core";
import { useLocalDate } from "../../hooks/useLocalDate";
import { prayerDayQuery } from "../../queries/prayerDay";
import { prayerMonthQuery } from "../../queries/prayerMonth";
import { timetableStatus, type TimetableStatus } from "./timetableStatus";

function combineMonths(results: UseQueryResult<PrayerDay[]>[]) {
  return {
    days: results.flatMap((result) => result.data ?? []),
    requests: results.map(({ error, isFetching, isSuccess }) => ({
      error,
      isFetching,
      isSuccess,
    })),
    retry: () => {
      for (const result of results) if (result.isError) void result.refetch();
    },
  };
}

/**
 * The months that hold Ramadan, kept once found.
 *
 * At midnight today's date becomes a new request, and while it is pending, or
 * for as long as the reader is offline, the months already on screen are still
 * the right ones.
 */
function useRamadanMonths(city: City, day: PrayerDay | undefined): YearMonth[] | undefined {
  const place = [city.id, city.latitude, city.longitude, prayerMethodForCity(city).id].join(":");
  const found = useMemo(() => (day ? ramadanMonthsFor(day) : undefined), [day]);
  const [known, setKnown] = useState<{ place: string; months: YearMonth[] }>();
  if (found && (known?.place !== place || known.months !== found)) {
    setKnown({ place, months: found });
  }
  return found ?? (known?.place === place ? known.months : undefined);
}

export function useRamadanTimetable(
  city: City,
  start: RamadanStart | undefined,
  { persistDay }: { persistDay: boolean }
): {
  today: string;
  timetable: RamadanTimetable | undefined;
  status: TimetableStatus;
  retry: () => void;
} {
  const today = useLocalDate(city.timeZone);
  const day = useQuery(prayerDayQuery(city, today, { persist: persistDay }));
  const wanted = useRamadanMonths(city, day.data);
  const months = useQueries({
    queries: (wanted ?? []).map((month) => prayerMonthQuery(city, month)),
    combine: combineMonths,
  });

  // Core refuses a month with gaps, so half-loaded months give nothing here.
  const { hijriYear, shift } = start ?? {};
  const timetable = useMemo(
    () =>
      ramadanTimetable(
        months.days,
        hijriYear !== undefined && shift !== undefined ? { hijriYear, shift } : undefined
      ),
    [months.days, hijriYear, shift]
  );

  return {
    today,
    timetable,
    status: timetableStatus({
      hasTimetable: timetable !== undefined,
      day,
      months: wanted ? months.requests : undefined,
    }),
    retry: () => {
      if (!wanted) void day.refetch();
      months.retry();
    },
  };
}
