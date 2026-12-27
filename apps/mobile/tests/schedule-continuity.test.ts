import assert from "node:assert/strict";
import test from "node:test";
import {
  cityById,
  cityWithMethod,
  daysInMonth,
  parsePrayerMonthResponse,
  type City,
  type PrayerDay,
} from "@pray-times/core";
import {
  MONTH_REFRESH_INTERVAL_MS,
  ensureUpcomingPrayerDaysWithDeps,
  loadPrayerMonthWithDeps,
  prayerMonthCacheKey,
  type AsyncKeyValueStorage,
} from "../src/features/prayer-times/calendar-store";
import {
  MAX_SCHEDULED_NOTIFICATIONS,
  buildDesiredNotifications,
  planNotificationReconciliation,
} from "../src/features/notifications/planner";
import {
  buildWidgetPayload,
  pickNextEntry,
  remainingCachedDays,
  resolveWidgetState,
  type WidgetPayload,
} from "../src/widgets/payload";

const riyadh = cityById("riyadh") as City;

function createMemoryStorage(): AsyncKeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    async getItem(key) {
      return map.get(key) ?? null;
    },
    async setItem(key, value) {
      map.set(key, value);
    },
    async removeItem(key) {
      map.delete(key);
    },
  };
}

function makeVerifiedMonth(city: City, year: number, month: number): PrayerDay[] {
  const count = daysInMonth(year, month);
  const monthText = String(month).padStart(2, "0");
  const payload = {
    code: 200,
    status: "OK",
    data: Array.from({ length: count }, (_, index) => {
      const dayNumber = index + 1;
      const dayText = String(dayNumber).padStart(2, "0");
      // Shift Fajr by 1 minute every 3 days so distinct days have distinct times.
      const fajrMinute = 40 + (dayNumber % 15);
      return {
        timings: {
          Fajr: `04:${String(fajrMinute).padStart(2, "0")} (+03)`,
          Sunrise: "06:00 (+03)",
          Sunset: "17:13 (+03)",
          Dhuhr: "11:37 (+03)",
          Asr: "14:50 (+03)",
          Maghrib: "17:13 (+03)",
          Isha: "18:43 (+03)",
        },
        date: {
          gregorian: { date: `${dayText}-${monthText}-${year}` },
          hijri: {
            day: String(dayNumber),
            month: { number: 5, ar: "جُمادى الأولى", en: "Jumada al-ula" },
            year: "1448",
          },
        },
        meta: {
          latitude: city.latitude,
          longitude: city.longitude,
          timezone: city.timeZone,
          method: { id: city.methodId ?? 4, name: "Umm Al-Qura University, Makkah" },
        },
      };
    }),
  };
  return parsePrayerMonthResponse(payload, city, year, month, "2026-11-22T00:00:00.000Z");
}

test("calendar store fetches current and next month across year rollover and reuses cache on later days", async () => {
  const storage = createMemoryStorage();
  const fetched: string[] = [];
  const fetchMonth = async (city: City, { year, month }: { year: number; month: number }) => {
    fetched.push(`${year}-${month}`);
    return makeVerifiedMonth(city, year, month);
  };

  // Dec 20, 2026 -> loads Dec 2026 + Jan 2027 (12 days + 31 days = 43 upcoming days).
  const first = await ensureUpcomingPrayerDaysWithDeps(riyadh, {
    storage,
    fetchMonth,
    now: new Date("2026-12-20T08:00:00+03:00"),
  });
  assert.deepEqual(fetched, ["2026-12", "2027-1"]);
  assert.equal(first.today?.requestedDate, "20-12-2026");
  assert.equal(first.tomorrow?.requestedDate, "21-12-2026");
  assert.equal(first.days.length, 43);
  assert.equal(first.days[first.days.length - 1]?.requestedDate, "31-01-2027");

  // 5 days later (Dec 25) -> zero network calls, still served from verified cache.
  const second = await ensureUpcomingPrayerDaysWithDeps(riyadh, {
    storage,
    fetchMonth,
    now: new Date("2026-12-25T08:00:00+03:00"),
  });
  assert.deepEqual(fetched, ["2026-12", "2027-1"]);
  assert.equal(second.today?.requestedDate, "25-12-2026");
  assert.equal(second.days.length, 38);
});

test("calendar store falls back to verified cached month when offline after refresh interval", async () => {
  const storage = createMemoryStorage();
  await loadPrayerMonthWithDeps(riyadh, 2026, 11, {
    storage,
    fetchMonth: async (city, { year, month }) => makeVerifiedMonth(city, year, month),
    now: new Date("2026-11-01T08:00:00+03:00"),
  });

  // 10 days later (past the 7-day soft refresh) while offline: returns cached month instead of failing.
  const offline = await loadPrayerMonthWithDeps(riyadh, 2026, 11, {
    storage,
    fetchMonth: async () => {
      throw new Error("network unavailable");
    },
    now: new Date(Date.parse("2026-11-01T08:00:00+03:00") + MONTH_REFRESH_INTERVAL_MS + 60_000),
  });
  assert.equal(offline.length, 30);
  assert.equal(offline[10]?.requestedDate, "11-11-2026");
});

test("calendar store invalidates cache on method or coordinate change and prunes old months", async () => {
  const storage = createMemoryStorage();
  // Seed an old month (Sep 2026) and Nov 2026.
  await loadPrayerMonthWithDeps(riyadh, 2026, 9, {
    storage,
    fetchMonth: async (city, { year, month }) => makeVerifiedMonth(city, year, month),
    now: new Date("2026-09-10T08:00:00+03:00"),
  });
  assert.ok(storage.map.has(prayerMonthCacheKey(riyadh.id, 2026, 9)));

  // Writing Nov 2026 prunes Sep 2026 (older than Oct 2026).
  await loadPrayerMonthWithDeps(riyadh, 2026, 11, {
    storage,
    fetchMonth: async (city, { year, month }) => makeVerifiedMonth(city, year, month),
    now: new Date("2026-11-22T08:00:00+03:00"),
  });
  assert.equal(storage.map.has(prayerMonthCacheKey(riyadh.id, 2026, 9)), false);
  assert.equal(storage.map.has(prayerMonthCacheKey(riyadh.id, 2026, 11)), true);

  // Switching calculation method misses cache and refetches with the new method.
  let refetched = false;
  const mwlRiyadh = cityWithMethod(riyadh, 3);
  const days = await loadPrayerMonthWithDeps(mwlRiyadh, 2026, 11, {
    storage,
    fetchMonth: async (city, { year, month }) => {
      refetched = true;
      return makeVerifiedMonth(city, year, month);
    },
    now: new Date("2026-11-22T09:00:00+03:00"),
  });
  assert.equal(refetched, true);
  assert.equal(days[0]?.method.id, 3);
});

test("multi-day widget payload rolls over at midnight and stays accurate weeks later without reopening the app", () => {
  const nov = makeVerifiedMonth(riyadh, 2026, 11);
  const dec = makeVerifiedMonth(riyadh, 2026, 12);
  const upcoming = [...nov.slice(21), ...dec]; // Nov 22 -> Dec 31 (40 days)
  const payload = buildWidgetPayload({
    days: upcoming,
    city: riyadh,
    locale: "en",
    isRtl: false,
    iqamahByCity: {},
    updatedAt: Date.parse("2026-11-22T10:00:00+03:00"),
  });

  assert.equal(payload.version, 2);
  assert.equal(payload.days?.length, 40);

  // Day 1 afternoon (Nov 22, 13:00): active day is Nov 22, next is Asr today.
  const day1Afternoon = resolveWidgetState(payload, Date.parse("2026-11-22T13:00:00+03:00"));
  assert.equal(day1Afternoon.activeDay.date, "22-11-2026");
  assert.equal(day1Afternoon.nextPrayer?.key, "Asr");
  assert.equal(day1Afternoon.nextPrayer?.isTomorrow, false);

  // Day 1 night after Isha (Nov 22, 21:00): still Nov 22 schedule, next prayer is tomorrow's Fajr.
  const day1Night = resolveWidgetState(payload, Date.parse("2026-11-22T21:00:00+03:00"));
  assert.equal(day1Night.activeDay.date, "22-11-2026");
  assert.equal(day1Night.nextPrayer?.key, "Fajr");
  assert.equal(day1Night.nextPrayer?.isTomorrow, true);

  // Day 2 exact midnight (Nov 23, 00:00): flips automatically to Nov 23 schedule and "Next prayer" (not tomorrow).
  const day2Midnight = resolveWidgetState(payload, Date.parse("2026-11-23T00:00:00+03:00"));
  assert.equal(day2Midnight.activeDay.date, "23-11-2026");
  assert.equal(day2Midnight.nextPrayer?.key, "Fajr");
  assert.equal(day2Midnight.nextPrayer?.isTomorrow, false);

  // Day 25 without opening the app (Dec 16, 12:00): shows Dec 16 schedule and Dec 16 Asr.
  const day25 = resolveWidgetState(payload, Date.parse("2026-12-16T12:00:00+03:00"));
  assert.equal(day25.activeDay.date, "16-12-2026");
  assert.equal(day25.nextPrayer?.key, "Asr");
  assert.equal(day25.nextPrayer?.isTomorrow, false);
  assert.equal(remainingCachedDays(payload, Date.parse("2026-12-16T12:00:00+03:00")), 16);

  // After the final cached prayer on Dec 31, pickNextEntry cleanly returns undefined.
  assert.equal(pickNextEntry(payload, Date.parse("2026-12-31T21:00:00+03:00")), undefined);
  assert.equal(remainingCachedDays(payload, Date.parse("2027-01-01T00:00:00+03:00")), 0);
});

test("the Hijri date widget gets each day's own date in the reader's digits", () => {
  const days = makeVerifiedMonth(riyadh, 2026, 11).slice(21, 23);
  const payloadFor = (locale: "ar" | "en") =>
    buildWidgetPayload({ days, city: riyadh, locale, isRtl: locale === "ar", iqamahByCity: {} });

  for (const [index, day] of days.entries()) {
    const en = payloadFor("en").days?.[index]?.hijri;
    assert.deepEqual(en, {
      day: String(Number(day.hijri.day)),
      month: day.hijri.monthEn,
      year: `${day.hijri.year} AH`,
    });
    const ar = payloadFor("ar").days?.[index]?.hijri;
    assert.equal(ar?.month, day.hijri.monthAr);
    assert.match(ar?.day ?? "", /^[٠-٩]+$/);
    assert.match(ar?.year ?? "", /^[٠-٩]+ هـ$/);
  }
});

test("legacy v1 two-day widget payload still resolves safely after upgrade", () => {
  const nov = makeVerifiedMonth(riyadh, 2026, 11);
  const full = buildWidgetPayload({
    days: [nov[21]!, nov[22]!],
    city: riyadh,
    locale: "en",
    isRtl: false,
    iqamahByCity: {},
  });
  const legacy: WidgetPayload = {
    locale: full.locale,
    isRtl: full.isRtl,
    cityName: full.cityName,
    hijriDate: full.hijriDate,
    updatedAt: full.updatedAt,
    today: { date: full.today.date, prayers: full.today.prayers, timeline: full.today.timeline },
    tomorrow: {
      date: full.tomorrow.date,
      prayers: full.tomorrow.prayers,
      timeline: full.tomorrow.timeline,
    },
  };
  const next = pickNextEntry(legacy, Date.parse("2026-11-23T12:00:00+03:00"));
  assert.equal(next?.key, "Asr");
});

test("notification planner schedules 12 days capped at 60 and diffs idempotently", () => {
  const nov = makeVerifiedMonth(riyadh, 2026, 11);
  const dec = makeVerifiedMonth(riyadh, 2026, 12);
  const days = [...nov.slice(21), ...dec];
  const allEnabled = { Fajr: true, Dhuhr: true, Asr: true, Maghrib: true, Isha: true } as const;

  const day1Desired = buildDesiredNotifications({
    days,
    city: riyadh,
    locale: "en",
    enabledPrayers: allEnabled,
    now: new Date("2026-11-22T01:00:00+03:00"),
  });
  assert.equal(day1Desired.length, MAX_SCHEDULED_NOTIFICATIONS);
  assert.equal(day1Desired[0]?.id, "pray-times:prayer:riyadh:22-11-2026:Fajr");
  assert.equal(day1Desired[59]?.id, "pray-times:prayer:riyadh:03-12-2026:Isha");

  // Reconciling again with identical pending state is a complete no-op.
  const pending = day1Desired.map((item) => ({
    identifier: item.id,
    prayerAlarmId: item.id,
    prayerAlarmSignature: item.signature,
  }));
  const noOp = planNotificationReconciliation({
    desired: day1Desired,
    pending,
    storedIds: day1Desired.map((item) => item.id),
  });
  assert.equal(noOp.toCancel.length, 0);
  assert.equal(noOp.toSchedule.length, 0);
  assert.equal(noOp.keptIds.length, 60);

  // One day later: 5 alarms already fired and left pending; planner schedules ONLY the 5 new alarms for Dec 4.
  const day2Desired = buildDesiredNotifications({
    days,
    city: riyadh,
    locale: "en",
    enabledPrayers: allEnabled,
    now: new Date("2026-11-23T01:00:00+03:00"),
  });
  const day2Pending = pending.slice(5);
  const topUp = planNotificationReconciliation({
    desired: day2Desired,
    pending: day2Pending,
    storedIds: day1Desired.map((item) => item.id),
  });
  assert.equal(topUp.keptIds.length, 55);
  assert.equal(topUp.toSchedule.length, 5);
  assert.equal(topUp.toSchedule[0]?.id, "pray-times:prayer:riyadh:04-12-2026:Fajr");

  // Switching locale to Arabic invalidates signatures and replaces all 60 cleanly.
  const arabicDesired = buildDesiredNotifications({
    days,
    city: riyadh,
    locale: "ar",
    enabledPrayers: allEnabled,
    now: new Date("2026-11-22T01:00:00+03:00"),
  });
  const localeSwitch = planNotificationReconciliation({
    desired: arabicDesired,
    pending,
    storedIds: day1Desired.map((item) => item.id),
  });
  assert.equal(localeSwitch.keptIds.length, 0);
  assert.equal(localeSwitch.toCancel.length, 60);
  assert.equal(localeSwitch.toSchedule.length, 60);
});
