import assert from "node:assert/strict";
import test from "node:test";
import {
  CURRENT_LOCATION_NAMES,
  cachePrayerDay,
  cityFromCoordinates,
  isUnnamedPlace,
  nameDetectedPlace,
  prayerMethodForCity,
  readCachedPrayerDay,
  type City,
  type PrayerDay,
} from "../src/index.js";

const places = "26.29|50.11|100|Dhahran|الظهران";

const detect = (latitude: number, longitude: number, timeZone = "Asia/Riyadh") =>
  cityFromCoordinates({ latitude, longitude, timeZone });

const names = ({ nameAr, nameEn }: City) => [nameAr, nameEn];

test("naming changes nothing but the name", () => {
  const city = detect(26.29, 50.11);
  const { nameAr, nameEn, ...rest } = nameDetectedPlace(city, places);
  assert.deepEqual({ ...rest, ...CURRENT_LOCATION_NAMES }, city);
  assert.ok(nameAr && nameEn);
});

test("outside a town it says so, and far from any it stays generic", () => {
  const town = "21.50|39.20|1000|Jeddah|جدة";
  // A million people reach about 11 km out; these are 14, 28 and 56 km away.
  assert.deepEqual(names(nameDetectedPlace(detect(21.63, 39.2), town)), ["جدة", "Jeddah"]);
  assert.deepEqual(names(nameDetectedPlace(detect(21.75, 39.2), town)), [
    "محيط جدة",
    "Jeddah area",
  ]);
  const remote = detect(22, 39.2);
  assert.equal(nameDetectedPlace(remote, town), remote);
  assert.ok(isUnnamedPlace(remote));
});

test("a town without an Arabic name keeps the one it has", () => {
  const city = nameDetectedPlace(detect(40, 20), "40.00|20.00|50|Smallville|");
  assert.deepEqual(names(city), ["Smallville", "Smallville"]);
});

test("only an unnamed detected place is renamed", () => {
  const named = nameDetectedPlace(detect(26.29, 50.11), places);
  assert.equal(nameDetectedPlace(named, places), named);
  const searched: City = { ...detect(26.29, 50.11), id: "geo:1", source: "searched" };
  assert.equal(nameDetectedPlace(searched, places), searched);
});

test("a day stored before the place was named comes back under its name", () => {
  const unnamed = detect(26.29, 50.11);
  const named = nameDetectedPlace(unnamed, places);
  const entries = new Map<string, string>();
  const storage = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => void entries.set(key, value),
  };
  const day: PrayerDay = {
    city: unnamed,
    requestedDate: "31-07-2026",
    timings: {
      Fajr: "03:30",
      Dhuhr: "11:46",
      Asr: "15:13",
      Maghrib: "18:33",
      Isha: "20:03",
    },
    hijri: { day: "17", month: 2, monthAr: "صفر", monthEn: "Safar", year: "1448" },
    method: prayerMethodForCity(unnamed),
    fetchedAt: "2026-07-31T00:00:00.000Z",
  };
  cachePrayerDay(storage, day);
  assert.equal(readCachedPrayerDay(storage, named, "31-07-2026")?.city.nameEn, "Dhahran");
});
