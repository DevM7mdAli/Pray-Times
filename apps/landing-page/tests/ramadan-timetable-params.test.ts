import assert from "node:assert/strict";
import test from "node:test";
import { cityById, cityWithMethod, parseRamadanTimetableParams, type City } from "@pray-times/core";
import { clearLinkedCity, sharesTimes, writeStart } from "../src/pages/ramadan/timetableParams.js";

test("a picked first day survives a reload, and the calculated one leaves no trace", () => {
  const params = new URLSearchParams("lang=ar");
  writeStart(params, { hijriYear: "1448", shift: 1 });
  assert.deepEqual(parseRamadanTimetableParams(params).start, { hijriYear: "1448", shift: 1 });
  writeStart(params, { hijriYear: "1448", shift: 0 });
  assert.equal(params.toString(), "lang=ar");
});

test("choosing a city drops the link's place but keeps its first day and the language", () => {
  const params = new URLSearchParams("lang=en&city=jeddah&method=3&choose=1&start=1&year=1448");
  clearLinkedCity(params);
  assert.equal(params.toString(), "lang=en&start=1&year=1448");
});

test("a link is the reader's own only with the same city and authority", () => {
  const riyadh = cityById("riyadh") as City;
  // Naming the default authority explicitly changes nothing about the times.
  assert.ok(sharesTimes(riyadh, cityWithMethod(riyadh, 4)));
  assert.equal(sharesTimes(riyadh, cityWithMethod(riyadh, 3)), false);
  assert.equal(sharesTimes(riyadh, cityById("jeddah") as City), false);
});
