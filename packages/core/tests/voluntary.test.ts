import assert from "node:assert/strict";
import test from "node:test";
import {
  PRAYER_METHODS,
  addDaysToLocalDate,
  cityById,
  cityWithMethod,
  duhaWindow,
  nightTimesFor,
  voluntaryFastsFor,
  type City,
  type PrayerDay,
} from "../src/index.ts";

const riyadh = cityById("riyadh") as City;

/** Riyadh keeps UTC+3 all year. */
const at = (date: string, time: string) => {
  const [day, month, year] = date.split("-");
  return new Date(`${year}-${month}-${day}T${time}:00+03:00`);
};

function day(date: string, hijriDay: number, hijriMonth?: number, city = riyadh): PrayerDay {
  return {
    requestedDate: date,
    city,
    method: PRAYER_METHODS[4],
    timings: { Fajr: "05:00", Dhuhr: "11:40", Asr: "14:35", Maghrib: "17:00", Isha: "18:30" },
    sunrise: "06:25",
    hijri: {
      day: String(hijriDay),
      ...(hijriMonth === undefined ? {} : { month: hijriMonth }),
      monthAr: "",
      monthEn: "",
      year: "1447",
    },
    fetchedAt: "2026-01-01T00:00:00.000Z",
  };
}

/** Consecutive days from `start`, through Hijri months given as [month, first day, last day]. */
function run(start: string, ...months: [number, number, number][]): PrayerDay[] {
  const hijri = months.flatMap(([month, first, last]) =>
    Array.from({ length: last - first + 1 }, (_, index) => [first + index, month] as const)
  );
  return hijri.map(([hijriDay, month], index) =>
    day(addDaysToLocalDate(start, index), hijriDay, month)
  );
}

test("Duha runs from a quarter hour after sunrise to ten minutes before Dhuhr", () => {
  assert.deepEqual(duhaWindow(day("25-12-2026", 16, 7)), { start: "06:40", end: "11:30" });
});

test("Duha is left out where it cannot be placed or is not prayed", () => {
  const { sunrise, ...withoutSunrise } = day("25-12-2026", 16, 7);
  assert.ok(sunrise);
  assert.equal(duhaWindow(withoutSunrise), undefined);
  assert.equal(duhaWindow({ ...withoutSunrise, sunrise: "11:30" }), undefined);
  for (const method of [0, 7]) {
    assert.equal(duhaWindow(day("25-12-2026", 16, 7, cityWithMethod(riyadh, method))), undefined);
  }
});

test("the night is measured from Maghrib to Fajr", () => {
  const days = run("24-12-2026", [7, 15, 17]);
  // Twelve hours from 17:00 to 05:00.
  const night = { middle: "23:00", lastThird: "01:00" };
  assert.deepEqual(nightTimesFor(days, at("25-12-2026", "12:00")), night);
  assert.deepEqual(nightTimesFor(days, at("25-12-2026", "23:30")), night);
});

test("before Fajr it is still last night", () => {
  const days = run("24-12-2026", [7, 15, 17]);
  days[0]!.timings.Maghrib = "17:06";
  const beforeFajr = at("25-12-2026", "02:00");
  assert.deepEqual(nightTimesFor(days, beforeFajr), { middle: "23:03", lastThird: "01:02" });
  assert.equal(nightTimesFor(days.slice(1), beforeFajr), undefined, "yesterday is needed");
});

test("the night needs tomorrow, prayers in order, and a method with a Sunni night", () => {
  const now = at("25-12-2026", "12:00");
  assert.equal(nightTimesFor([day("25-12-2026", 16, 7)], now), undefined);

  const polar = run("25-12-2026", [7, 16, 17]);
  polar[1]!.timings.Fajr = "12:30";
  assert.equal(nightTimesFor(polar, now), undefined);

  const jafari = cityWithMethod(riyadh, 0);
  const days = [day("25-12-2026", 16, 7, jafari), day("26-12-2026", 17, 7, jafari)];
  assert.equal(nightTimesFor(days, now), undefined);
});

test("the last third is rounded up to a minute inside it", () => {
  const days = run("25-12-2026", [7, 16, 17]);
  days[0]!.timings.Maghrib = "16:59";
  // 721 minutes: two thirds are 480 minutes and 40 seconds.
  assert.equal(nightTimesFor(days, at("25-12-2026", "12:00"))?.lastThird, "01:00");
});

test("the night follows the clock when it changes", () => {
  const london: City = { ...riyadh, id: "geo:1", timeZone: "Europe/London", source: "searched" };
  const days = [day("27-03-2027", 18, 10, london), day("28-03-2027", 19, 10, london)];
  // The clocks go forward at 01:00, so 17:00 to 05:00 is eleven hours.
  assert.deepEqual(nightTimesFor(days, new Date("2027-03-27T12:00:00Z")), {
    middle: "22:30",
    lastThird: "00:20",
  });
});

test("the next Monday or Thursday and the White Days are listed", () => {
  // Friday 25 December 2026 is 16 Rajab.
  const days = run("25-12-2026", [7, 16, 30], [8, 1, 29]);
  assert.deepEqual(voluntaryFastsFor(days, at("25-12-2026", "12:00")), {
    weekly: "28-12-2026",
    occasions: [{ kind: "whiteDays", from: "21-01-2027", to: "23-01-2027" }],
  });
});

test("today counts until Maghrib", () => {
  // Monday 28 December 2026.
  const days = run("28-12-2026", [7, 19, 30], [8, 1, 20]);
  assert.equal(voluntaryFastsFor(days, at("28-12-2026", "16:59"))?.weekly, "28-12-2026");
  assert.equal(voluntaryFastsFor(days, at("28-12-2026", "17:00"))?.weekly, "31-12-2026");
});

test("an occasion under way starts from today", () => {
  const days = run("22-01-2027", [8, 14, 29]);
  assert.deepEqual(voluntaryFastsFor(days, at("22-01-2027", "08:00"))?.occasions, [
    { kind: "whiteDays", from: "22-01-2027", to: "23-01-2027" },
  ]);
});

test("Arafah is listed, and the Eid days after it never are", () => {
  // As the provider gives them: 9 Dhul Hijjah is Tuesday 26 May 2026.
  const days = run("26-05-2026", [12, 9, 29], [1, 1, 16]);
  assert.deepEqual(voluntaryFastsFor(days, at("26-05-2026", "08:00")), {
    // Thursday the 28th is 11 Dhul Hijjah, so the next one is the Monday.
    weekly: "01-06-2026",
    occasions: [
      { kind: "arafah", from: "26-05-2026", to: "26-05-2026" },
      // The 13th is still a day of Tashriq.
      { kind: "whiteDays", from: "31-05-2026", to: "01-06-2026" },
    ],
  });
});

test("Ashura comes with the day before it", () => {
  const days = run("16-06-2026", [1, 1, 29]);
  assert.deepEqual(voluntaryFastsFor(days, at("16-06-2026", "08:00"))?.occasions[0], {
    kind: "ashura",
    from: "24-06-2026",
    to: "25-06-2026",
  });
});

test("the six days of Shawwal start after Eid and need the month's end to be known", () => {
  // 1 Shawwal 1447 is Friday 20 March 2026.
  const now = at("20-03-2026", "08:00");
  const month = run("20-03-2026", [10, 1, 29]);
  assert.deepEqual(voluntaryFastsFor(month, now)?.occasions, [
    { kind: "whiteDays", from: "01-04-2026", to: "03-04-2026" },
  ]);
  const beyond = run("20-03-2026", [10, 1, 29], [11, 1, 5]);
  assert.deepEqual(voluntaryFastsFor(beyond, now)?.occasions, [
    { kind: "shawwal", from: "21-03-2026", to: "17-04-2026" },
    { kind: "whiteDays", from: "01-04-2026", to: "03-04-2026" },
  ]);
});

test("Eid al-Fitr on a Monday is not offered as a fast", () => {
  const days = run("23-03-2026", [10, 1, 10]);
  assert.equal(voluntaryFastsFor(days, at("23-03-2026", "08:00"))?.weekly, "26-03-2026");
});

test("nothing voluntary is listed in Ramadan or past the start of it", () => {
  const ramadan = run("18-02-2026", [9, 1, 30], [10, 1, 20]);
  assert.equal(voluntaryFastsFor(ramadan, at("18-02-2026", "08:00")), undefined);

  // Tuesday 17 February 2026, the last of Sha'ban.
  const eve = run("17-02-2026", [8, 29, 29], [9, 1, 30], [10, 1, 20]);
  assert.equal(voluntaryFastsFor(eve, at("17-02-2026", "08:00")), undefined);
});

test("fasts stop at a day that is missing or has no Hijri month", () => {
  const now = at("25-12-2026", "12:00");
  const days = run("25-12-2026", [7, 16, 30]);
  assert.equal(voluntaryFastsFor([days[0]!, ...days.slice(2)], now), undefined);
  assert.equal(voluntaryFastsFor([day("25-12-2026", 16)], now), undefined);
  const jafari = days.map((entry) => ({ ...entry, city: cityWithMethod(riyadh, 0) }));
  assert.equal(voluntaryFastsFor(jafari, now), undefined);
});
