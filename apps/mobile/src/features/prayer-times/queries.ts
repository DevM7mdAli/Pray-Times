import { useEffect, useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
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
  randomAyahNumber,
  searchPlaces,
  type City,
  type PrayerDay,
} from "@pray-times/core";
import { extractUpcomingDays } from "./calendar-store";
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

export function usePrayerDays(city: City, now: Date) {
  const todayDate = localDateFor(city.timeZone, now);
  const tomorrowDate = addDaysToLocalDate(todayDate, 1);
  const currentYM = localYearMonth(todayDate);
  const tomorrowYM = localYearMonth(tomorrowDate);
  const nextYM = addMonthsToYearMonth(currentYM.year, currentYM.month, 1);
  const anchor = cityAnchor(city);

  const [currentMonth, nextMonth] = useQueries({
    queries: [currentYM, nextYM].map(({ year, month }) => ({
      queryKey: ["prayer-month", ...anchor, year, month] as const,
      queryFn: () => loadPrayerMonth(city, year, month),
      select: ensurePrayerMonth,
      staleTime: 6 * 60 * 60_000,
      meta: { persist: true },
    })),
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

  const tomorrowSource =
    tomorrowYM.year === currentYM.year && tomorrowYM.month === currentYM.month
      ? currentMonth!
      : nextMonth!;

  const today = {
    data: todayData,
    isPending: currentMonth!.isPending && !todayData,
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

  return { today, tomorrow, upcomingDays, todayDate, tomorrowDate };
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
