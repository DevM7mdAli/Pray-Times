import { useQuery } from "@tanstack/react-query";
import {
  addDaysToLocalDate,
  fastingStatusFor,
  localDateFor,
  nextPrayerFor,
  nightTimesFor,
  prayerTimestamp,
  type City,
  type FastingStatus,
  type NextPrayer,
  type NightTimes,
  type PrayerDay,
} from "@pray-times/core";
import { useSelectedCity } from "../stores/preferences";
import { loadStatusFor, prayerDayQuery, type LoadStatus } from "../queries/prayerDay";
import { useNow } from "./useNow";

export type PrayerDays = {
  city: City;
  now: Date;
  day: PrayerDay | undefined;
  /** The prayer being counted down to, which may belong to tomorrow. */
  next: NextPrayer | undefined;
  nextDay: PrayerDay | undefined;
  fasting: FastingStatus | undefined;
  /** The night under way, or tonight once Fajr has passed. */
  night: NightTimes | undefined;
  status: LoadStatus;
  /** The day on screen is the saved copy, because it could not be fetched again. */
  refreshFailed: boolean;
  retry: () => void;
};

/**
 * Everything the dashboard derives from the selected place and the current
 * time. Tomorrow is fetched alongside today so the countdown can roll past Isha
 * without waiting on a request at the moment it matters.
 */
export function usePrayerDays(): PrayerDays {
  const city = useSelectedCity();
  const now = useNow();
  const localDate = localDateFor(city.timeZone, now);
  const tomorrowDate = localDate ? addDaysToLocalDate(localDate, 1) : "";

  const today = useQuery(prayerDayQuery(city, localDate));
  const tomorrow = useQuery(prayerDayQuery(city, tomorrowDate));

  const day = today.data;
  // Until Fajr the night under way began yesterday.
  const beforeFajr = day !== undefined && now.getTime() < prayerTimestamp(day, "Fajr");
  const yesterday = useQuery(
    prayerDayQuery(city, beforeFajr ? addDaysToLocalDate(localDate, -1) : "")
  );
  const todayNext = day ? nextPrayerFor(day, now) : undefined;
  // Tomorrow's prayer is shown only at its own time, never at an estimate.
  const next =
    day && todayNext?.isTomorrow
      ? tomorrow.data && nextPrayerFor(day, now, tomorrow.data)
      : todayNext;

  return {
    city,
    now,
    day,
    next,
    nextDay: todayNext?.isTomorrow ? tomorrow.data : day,
    fasting: day ? fastingStatusFor(day, now) : undefined,
    night: nightTimesFor(
      [yesterday.data, day, tomorrow.data].filter((entry) => entry !== undefined),
      now
    ),
    status: loadStatusFor(today),
    refreshFailed: day !== undefined && (today.isError || today.isPaused),
    retry: () => void today.refetch(),
  };
}
