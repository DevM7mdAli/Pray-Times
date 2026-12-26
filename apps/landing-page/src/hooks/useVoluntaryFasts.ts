import {
  isRamadan,
  voluntaryFastsFor,
  type City,
  type PrayerDay,
  type VoluntaryFasts,
} from "@pray-times/core";
import { useMonthsAhead } from "./useMonthsAhead";

/** The fasts ahead. There are none to look for in Ramadan. */
export function useVoluntaryFasts(
  city: City,
  day: PrayerDay | undefined,
  now: Date
): VoluntaryFasts | undefined {
  const days = useMonthsAhead(city, day && !isRamadan(day) ? day : undefined);
  return voluntaryFastsFor(days, now);
}
