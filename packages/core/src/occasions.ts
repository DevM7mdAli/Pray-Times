import { followsIthnaAshariMethod } from "./cities.js";
import {
  addDaysToLocalDate,
  compareLocalDates,
  prayerTimestamp,
  timestampForLocalTime,
} from "./time.js";
import type { PrayerDay } from "./types.js";

/**
 * The days marked where the Ithna-Ashari method is used, read from verified Hijri dates.
 *
 * No API serves these: the provider's own list of special days belongs to
 * another tradition. The dates are those of the University of Tehran's official
 * calendar, compared with an online encyclopedia's list and the one published by
 * the shrine of al-Abbas. Where the sources differ, the date most of them give is
 * used.
 * The martyrdoms of Fatimah and al-Hasan are widely kept on two days, so both
 * are given.
 */

type OccasionRule = {
  month: number;
  /** "last" is the 29th or the 30th, whichever ends the month. */
  day: number | "last";
  /** Set for a night, which begins at the Maghrib of this day and ends at Fajr. */
  night?: true;
};

export const OCCASIONS = {
  tasua: { month: 1, day: 9 },
  ashura: { month: 1, day: 10 },
  sajjadMartyrdom: { month: 1, day: 25 },
  hasanMartyrdom: { month: 2, day: 7 },
  kazimBirth: { month: 2, day: 7 },
  arbaeen: { month: 2, day: 20 },
  prophetDeath: { month: 2, day: 28 },
  ridaMartyrdom: { month: 2, day: "last" },
  askariMartyrdom: { month: 3, day: 8 },
  prophetBirth: { month: 3, day: 17 },
  askariBirth: { month: 4, day: 8 },
  masumahDeath: { month: 4, day: 10 },
  zaynabBirth: { month: 5, day: 5 },
  fatimahMartyrdomFirst: { month: 5, day: 13 },
  fatimahMartyrdomSecond: { month: 6, day: 3 },
  ummAlBaninDeath: { month: 6, day: 13 },
  fatimahBirth: { month: 6, day: 20 },
  baqirBirth: { month: 7, day: 1 },
  hadiMartyrdom: { month: 7, day: 3 },
  jawadBirth: { month: 7, day: 10 },
  aliBirth: { month: 7, day: 13 },
  zaynabDeath: { month: 7, day: 15 },
  kazimMartyrdom: { month: 7, day: 25 },
  mabath: { month: 7, day: 27 },
  husaynBirth: { month: 8, day: 3 },
  abbasBirth: { month: 8, day: 4 },
  sajjadBirth: { month: 8, day: 5 },
  aliAkbarBirth: { month: 8, day: 11 },
  mahdiBirth: { month: 8, day: 15 },
  khadijahDeath: { month: 9, day: 10 },
  hasanBirth: { month: 9, day: 15 },
  qadrFirst: { month: 9, day: 18, night: true },
  aliWounding: { month: 9, day: 19 },
  qadrSecond: { month: 9, day: 20, night: true },
  aliMartyrdom: { month: 9, day: 21 },
  qadrThird: { month: 9, day: 22, night: true },
  fitr: { month: 10, day: 1 },
  sadiqMartyrdom: { month: 10, day: 25 },
  masumahBirth: { month: 11, day: 1 },
  ridaBirth: { month: 11, day: 11 },
  jawadMartyrdom: { month: 11, day: "last" },
  baqirMartyrdom: { month: 12, day: 7 },
  arafah: { month: 12, day: 9 },
  adha: { month: 12, day: 10 },
  hadiBirth: { month: 12, day: 15 },
  ghadir: { month: 12, day: 18 },
  mubahalah: { month: 12, day: 24 },
} as const satisfies Record<string, OccasionRule>;

export type OccasionKind = keyof typeof OCCASIONS;

export type Occasion = {
  kind: OccasionKind;
  /** DD-MM-YYYY. For a night, the day whose Maghrib it begins at. */
  date: string;
  isNight: boolean;
};

const KINDS = Object.entries(OCCASIONS) as [OccasionKind, OccasionRule][];

/** Enough to see what is coming without filling the page in Rajab and Sha'ban. */
const MAX_OCCASIONS = 4;

/**
 * The next occasions in the verified days, for a place whose method keeps them.
 *
 * A day counts until its Maghrib, and a night until Fajr. Reading stops at a
 * missing day or Hijri date, because what lies past it would be a guess.
 */
export function occasionsFor(days: readonly PrayerDay[], now = new Date()): Occasion[] {
  const sorted = [...days].sort((left, right) =>
    compareLocalDates(left.requestedDate, right.requestedDate)
  );
  const occasions: Occasion[] = [];
  for (const [index, day] of sorted.entries()) {
    const following = sorted[index + 1];
    const next =
      following?.requestedDate === addDaysToLocalDate(day.requestedDate, 1) ? following : undefined;
    const maghrib = timestampForLocalTime(
      day.requestedDate,
      day.timings.Maghrib,
      day.city.timeZone
    );
    const nightEnd = next ? prayerTimestamp(next, "Fajr") : maghrib;
    if (Math.max(maghrib, nightEnd) <= now.getTime()) continue;

    const dayOfMonth = Number(day.hijri.day);
    if (
      !followsIthnaAshariMethod(day.city) ||
      day.hijri.month === undefined ||
      !Number.isInteger(dayOfMonth)
    ) {
      break;
    }
    for (const [kind, occasion] of KINDS) {
      if (occasion.month !== day.hijri.month) continue;
      const isOnDay =
        occasion.day === "last"
          ? dayOfMonth >= 29 && Number(next?.hijri.day) === 1
          : occasion.day === dayOfMonth;
      if (!isOnDay || (occasion.night ? nightEnd : maghrib) <= now.getTime()) continue;
      occasions.push({ kind, date: day.requestedDate, isNight: occasion.night ?? false });
    }
    if (occasions.length >= MAX_OCCASIONS || !next) break;
  }
  return occasions.slice(0, MAX_OCCASIONS);
}
