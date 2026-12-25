import assert from "node:assert/strict";
import test from "node:test";
import {
  PRAYER_METHODS,
  addDaysToLocalDate,
  cityById,
  type City,
  type PrayerDay,
} from "@pray-times/core";
import {
  collectMonths,
  ramadanStateFor,
  type MonthResult,
} from "../src/features/prayer-times/ramadan";
import { preferencesEnvelopeSchema } from "../src/store/preferences-schema";

const riyadh = cityById("riyadh") as City;

/** February and March 2027, with a 29-day Ramadan calculated from 8 February. */
function days(): PrayerDay[] {
  return Array.from({ length: 59 }, (_, index) => {
    const [month, day] =
      index < 7 ? [8, 24 + index] : index < 36 ? [9, index - 6] : [10, index - 35];
    return {
      requestedDate: addDaysToLocalDate("01-02-2027", index),
      city: riyadh,
      method: PRAYER_METHODS[4],
      timings: { Fajr: "05:12", Dhuhr: "12:07", Asr: "15:18", Maghrib: "17:43", Isha: "19:43" },
      hijri: { day: String(day), month, monthAr: "", monthEn: "", year: "1448" },
      fetchedAt: "2027-01-01T00:00:00.000Z",
    };
  });
}

/** Exactly what version 0.1.0 writes, before the Ramadan start existed. */
function storedPreferences(extra: Record<string, unknown> = {}) {
  return {
    state: {
      locale: "ar",
      cityId: "jeddah",
      savedCities: [],
      methodOverrides: { jeddah: 3 },
      iqamahByCity: { jeddah: { Fajr: { mode: "offset", minutes: 20 } } },
      enabledPrayers: { Fajr: true, Dhuhr: false, Asr: true, Maghrib: true, Isha: true },
      notificationsEnabled: true,
      ...extra,
    },
    version: 1,
  };
}

test("preferences saved before the Ramadan start existed survive the upgrade", () => {
  const stored = storedPreferences();
  assert.deepEqual(preferencesEnvelopeSchema.parse(stored), stored);
});

test("a chosen Ramadan start is restored", () => {
  const stored = storedPreferences({ ramadanStart: { hijriYear: "1448", shift: -1 } });
  assert.deepEqual(preferencesEnvelopeSchema.parse(stored), stored);
});

test("an unreadable Ramadan start costs only itself", () => {
  for (const ramadanStart of [{ hijriYear: "1448", shift: 4 }, { shift: 1 }, "1", null]) {
    const { state } = preferencesEnvelopeSchema.parse(storedPreferences({ ramadanStart }));
    assert.equal(state.ramadanStart, undefined);
    assert.equal(state.cityId, "jeddah");
    assert.equal(state.notificationsEnabled, true);
  }
});

const loaded = (data: PrayerDay[]): MonthResult => ({ data, isPending: false, isPaused: false });
const FAILED: MonthResult = { data: undefined, isPending: false, isPaused: false };
const LOADING: MonthResult = { data: undefined, isPending: true, isPaused: false };
const PAUSED: MonthResult = { data: undefined, isPending: true, isPaused: true };
const february = () => days().slice(0, 28);
const march = () => days().slice(28);
const statusOf = (...results: MonthResult[]) => ramadanStateFor(collectMonths(results)).status;

test("a month waiting for a connection ends in the retry state, not an endless spinner", () => {
  assert.equal(statusOf(PAUSED, PAUSED), "failed");
  assert.equal(statusOf(loaded(february()), PAUSED), "failed");
  assert.equal(statusOf(loaded(february()), LOADING), "loading");
  assert.equal(statusOf(PAUSED, LOADING), "loading");
});

test("a month the timetable does not need cannot hide it", () => {
  for (const unneeded of [FAILED, LOADING, PAUSED]) {
    assert.equal(statusOf(loaded(february()), loaded(march()), unneeded), "ready");
  }
  assert.equal(statusOf(loaded(february()), FAILED), "failed");
});

test("a place without usable times is not offered a pointless retry", () => {
  const sunless = march().map((day, index) =>
    index === 3 ? { ...day, timings: { ...day.timings, Maghrib: "11:50" } } : day
  );
  assert.equal(statusOf(loaded(february()), loaded(sunless)), "no-usable-times");
  // Until everything has arrived, the fault may still be the connection.
  assert.equal(statusOf(loaded(february()), loaded(sunless), FAILED), "failed");
});

test("no months to ask for is a failure, not a verdict on the place", () => {
  assert.equal(statusOf(), "failed");
});

test("the stored start reaches the timetable", () => {
  const state = ramadanStateFor(collectMonths([loaded(days())]), { hijriYear: "1448", shift: 1 });
  assert.equal(state.status === "ready" && state.timetable.rows[0]?.date, "09-02-2027");
});
