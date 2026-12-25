import assert from "node:assert/strict";
import test from "node:test";
import {
  PRAYER_METHODS,
  addDaysToLocalDate,
  cityById,
  cityWithMethod,
  compareLocalDates,
  formatGregorianDate,
  isRamadanSeason,
  localYearMonth,
  parseRamadanTimetableParams,
  ramadanMonthsFor,
  ramadanTimetable,
  ramadanTimetableUrl,
  type City,
  type PrayerDay,
  type PrayerMethodId,
} from "../src/index.ts";

const riyadh = cityById("riyadh") as City;

function day(
  date: string,
  hijriDay: number,
  hijriMonth: number | undefined,
  options: { methodId?: PrayerMethodId; isha?: string; imsak?: string } = {}
): PrayerDay {
  return {
    requestedDate: date,
    city: riyadh,
    method: PRAYER_METHODS[options.methodId ?? 4],
    timings: {
      Fajr: "05:12",
      Dhuhr: "12:07",
      Asr: "15:18",
      Maghrib: "17:43",
      Isha: options.isha ?? (hijriMonth === 9 ? "19:43" : "19:13"),
    },
    ...(options.imsak ? { imsak: options.imsak } : {}),
    hijri: {
      day: String(hijriDay),
      ...(hijriMonth === undefined ? {} : { month: hijriMonth }),
      monthAr: "",
      monthEn: "",
      year: "1448",
    },
    fetchedAt: "2027-01-01T00:00:00.000Z",
  };
}

/** February and March 2027 as the provider returns them: a 29-day Ramadan from 8 February. */
function ramadan1448(methodId: PrayerMethodId = 4): PrayerDay[] {
  const days: PrayerDay[] = [];
  for (let index = 0; index < 59; index += 1) {
    const date = addDaysToLocalDate("01-02-2027", index);
    if (index < 7) days.push(day(date, 24 + index, 8, { methodId }));
    else if (index < 36) days.push(day(date, index - 6, 9, { methodId }));
    else days.push(day(date, index - 35, 10, { methodId }));
  }
  return days;
}

test("the timetable is thirty rows from the calculated start, the last one conditional", () => {
  const timetable = ramadanTimetable(ramadan1448());
  assert.equal(timetable?.hijriYear, "1448");
  assert.equal(timetable?.calculatedStart, "08-02-2027");
  assert.equal(timetable?.rows.length, 30);
  assert.equal(timetable?.rows[0]?.date, "08-02-2027");
  assert.equal(timetable?.rows[29]?.date, "09-03-2027");
  assert.deepEqual(
    timetable?.rows.filter((row) => row.onlyIfCompleted).map((row) => row.number),
    [30]
  );
});

test("a sighting moves the dates without renaming the calculated start", () => {
  for (const [shift, first, last] of [
    [-1, "07-02-2027", "08-03-2027"],
    [1, "09-02-2027", "10-03-2027"],
  ] as const) {
    const timetable = ramadanTimetable(ramadan1448(), { hijriYear: "1448", shift });
    assert.equal(timetable?.calculatedStart, "08-02-2027");
    assert.equal(timetable?.startShift, shift);
    assert.equal(timetable?.rows[0]?.date, first);
    assert.equal(timetable?.rows[29]?.date, last);
  }
});

test("Umm Al-Qura's Ramadan Isha covers days its calendar leaves out", () => {
  for (const shift of [-1, 0, 1] as const) {
    const isha = ramadanTimetable(ramadan1448(), { hijriYear: "1448", shift })?.rows.map(
      (row) => row.timings.Isha
    );
    assert.deepEqual(new Set(isha), new Set(["19:43"]));
  }
});

test("other authorities keep the Isha the provider returned", () => {
  const rows = ramadanTimetable(ramadan1448(8))?.rows;
  assert.equal(rows?.[29]?.timings.Isha, "19:13");
});

test("an incomplete month is refused instead of shown with gaps", () => {
  assert.equal(ramadanTimetable([]), undefined);
  assert.equal(ramadanTimetable(ramadan1448().slice(0, 30)), undefined);
  assert.equal(
    ramadanTimetable(ramadan1448().filter((item) => item.requestedDate !== "20-02-2027")),
    undefined
  );
});

test("a start picked for one Ramadan is not carried into another", () => {
  const timetable = ramadanTimetable(ramadan1448(), { hijriYear: "1447", shift: 1 });
  assert.equal(timetable?.startShift, 0);
  assert.equal(timetable?.rows[0]?.date, "08-02-2027");
});

test("a place whose times collapse near the pole gets no timetable", () => {
  const withTimings = (timings: Partial<PrayerDay["timings"]>) =>
    ramadan1448().map((item) =>
      item.requestedDate === "12-02-2027"
        ? { ...item, timings: { ...item.timings, ...timings } }
        : item
    );
  // Longyearbyen, 12 February 2027, as the provider returns it.
  assert.equal(
    ramadanTimetable(
      withTimings({ Fajr: "12:12", Dhuhr: "12:12", Asr: "12:12", Maghrib: "12:12", Isha: "12:12" })
    ),
    undefined
  );
  assert.equal(ramadanTimetable(withTimings({ Maghrib: "15:00" })), undefined);
  assert.equal(ramadanTimetable(withTimings({ Isha: "00:20" }))?.rows.length, 30);
});

test("the fetched months always cover every start the reader can pick", () => {
  const days = ramadan1448();
  const covers = (from: PrayerDay) => {
    const months = ramadanMonthsFor(from) ?? [];
    return ["07-02-2027", "10-03-2027"].every((date) => {
      const { year, month } = localYearMonth(date);
      return months.some((item) => item.year === year && item.month === month);
    });
  };
  assert.ok(covers(day("25-12-2026", 16, 7)));
  assert.ok(
    days.filter((item) => compareLocalDates(item.requestedDate, "09-03-2027") < 0).every(covers)
  );
});

test("after Eid the timetable looks ahead to the next Ramadan", () => {
  // 1 Ramadan 1449 is calculated for 28 January 2028.
  const months = ramadanMonthsFor(day("11-03-2027", 3, 10));
  assert.deepEqual(months, [
    { year: 2028, month: 1 },
    { year: 2028, month: 2 },
    { year: 2028, month: 3 },
  ]);
});

test("a day without a Hijri month neither guesses nor opens the season", () => {
  assert.equal(ramadanMonthsFor(day("25-12-2026", 16, undefined)), undefined);
  assert.equal(isRamadanSeason(day("25-12-2026", 16, undefined)), false);
  assert.deepEqual(
    [6, 7, 8, 9, 10].map((month) => isRamadanSeason(day("25-12-2026", 1, month))),
    [false, true, true, true, true]
  );
  assert.equal(isRamadanSeason(day("11-03-2027", 3, 10)), false);
});

test("a shared link restores the city, authority and start it was made from", () => {
  const params = (url: string) => new URL(url).searchParams;
  const city = cityWithMethod(riyadh, 8);
  const start = { hijriYear: "1448", shift: -1 } as const;
  const url = ramadanTimetableUrl(city, start);
  assert.equal(
    url,
    "https://pray-times.mohammed.win/ramadan/?city=riyadh&method=8&start=-1&year=1448"
  );
  assert.deepEqual(parseRamadanTimetableParams(params(url)), { city, chooseCity: false, start });
  assert.equal(
    ramadanTimetableUrl(riyadh, { hijriYear: "1448", shift: 0 }),
    "https://pray-times.mohammed.win/ramadan/?city=riyadh"
  );
});

test("a shared link never carries a place that is not bundled", () => {
  const detected: City = { ...riyadh, id: "detected", source: "detected" };
  const url = ramadanTimetableUrl(detected);
  assert.equal(url, "https://pray-times.mohammed.win/ramadan/?choose=1");
  assert.deepEqual(parseRamadanTimetableParams(new URL(url).searchParams), { chooseCity: true });
});

test("a tampered link falls back instead of failing", () => {
  const parse = (query: string) => parseRamadanTimetableParams(new URLSearchParams(query));
  assert.deepEqual(parse("city=nowhere&method=999&start=9&year=1448"), { chooseCity: false });
  assert.deepEqual(parse("start=1"), { chooseCity: false });
  assert.deepEqual(parse("city=riyadh&method=6"), { city: riyadh, chooseCity: false });
});

test("dates stay Gregorian in both languages", () => {
  // ICU releases disagree on the comma after the weekday.
  assert.match(formatGregorianDate("08-02-2027", "en", "short"), /^Mon,? 8 Feb$/);
  assert.match(formatGregorianDate("08-02-2027", "en", "long"), /^Monday,? 8 February 2027$/);
  assert.equal(formatGregorianDate("08-02-2027", "ar", "short"), "الاثنين، ٨ فبراير");
  assert.equal(formatGregorianDate("08-02-2027", "ar", "long"), "الاثنين، ٨ فبراير ٢٠٢٧");
});
