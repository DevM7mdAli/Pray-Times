import { prayerMethodForCity } from "./cities.js";
import {
  addDaysToLocalDate,
  compareLocalDates,
  isInPrayerOrder,
  localMinutesFor,
  localWeekday,
  minutesSinceMidnight,
  prayerTimestamp,
  timestampForLocalTime,
} from "./time.js";
import { RAMADAN_MONTH, type City, type PrayerDay } from "./types.js";

/**
 * Times and days for voluntary worship, worked out from verified days.
 *
 * Nothing here is an obligation or raises an alert, so anything uncertain is
 * left out rather than guessed.
 */

/** The sun has risen a spear's length, when the prayer after sunrise is allowed. */
const DUHA_AFTER_SUNRISE_MINUTES = 15;
/** Prayer is avoided while the sun is at its height, just before Dhuhr. */
const DUHA_BEFORE_DHUHR_MINUTES = 10;

const SHAWWAL = 10;
const DHUL_HIJJAH = 12;
const MUHARRAM = 1;

const MONDAY = 1;
const THURSDAY = 4;

const MINUTE_MS = 60_000;

export type NightTimes = {
  /** Halfway from Maghrib to Fajr. */
  middle: string;
  /** When the last third begins. It ends at Fajr. */
  lastThird: string;
};

export type TimeWindow = { start: string; end: string };

export type FastingOccasionKind = "shawwal" | "arafah" | "ashura" | "whiteDays";

export type FastingOccasion = {
  kind: FastingOccasionKind;
  /** The first day still ahead, DD-MM-YYYY, so an occasion under way starts today. */
  from: string;
  to: string;
};

export type VoluntaryFasts = {
  /** The next Monday or Thursday, DD-MM-YYYY. */
  weekly?: string;
  occasions: FastingOccasion[];
};

/** Long enough to be useful, short enough that the next month does not repeat this one. */
const MAX_OCCASIONS = 2;

/**
 * The Ithna-Ashari and Tehran methods. What is here follows Sunni practice, and
 * theirs has no Duha prayer, reckons the night from a different Maghrib and does
 * not recommend the same fasts.
 */
const SHIA_METHOD_IDS: readonly number[] = [0, 7];

function followsSunniPractice(city: City): boolean {
  return !SHIA_METHOD_IDS.includes(prayerMethodForCity(city).id);
}

function clockTime(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

/** Duha, from a little after sunrise until a little before Dhuhr. */
export function duhaWindow(day: PrayerDay): TimeWindow | undefined {
  if (!day.sunrise || !followsSunniPractice(day.city) || !isInPrayerOrder(day)) return undefined;
  const sunrise = minutesSinceMidnight(day.sunrise);
  const start = sunrise + DUHA_AFTER_SUNRISE_MINUTES;
  const end = minutesSinceMidnight(day.timings.Dhuhr) - DUHA_BEFORE_DHUHR_MINUTES;
  if (sunrise <= minutesSinceMidnight(day.timings.Fajr) || start >= end) return undefined;
  return { start: clockTime(start), end: clockTime(end) };
}

/**
 * The night under way, or tonight once Fajr has passed.
 *
 * The provider also sends a "Midnight", but by default it measures to sunrise.
 * The night ends at Fajr, so both times are taken from the verified prayers.
 * `days` needs yesterday until Fajr and tomorrow after it; without the right
 * pair there is no answer.
 */
export function nightTimesFor(
  days: readonly PrayerDay[],
  now = new Date()
): NightTimes | undefined {
  const morning = [...days]
    .sort((left, right) => compareLocalDates(left.requestedDate, right.requestedDate))
    .find((day) => prayerTimestamp(day, "Fajr") > now.getTime());
  if (!morning) return undefined;
  const eveningDate = addDaysToLocalDate(morning.requestedDate, -1);
  const evening = days.find((day) => day.requestedDate === eveningDate);
  if (!evening || !followsSunniPractice(evening.city)) return undefined;
  if (!isInPrayerOrder(evening) || !isInPrayerOrder(morning)) return undefined;

  const start = prayerTimestamp(evening, "Maghrib");
  const end = prayerTimestamp(morning, "Fajr");
  // More than a night away means the days do not reach the current one.
  if (start - now.getTime() > 24 * 60 * MINUTE_MS) return undefined;
  const { timeZone } = evening.city;
  const at = (timestamp: number) => clockTime(localMinutesFor(timeZone, new Date(timestamp)));
  return {
    middle: at(start + (end - start) / 2),
    // Rounded up, so the last third has always begun by the time shown.
    lastThird: at(Math.ceil((start + ((end - start) * 2) / 3) / MINUTE_MS) * MINUTE_MS),
  };
}

/** The two Eids and the three days after Eid al-Adha, when fasting is forbidden. */
function isFastingForbidden(month: number, dayOfMonth: number): boolean {
  return (
    (month === SHAWWAL && dayOfMonth === 1) ||
    (month === DHUL_HIJJAH && dayOfMonth >= 10 && dayOfMonth <= 13)
  );
}

function occasionsOn(month: number, dayOfMonth: number): FastingOccasionKind[] {
  if (month === RAMADAN_MONTH || isFastingForbidden(month, dayOfMonth)) return [];
  const kinds: FastingOccasionKind[] = [];
  if (month === SHAWWAL) kinds.push("shawwal");
  if (month === DHUL_HIJJAH && dayOfMonth === 9) kinds.push("arafah");
  if (month === MUHARRAM && (dayOfMonth === 9 || dayOfMonth === 10)) kinds.push("ashura");
  if (dayOfMonth >= 13 && dayOfMonth <= 15) kinds.push("whiteDays");
  return kinds;
}

/**
 * The next voluntary fasts in the verified days.
 *
 * A day counts until its Maghrib. Undefined in Ramadan, and nothing past the
 * start of the next one is listed. An occasion whose last day lies beyond the
 * given days is left out, because where it ends would be a guess.
 */
export function voluntaryFastsFor(
  days: readonly PrayerDay[],
  now = new Date()
): VoluntaryFasts | undefined {
  const ahead = days
    .filter((day) => {
      const maghrib = timestampForLocalTime(
        day.requestedDate,
        day.timings.Maghrib,
        day.city.timeZone
      );
      return maghrib > now.getTime();
    })
    .sort((left, right) => compareLocalDates(left.requestedDate, right.requestedDate));
  const [first] = ahead;
  if (!first || !followsSunniPractice(first.city)) return undefined;

  let weekly: string | undefined;
  const occasions: FastingOccasion[] = [];
  const open = new Map<FastingOccasionKind, FastingOccasion>();
  let expected = first.requestedDate;
  for (const day of ahead) {
    const { month } = day.hijri;
    const dayOfMonth = Number(day.hijri.day);
    // Without the Hijri date there is no telling whether the day is an Eid.
    if (day.requestedDate !== expected || month === undefined || !Number.isInteger(dayOfMonth)) {
      break;
    }
    expected = addDaysToLocalDate(expected, 1);

    const kinds = occasionsOn(month, dayOfMonth);
    for (const [kind, occasion] of open) {
      if (kinds.includes(kind)) {
        occasion.to = day.requestedDate;
      } else {
        open.delete(kind);
        if (!occasions.some((listed) => listed.kind === kind)) occasions.push(occasion);
      }
    }
    if (month === RAMADAN_MONTH) break;
    for (const kind of kinds) {
      if (!open.has(kind)) {
        open.set(kind, { kind, from: day.requestedDate, to: day.requestedDate });
      }
    }

    const weekday = localWeekday(day.requestedDate);
    if (
      !weekly &&
      (weekday === MONDAY || weekday === THURSDAY) &&
      !isFastingForbidden(month, dayOfMonth)
    ) {
      weekly = day.requestedDate;
    }
  }
  if (first.hijri.month === RAMADAN_MONTH) return undefined;

  occasions.sort((left, right) => compareLocalDates(left.from, right.from));
  if (!weekly && occasions.length === 0) return undefined;
  return { ...(weekly ? { weekly } : {}), occasions: occasions.slice(0, MAX_OCCASIONS) };
}
