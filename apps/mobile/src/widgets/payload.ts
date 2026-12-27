import {
  addDaysToLocalDate,
  cityName,
  compareLocalDates,
  dayTimeline,
  formatHijriDate,
  formatPrayerTime,
  iqamahTimeFor,
  localizedNumber,
  prayerKeysForCity,
  prayerNameForCity,
  prayerTimestamp,
  sunriseName,
  sunsetName,
  timestampForLocalTime,
  type City,
  type IqamahSettingsByCity,
  type PrayerDay,
  type PrayerKey,
  type SupportedLocale,
} from "@pray-times/core";

export type WidgetPrayerEntry = {
  key: PrayerKey;
  name: string;
  time: string;
  timestampMs: number;
  iqamahTime?: string;
};

export type WidgetTimelineEntry = {
  id: string;
  kind: "prayer" | "sunrise" | "sunset";
  prayerKey?: PrayerKey;
  name: string;
  time: string;
  iqamahTime?: string;
};

export type WidgetDayPayload = {
  date: string;
  /** Local 00:00 boundary in Unix ms so widgets roll over at the city's midnight without timezone math. */
  dayStartMs?: number;
  /** Next local 00:00 boundary in Unix ms. */
  dayEndMs?: number;
  hijriDate?: string;
  /** The same date in parts, for the widget that sets the day large. */
  hijri?: { day: string; month: string; year: string };
  prayers: WidgetPrayerEntry[];
  timeline: WidgetTimelineEntry[];
};

export type WidgetPayload = {
  version?: number;
  locale: SupportedLocale;
  isRtl: boolean;
  cityName: string;
  timeZone?: string;
  hijriDate: string;
  updatedAt: number;
  today: WidgetDayPayload;
  tomorrow: WidgetDayPayload;
  /** Chronological multi-day schedule (typically 30-62 days from current + next month). */
  days?: WidgetDayPayload[];
};

export type ResolvedWidgetState = {
  activeDay: WidgetDayPayload;
  nextPrayer?: WidgetPrayerEntry & { isTomorrow: boolean };
};

function buildDayPayload(
  day: PrayerDay,
  locale: SupportedLocale,
  iqamahByCity: IqamahSettingsByCity
): WidgetDayPayload {
  const cityIqamah = iqamahByCity[day.city.id] ?? {};
  const nextDate = addDaysToLocalDate(day.requestedDate, 1);
  return {
    date: day.requestedDate,
    dayStartMs: timestampForLocalTime(day.requestedDate, "00:00", day.city.timeZone),
    dayEndMs: timestampForLocalTime(nextDate, "00:00", day.city.timeZone),
    hijriDate: formatHijriDate(day.hijri, locale),
    hijri: {
      day: localizedNumber(Number(day.hijri.day), locale),
      month: locale === "ar" ? day.hijri.monthAr : day.hijri.monthEn,
      year: `${localizedNumber(Number(day.hijri.year), locale)} ${locale === "ar" ? "هـ" : "AH"}`,
    },
    prayers: prayerKeysForCity(day.city).map((key) => {
      const iqamah = cityIqamah[key];
      return {
        key,
        name: prayerNameForCity(key, day.city, locale),
        time: formatPrayerTime(day.timings[key], locale),
        timestampMs: prayerTimestamp(day, key),
        ...(iqamah
          ? { iqamahTime: formatPrayerTime(iqamahTimeFor(day.timings[key], iqamah), locale) }
          : {}),
      };
    }),
    timeline: dayTimeline(day).map((entry) => {
      if (entry.kind !== "prayer") {
        return {
          id: entry.kind,
          kind: entry.kind,
          name: entry.kind === "sunrise" ? sunriseName(locale) : sunsetName(locale),
          time: formatPrayerTime(entry.time, locale),
        };
      }
      const iqamah = cityIqamah[entry.key];
      return {
        id: entry.key,
        kind: entry.kind,
        prayerKey: entry.key,
        name: prayerNameForCity(entry.key, day.city, locale),
        time: formatPrayerTime(entry.time, locale),
        ...(iqamah
          ? { iqamahTime: formatPrayerTime(iqamahTimeFor(entry.time, iqamah), locale) }
          : {}),
      };
    }),
  };
}

export function buildWidgetPayload(options: {
  days: readonly PrayerDay[];
  city: City;
  locale: SupportedLocale;
  isRtl: boolean;
  iqamahByCity: IqamahSettingsByCity;
  updatedAt?: number;
}): WidgetPayload {
  const { days, city, locale, isRtl, iqamahByCity, updatedAt = Date.now() } = options;
  const deduped = new Map<string, PrayerDay>();
  for (const day of days) deduped.set(day.requestedDate, day);
  const sorted = [...deduped.values()].sort((left, right) =>
    compareLocalDates(left.requestedDate, right.requestedDate)
  );
  if (sorted.length === 0) {
    throw new Error("Cannot build widget payload without at least one verified prayer day");
  }

  const builtDays = sorted.map((day) => buildDayPayload(day, locale, iqamahByCity));
  const today = builtDays[0]!;
  const tomorrow = builtDays[1] ?? today;

  return {
    version: 2,
    locale,
    isRtl,
    cityName: cityName(city, locale),
    timeZone: city.timeZone,
    hijriDate: today.hijriDate ?? formatHijriDate(sorted[0]!.hijri, locale),
    updatedAt,
    today,
    tomorrow,
    days: builtDays,
  };
}

export function widgetPayloadDays(payload: WidgetPayload): readonly WidgetDayPayload[] {
  if (payload.days && payload.days.length > 0) return payload.days;
  return payload.today.date === payload.tomorrow.date
    ? [payload.today]
    : [payload.today, payload.tomorrow];
}

/** A day's rows with sunrise and sunset, or the prayers alone from an older payload. */
export function dayRows(day: WidgetDayPayload): readonly WidgetTimelineEntry[] {
  return (
    day.timeline ??
    day.prayers.map(({ key, name, time, iqamahTime }) => ({
      id: key,
      kind: "prayer" as const,
      prayerKey: key,
      name,
      time,
      iqamahTime,
    }))
  );
}

/**
 * Picks the active calendar day and next upcoming prayer purely from
 * precomputed timestamps — no timezone or locale math, so this runs safely
 * inside headless widget tasks and mirrors iOS's `Provider.swift`.
 */
export function resolveWidgetState(payload: WidgetPayload, now = Date.now()): ResolvedWidgetState {
  const days = widgetPayloadDays(payload);

  let activeDay = days.find(
    (day) =>
      typeof day.dayStartMs === "number" &&
      typeof day.dayEndMs === "number" &&
      day.dayStartMs <= now &&
      now < day.dayEndMs
  );

  if (!activeDay) {
    const first = days[0]!;
    if (typeof first.dayStartMs === "number" && now < first.dayStartMs) {
      activeDay = first;
    } else {
      activeDay =
        days.find((day) => day.prayers.some((prayer) => prayer.timestampMs > now)) ??
        days[days.length - 1]!;
    }
  }

  for (const day of days) {
    const upcoming = day.prayers.find((prayer) => prayer.timestampMs > now);
    if (upcoming) {
      return {
        activeDay,
        nextPrayer: {
          ...upcoming,
          isTomorrow: day.date !== activeDay.date,
        },
      };
    }
  }

  return { activeDay, nextPrayer: undefined };
}

export function pickNextEntry(
  payload: WidgetPayload,
  now = Date.now()
): (WidgetPrayerEntry & { isTomorrow: boolean }) | undefined {
  return resolveWidgetState(payload, now).nextPrayer;
}

/** Counts how many days in the payload still lie in or after `now`. */
export function remainingCachedDays(payload: WidgetPayload, now = Date.now()): number {
  const days = widgetPayloadDays(payload);
  let count = 0;
  for (const day of days) {
    const endMs =
      typeof day.dayEndMs === "number"
        ? day.dayEndMs
        : (day.prayers[day.prayers.length - 1]?.timestampMs ?? 0);
    if (endMs > now) count += 1;
  }
  return count;
}
