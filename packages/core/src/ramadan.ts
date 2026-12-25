import { cityById, cityWithMethod } from "./cities.js";
import { UMM_AL_QURA } from "./methods.js";
import {
  addDaysToLocalDate,
  addMonthsToYearMonth,
  arabicNumerals,
  localYearMonth,
  minutesSinceMidnight,
  type SupportedLocale,
} from "./time.js";
import { RAMADAN_MONTH, type City, type PrayerDay, type PrayerKey } from "./types.js";

const RAMADAN_PAGE_URL = "https://pray-times.mohammed.win/ramadan/";

const MEAN_HIJRI_MONTH_DAYS = 29.530588;
/** Rajab. The timetable is worth surfacing from two months out. */
const SEASON_FIRST_MONTH = 7;
/** Ramadan is 29 or 30 days, and which one is only known on the 29th evening. */
const TIMETABLE_DAYS = 30;
/** Umm Al-Qura sets Isha 90 minutes after Maghrib, and 120 during Ramadan. */
const UMM_AL_QURA_RAMADAN_ISHA_EXTRA = 30;

/**
 * Days between the calculated first of Ramadan and the one announced locally.
 * Moon sighting moves it by a day at most.
 */
export const RAMADAN_START_SHIFTS = [-1, 0, 1] as const;
export type RamadanStartShift = (typeof RAMADAN_START_SHIFTS)[number];

/**
 * The first day a reader picked. It names its year because a sighting says
 * nothing about the next Ramadan.
 */
export type RamadanStart = { hijriYear: string; shift: RamadanStartShift };

export type YearMonth = { year: number; month: number };

export type RamadanTimetableRow = {
  /** The day of Ramadan, 1-30. */
  number: number;
  /** DD-MM-YYYY, in the city's own calendar. */
  date: string;
  imsak?: string;
  timings: Record<PrayerKey, string>;
  /** The 30th is fasted only when the month is not ended by a sighting on the 29th. */
  onlyIfCompleted: boolean;
};

export type RamadanTimetable = {
  hijriYear: string;
  /** The calculated first day, before any shift. */
  calculatedStart: string;
  /** The shift applied: zero when the picked start belongs to another year. */
  startShift: RamadanStartShift;
  rows: RamadanTimetableRow[];
};

/**
 * Whether the calculated calendar has reached Shawwal while a reader could still
 * be fasting: the 30th day, or a month that locally began a day later.
 */
function mayStillBeRamadan(day: PrayerDay): boolean {
  return day.hijri.month === RAMADAN_MONTH + 1 && Number(day.hijri.day) <= 2;
}

/** Whether Ramadan is near enough, or under way, to point the reader at the timetable. */
export function isRamadanSeason(day: PrayerDay): boolean {
  const month = day.hijri.month;
  if (month === undefined) return false;
  return (month >= SEASON_FIRST_MONTH && month <= RAMADAN_MONTH) || mayStillBeRamadan(day);
}

/**
 * The Gregorian months to fetch for this Ramadan, or the coming one once it has
 * ended.
 *
 * The first day is only estimated here, from the mean lunar month, so the
 * window is padded; `ramadanTimetable` then finds the real one in the verified
 * days. Undefined for a day cached before the Hijri month was parsed.
 */
export function ramadanMonthsFor(day: PrayerDay): YearMonth[] | undefined {
  const { month } = day.hijri;
  const dayOfMonth = Number(day.hijri.day);
  if (month === undefined || !Number.isInteger(dayOfMonth)) return undefined;

  const monthsAhead = mayStillBeRamadan(day) ? -1 : (RAMADAN_MONTH - month + 12) % 12;
  const daysAhead = Math.round(monthsAhead * MEAN_HIJRI_MONTH_DAYS) - (dayOfMonth - 1);
  const first = localYearMonth(addDaysToLocalDate(day.requestedDate, daysAhead - 4));
  const last = localYearMonth(
    addDaysToLocalDate(day.requestedDate, daysAhead + TIMETABLE_DAYS + 4)
  );

  const months = [first];
  for (let current = first; current.year !== last.year || current.month !== last.month;) {
    current = addMonthsToYearMonth(current.year, current.month, 1);
    months.push(current);
  }
  return months;
}

/**
 * Isha as the authority sets it for a fasting day.
 *
 * The provider applies Umm Al-Qura's later Ramadan Isha only on the days its own
 * calendar calls Ramadan. A 30th day it does not count, or a start moved by a
 * sighting, would otherwise carry the ordinary interval.
 */
function ramadanIsha(day: PrayerDay): string {
  const isha = day.timings.Isha;
  if (day.method.id !== UMM_AL_QURA.id || day.hijri.month === RAMADAN_MONTH) return isha;
  const total = (minutesSinceMidnight(isha) + UMM_AL_QURA_RAMADAN_ISHA_EXTRA) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/**
 * Whether the day's prayers fall in the order they are prayed.
 *
 * Where the sun barely rises or sets the provider still answers, with times that
 * collapse onto each other. Isha alone may pass midnight.
 */
function isInPrayerOrder({ timings }: PrayerDay): boolean {
  const [fajr, dhuhr, asr, maghrib, isha] = [
    timings.Fajr,
    timings.Dhuhr,
    timings.Asr,
    timings.Maghrib,
    timings.Isha,
  ].map(minutesSinceMidnight) as [number, number, number, number, number];
  return fajr < dhuhr && dhuhr < asr && asr < maghrib && (isha > maghrib || isha < fajr);
}

/**
 * Lays verified days out as the days of Ramadan.
 *
 * Always thirty rows, because a timetable is printed before anyone knows whether
 * the month will be completed. Returns undefined rather than a partial month
 * when a day is missing, or when the place has no usable times on one of them.
 */
export function ramadanTimetable(
  days: readonly PrayerDay[],
  start?: RamadanStart
): RamadanTimetable | undefined {
  const first = days.find(
    (day) => day.hijri.month === RAMADAN_MONTH && Number(day.hijri.day) === 1
  );
  if (!first) return undefined;

  const startShift = start?.hijriYear === first.hijri.year ? start.shift : 0;
  const byDate = new Map(days.map((day) => [day.requestedDate, day]));
  const rows: RamadanTimetableRow[] = [];
  for (let index = 0; index < TIMETABLE_DAYS; index += 1) {
    const date = addDaysToLocalDate(first.requestedDate, startShift + index);
    const day = byDate.get(date);
    // Without the Hijri month there is no telling which Isha the provider gave.
    if (!day || day.hijri.month === undefined || !isInPrayerOrder(day)) return undefined;
    rows.push({
      number: index + 1,
      date,
      ...(day.imsak ? { imsak: day.imsak } : {}),
      timings: { ...day.timings, Isha: ramadanIsha(day) },
      onlyIfCompleted: index + 1 === TIMETABLE_DAYS,
    });
  }
  return {
    hijriYear: first.hijri.year,
    calculatedStart: first.requestedDate,
    startShift,
    rows,
  };
}

/**
 * A link that opens the timetable the sender is looking at.
 *
 * Only a bundled city is named. A searched or detected place would put
 * coordinates in a link meant for forwarding, so the page is told to ask for a
 * city instead of quietly opening on whichever one it last showed.
 */
export function ramadanTimetableUrl(city: City, start?: RamadanStart): string {
  const params: string[] = [];
  const preset = cityById(city.id);
  if (preset) {
    params.push(`city=${encodeURIComponent(preset.id)}`);
    if (city.methodId !== undefined && city.methodId !== preset.methodId) {
      params.push(`method=${city.methodId}`);
    }
  } else {
    params.push("choose=1");
  }
  if (start && start.shift !== 0) {
    params.push(`start=${start.shift}`, `year=${encodeURIComponent(start.hijriYear)}`);
  }
  return `${RAMADAN_PAGE_URL}?${params.join("&")}`;
}

/** Reads what `ramadanTimetableUrl` wrote, ignoring anything it could not have written. */
export function parseRamadanTimetableParams(params: { get(name: string): string | null }): {
  city?: City;
  /** The sender's place is not in the link, so the reader has to pick one. */
  chooseCity: boolean;
  start?: RamadanStart;
} {
  const shift = RAMADAN_START_SHIFTS.find((value) => String(value) === params.get("start"));
  const hijriYear = params.get("year");
  const start = shift && hijriYear ? { start: { hijriYear, shift } } : {};

  const preset = cityById(params.get("city"));
  if (!preset) return { chooseCity: params.get("choose") === "1", ...start };
  const rawMethod = params.get("method");
  const method = rawMethod && /^\d{1,2}$/.test(rawMethod) ? Number(rawMethod) : undefined;
  return { city: cityWithMethod(preset, method), chooseCity: false, ...start };
}

/** "Mon 8 Feb" or "Monday 8 February 2027", always Gregorian whatever the locale prefers. */
export function formatGregorianDate(
  date: string,
  locale: SupportedLocale,
  style: "short" | "long"
): string {
  const { year, month } = localYearMonth(date);
  const value = new Date(Date.UTC(year, month - 1, Number(date.slice(0, 2))));
  const isLong = style === "long";
  const formatted = new Intl.DateTimeFormat(locale === "ar" ? "ar-u-ca-gregory" : "en-GB", {
    timeZone: "UTC",
    weekday: isLong || locale === "ar" ? "long" : "short",
    day: "numeric",
    month: isLong || locale === "ar" ? "long" : "short",
    ...(isLong ? { year: "numeric" } : {}),
  }).format(value);
  // Hermes on iOS ignores a requested numbering system, so digits are set here.
  return locale === "ar" ? arabicNumerals(formatted) : formatted;
}
