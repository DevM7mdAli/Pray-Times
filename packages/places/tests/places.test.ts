import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  CITIES,
  cityFromCoordinates,
  nameDetectedPlace,
  parsePlaces,
  type City,
} from "@pray-times/core";

const { places } = JSON.parse(readFileSync(new URL("../places.json", import.meta.url), "utf8")) as {
  places: string;
};

const detect = (latitude: number, longitude: number, timeZone = "Asia/Riyadh") =>
  cityFromCoordinates({ latitude, longitude, timeZone });

const names = ({ nameAr, nameEn }: City) => [nameAr, nameEn];

test("a detected place is named after the town it is in", () => {
  const cases: [string, City, string, string][] = [
    ["Riyadh, 20 km north of the centre", detect(24.85, 46.64), "الرياض", "Riyadh"],
    ["Dhahran, between Khobar and Dammam", detect(26.29, 50.11), "الظهران", "Dhahran"],
    ["Khobar", detect(26.28, 50.21), "الخبر", "Khobar"],
    ["Saihat, within Dammam's reach", detect(26.48, 50.04), "سيهات", "Saihat"],
    ["Mina", detect(21.41, 39.89), "مكة المكرمة", "Makkah"],
    ["Madinah", detect(24.49, 39.58), "المدينة المنورة", "Madinah"],
    ["Giza, not Cairo", detect(29.99, 31.17, "Africa/Cairo"), "الجيزة", "Giza"],
    ["Paris, not an arrondissement", detect(48.84, 2.3, "Europe/Paris"), "باريس", "Paris"],
    ["London", detect(51.51, -0.13, "Europe/London"), "لندن", "London"],
  ];
  for (const [where, city, nameAr, nameEn] of cases) {
    assert.deepEqual(names(nameDetectedPlace(city, places)), [nameAr, nameEn], where);
  }
});

test("every bundled city is in the list under its own name", () => {
  const listed = new Set(parsePlaces(places).map((place) => `${place.nameEn}|${place.nameAr}`));
  for (const city of CITIES) assert.ok(listed.has(`${city.nameEn}|${city.nameAr}`), city.nameEn);
});
