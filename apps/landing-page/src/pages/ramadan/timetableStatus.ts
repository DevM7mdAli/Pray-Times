import { VerificationError } from "@pray-times/core";

export type TimetableStatus = "ready" | "loading" | "unavailable" | "error" | "zone-mismatch";

export type TimetableRequest = {
  error: Error | null;
  isFetching: boolean;
  isSuccess: boolean;
};

/**
 * What the reader is told while there is no timetable, or once there is one.
 *
 * A failed check of today's date does not matter once the months are known, so
 * `day` only counts until then. Every month arriving without making a timetable
 * is a fact about the place, not a failure to retry.
 */
export function timetableStatus(input: {
  hasTimetable: boolean;
  day: TimetableRequest;
  months: readonly TimetableRequest[] | undefined;
}): TimetableStatus {
  if (input.hasTimetable) return "ready";
  if (input.months?.every((month) => month.isSuccess)) return "unavailable";
  const requests = input.months ?? [input.day];
  if (requests.some((request) => request.isFetching)) return "loading";
  const zoneMismatch = requests.some(
    ({ error }) => error instanceof VerificationError && error.field === "timeZone"
  );
  return zoneMismatch ? "zone-mismatch" : "error";
}
