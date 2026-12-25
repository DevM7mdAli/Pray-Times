import { prayerMethodForCity, type City, type RamadanStart } from "@pray-times/core";

/** Forgets the place a link named, or its request to choose one. The first day stays. */
export function clearLinkedCity(params: URLSearchParams): void {
  params.delete("city");
  params.delete("method");
  params.delete("choose");
}

export function writeStart(params: URLSearchParams, start: RamadanStart): void {
  if (start.shift === 0) {
    params.delete("start");
    params.delete("year");
    return;
  }
  params.set("start", String(start.shift));
  params.set("year", start.hijriYear);
}

/** Whether two places give the same times: the same city under the same authority. */
export function sharesTimes(left: City, right: City): boolean {
  return left.id === right.id && prayerMethodForCity(left).id === prayerMethodForCity(right).id;
}
