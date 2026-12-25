import { useEffect, useMemo, useState } from "react";
import { queryOptions, useQueries, useQuery, type UseQueryResult } from "@tanstack/react-query";
import {
  ProviderError,
  VerificationError,
  addDaysToLocalDate,
  addMonthsToYearMonth,
  fetchAyah,
  localDateFor,
  localYearMonth,
  parsePrayerDay,
  prayerMethodForCity,
  ramadanMonthsFor,
  randomAyahNumber,
  searchPlaces,
  type City,
  type PrayerDay,
  type RamadanStart,
  type YearMonth,
} from "@pray-times/core";
import { extractUpcomingDays } from "./calendar-store";
import { collectMonths, ramadanStateFor } from "./ramadan";
import { loadPrayerMonth } from "./repository";

function cityAnchor(city: City) {
  return [
    city.id,
    city.latitude,
    city.longitude,
    city.timeZone,
    prayerMethodForCity(city).id,
  ] as const;
}

function ensurePrayerMonth(days: PrayerDay[]): PrayerDay[] {
  const verified: PrayerDay[] = [];
  for (const day of days) {
    const parsed = parsePrayerDay(day);
    if (!parsed) throw new Error("A saved prayer day is invalid");
    verified.push(parsed);
  }
  return verified;
}

function prayerMonthQuery(city: City, { year, month }: YearMonth) {
  return queryOptions({
    queryKey: ["prayer-month", ...cityAnchor(city), year, month] as const,
    queryFn: () => loadPrayerMonth(city, year, month),
    select: ensurePrayerMonth,
    staleTime: 6 * 60 * 60_000,
    meta: { persist: true },
  });
}

export function usePrayerDays(city: City, now: Date) {
  const todayDate = localDateFor(city.timeZone, now);
  const tomorrowDate = addDaysToLocalDate(todayDate, 1);
  const currentYM = localYearMonth(todayDate);
  const tomorrowYM = localYearMonth(tomorrowDate);
  const nextYM = addMonthsToYearMonth(currentYM.year, currentYM.month, 1);
  // Until Fajr the night under way began yesterday, which on the first of a
  // month is in the one before.
  const yesterdayDate = addDaysToLocalDate(todayDate, -1);
  const yesterdayYM = localYearMonth(yesterdayDate);
  const yearMonths =
    yesterdayYM.month === currentYM.month ? [currentYM, nextYM] : [currentYM, nextYM, yesterdayYM];

  const [currentMonth, nextMonth, previousMonth] = useQueries({
    queries: yearMonths.map((yearMonth) => prayerMonthQuery(city, yearMonth)),
  });

  const upcomingDays = useMemo(
    () => extractUpcomingDays([currentMonth?.data, nextMonth?.data], todayDate),
    [currentMonth?.data, nextMonth?.data, todayDate]
  );

  const todayData = useMemo(
    () => upcomingDays.find((day) => day.requestedDate === todayDate),
    [upcomingDays, todayDate]
  );
  const tomorrowData = useMemo(
    () => upcomingDays.find((day) => day.requestedDate === tomorrowDate),
    [upcomingDays, tomorrowDate]
  );

  const yesterday = useMemo(
    () => (previousMonth ?? currentMonth)?.data?.find((day) => day.requestedDate === yesterdayDate),
    [currentMonth, previousMonth, yesterdayDate]
  );

  const tomorrowSource =
    tomorrowYM.year === currentYM.year && tomorrowYM.month === currentYM.month
      ? currentMonth!
      : nextMonth!;

  const today = {
    data: todayData,
    isPending: currentMonth!.isPending && !todayData,
    isPaused: currentMonth!.isPaused,
    isFetching: currentMonth!.isFetching,
    isError: currentMonth!.isError && !todayData,
    error: currentMonth!.error,
    refetch: currentMonth!.refetch,
  };

  const tomorrow = {
    data: tomorrowData,
    isPending: tomorrowSource.isPending && !tomorrowData,
    isFetching: tomorrowSource.isFetching,
    isError: tomorrowSource.isError && !tomorrowData,
    error: tomorrowSource.error,
    refetch: tomorrowSource.refetch,
  };

  return { yesterday, today, tomorrow, upcomingDays, todayDate, tomorrowDate };
}

function combineMonths(results: UseQueryResult<PrayerDay[]>[]) {
  return {
    ...collectMonths(results),
    refetch: () => Promise.all(results.map((result) => result.refetch())),
  };
}

/**
 * The timetable for the Ramadan nearest `today`.
 *
 * The months go through the same query as the daily times, so opening this ahead
 * of Ramadan fills the cache those screens will read, and it works offline after.
 */
export function useRamadanTimetable(
  city: City,
  today: PrayerDay | undefined,
  start: RamadanStart | undefined
) {
  const months = useMemo(() => (today && ramadanMonthsFor(today)) ?? [], [today]);
  const { days, isLoading, hasEveryMonth, refetch } = useQueries({
    queries: months.map((yearMonth) => prayerMonthQuery(city, yearMonth)),
    combine: combineMonths,
  });
  const state = useMemo(
    () => ramadanStateFor({ days, isLoading, hasEveryMonth }, start),
    [days, hasEveryMonth, isLoading, start]
  );

  return { state, refetch };
}

export function useAyah(number: number) {
  return useQuery({
    queryKey: ["ayah", number],
    queryFn: () => fetchAyah({ number }),
    staleTime: Infinity,
  });
}

export function useFreshAyahNumber(): [number, () => void] {
  const [number, setNumber] = useState(() => randomAyahNumber());
  return [number, () => setNumber(randomAyahNumber())];
}

function useDebouncedValue(value: string, delay = 300): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [delay, value]);
  return debounced;
}

export function usePlaceSearch(query: string) {
  const debounced = useDebouncedValue(query.trim());
  return useQuery({
    queryKey: ["place-search", debounced],
    queryFn: () => searchPlaces(debounced, { limit: 6 }),
    enabled: debounced.length >= 2,
    staleTime: 5 * 60_000,
    retry: (failureCount, error) =>
      error instanceof VerificationError
        ? false
        : error instanceof ProviderError
          ? error.retryable && failureCount < 1
          : failureCount < 1,
  });
}
