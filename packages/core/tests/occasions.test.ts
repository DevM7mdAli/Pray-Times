import assert from "node:assert/strict";
import test from "node:test";
import {
  PRAYER_METHODS,
  addDaysToLocalDate,
  cityById,
  cityWithMethod,
  occasionsFor,
  type City,
  type PrayerDay,
} from "../src/index.ts";

const riyadh = cityById("riyadh") as City;
const city = cityWithMethod(riyadh, 0);

const at = (date: string, time: string) => {
  const [day, month, year] = date.split("-");
  return new Date(`${year}-${month}-${day}T${time}:00+03:00`);
};

/** Consecutive days from `start`, through Hijri months given as [month, first day, last day]. */
function run(city: City, start: string, ...months: [number, number, number][]): PrayerDay[] {
  return months
    .flatMap(([month, first, last]) =>
      Array.from({ length: last - first + 1 }, (_, index) => [first + index, month] as const)
    )
    .map(([hijriDay, month], index) => ({
      requestedDate: addDaysToLocalDate(start, index),
      city,
      method: PRAYER_METHODS[0],
      timings: { Fajr: "05:00", Dhuhr: "11:40", Asr: "14:35", Maghrib: "17:15", Isha: "18:30" },
      hijri: { day: String(hijriDay), month, monthAr: "", monthEn: "", year: "1448" },
      fetchedAt: "2026-01-01T00:00:00.000Z",
    }));
}

const kinds = (days: PrayerDay[], now: Date) => occasionsFor(days, now).map(({ kind }) => kind);

test("the next occasions are listed in order, with their dates", () => {
  const days = run(city, "01-01-2027", [7, 20, 30], [8, 1, 29]);
  assert.deepEqual(occasionsFor(days, at("01-01-2027", "12:00")), [
    { kind: "kazimMartyrdom", date: "06-01-2027", isNight: false },
    { kind: "mabath", date: "08-01-2027", isNight: false },
    { kind: "husaynBirth", date: "14-01-2027", isNight: false },
    { kind: "abbasBirth", date: "15-01-2027", isNight: false },
  ]);
});

test("only the methods that keep them have them", () => {
  const now = at("01-01-2027", "12:00");
  assert.deepEqual(kinds(run(riyadh, "01-01-2027", [1, 1, 29]), now), []);
  assert.ok(kinds(run(cityWithMethod(riyadh, 7), "01-01-2027", [1, 1, 29]), now).length > 0);
});

test("a day counts until its Maghrib", () => {
  const days = run(city, "01-01-2027", [12, 18, 20]);
  assert.deepEqual(kinds(days, at("01-01-2027", "17:14")), ["ghadir"]);
  assert.deepEqual(kinds(days, at("01-01-2027", "17:15")), []);
});

test("a night of Qadr is still listed while it lasts", () => {
  const days = run(city, "01-01-2027", [9, 18, 20]);
  assert.deepEqual(kinds(days, at("01-01-2027", "23:00")), [
    "qadrFirst",
    "aliWounding",
    "qadrSecond",
  ]);
  assert.deepEqual(kinds(days, at("02-01-2027", "05:00")), ["aliWounding", "qadrSecond"]);
});

test("the last day of a month is the one the next month follows", () => {
  const now = at("01-01-2027", "12:00");
  const dateOf = (days: PrayerDay[]) =>
    occasionsFor(days, now).find(({ kind }) => kind === "ridaMartyrdom")?.date;
  assert.equal(dateOf(run(city, "01-01-2027", [2, 28, 29], [3, 1, 2])), "02-01-2027");
  assert.equal(dateOf(run(city, "01-01-2027", [2, 28, 30], [3, 1, 2])), "03-01-2027");
  assert.equal(dateOf(run(city, "01-01-2027", [2, 28, 29])), undefined, "unknown is left out");
});

test("reading stops at a missing day or Hijri date", () => {
  const now = at("01-01-2027", "12:00");
  const days = run(city, "01-01-2027", [1, 8, 12]);
  assert.deepEqual(kinds(days, now), ["tasua", "ashura"]);
  assert.deepEqual(kinds([days[0]!, days[2]!], now), []);
  const { month, ...withoutMonth } = days[1]!.hijri;
  assert.ok(month);
  assert.deepEqual(kinds([days[0]!, { ...days[1]!, hijri: withoutMonth }, days[2]!], now), []);
});
