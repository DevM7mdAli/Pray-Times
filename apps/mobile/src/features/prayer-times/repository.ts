import { fetchPrayerMonth, type City, type PrayerDay } from "@pray-times/core";
import { appStorage } from "@/lib/storage";
import {
  ensureUpcomingPrayerDaysWithDeps,
  loadPrayerMonthWithDeps,
  type UpcomingPrayerDaysResult,
} from "./calendar-store";

export function loadPrayerMonth(
  city: City,
  year: number,
  month: number,
  options: { now?: Date; forceRefresh?: boolean } = {}
): Promise<PrayerDay[]> {
  return loadPrayerMonthWithDeps(city, year, month, {
    storage: appStorage,
    fetchMonth: (targetCity, { year: targetYear, month: targetMonth }) =>
      fetchPrayerMonth(targetCity, { year: targetYear, month: targetMonth }),
    now: options.now,
    forceRefresh: options.forceRefresh,
  });
}

export function ensureUpcomingPrayerDays(
  city: City,
  options: { now?: Date; forceRefresh?: boolean } = {}
): Promise<UpcomingPrayerDaysResult> {
  return ensureUpcomingPrayerDaysWithDeps(city, {
    storage: appStorage,
    fetchMonth: (targetCity, { year: targetYear, month: targetMonth }) =>
      fetchPrayerMonth(targetCity, { year: targetYear, month: targetMonth }),
    now: options.now,
    forceRefresh: options.forceRefresh,
  });
}
