import assert from "node:assert/strict";
import test from "node:test";
import { VerificationError } from "@pray-times/core";
import { timetableStatus } from "../src/pages/ramadan/timetableStatus.js";

const loaded = { error: null, isFetching: false, isSuccess: true };
const fetching = { error: null, isFetching: true, isSuccess: false };
const paused = { error: null, isFetching: false, isSuccess: false };
const failed = { error: new Error("offline"), isFetching: false, isSuccess: false };
const wrongZone = { ...failed, error: new VerificationError("timeZone", "zone") };

test("a complete timetable is shown whatever happens to today's request", () => {
  for (const day of [fetching, paused, failed]) {
    assert.equal(timetableStatus({ hasTimetable: true, day, months: [loaded, loaded] }), "ready");
  }
});

test("known months keep loading even when today's check has failed", () => {
  assert.equal(
    timetableStatus({ hasTimetable: false, day: failed, months: [loaded, fetching] }),
    "loading"
  );
});

test("one missing month is an error, never a partial timetable", () => {
  for (const month of [failed, paused]) {
    assert.equal(
      timetableStatus({ hasTimetable: false, day: loaded, months: [loaded, month] }),
      "error"
    );
  }
});

test("a whole Ramadan without usable times is about the place, not the connection", () => {
  for (const day of [loaded, fetching, failed]) {
    assert.equal(
      timetableStatus({ hasTimetable: false, day, months: [loaded, loaded] }),
      "unavailable"
    );
  }
});

test("a day that cannot say which months to load ends in an error, not a spinner", () => {
  for (const day of [loaded, paused, failed]) {
    assert.equal(timetableStatus({ hasTimetable: false, day, months: undefined }), "error");
  }
});

test("a zone mismatch is named wherever it is found", () => {
  assert.equal(
    timetableStatus({ hasTimetable: false, day: wrongZone, months: undefined }),
    "zone-mismatch"
  );
  assert.equal(
    timetableStatus({ hasTimetable: false, day: loaded, months: [loaded, wrongZone] }),
    "zone-mismatch"
  );
});
