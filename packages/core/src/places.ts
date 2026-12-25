import { CURRENT_LOCATION_NAMES } from "./detect.js";
import type { City } from "./types.js";

/**
 * Naming a detected position from a list that ships with the app.
 *
 * The position is compared with the list on the device, so finding out that it
 * is in Dhahran tells nobody else. Each app loads the text of
 * `@pray-times/places` its own way and only when it has a position to name.
 */

type Place = {
  latitude: number;
  longitude: number;
  /** How far the built-up area reaches from its centre, in kilometres. */
  radius: number;
  nameEn: string;
  nameAr: string;
};

/**
 * Towns are taken as discs at this many people per square kilometre. It is only
 * an estimate, but without one a suburb of Riyadh would be named after whichever
 * village has the nearest centre.
 */
const PEOPLE_PER_SQUARE_KILOMETRE = 2500;

/** Beyond a town's edge by more than this, it is in the area of the town, not in it. */
const IN_TOWN_KM = 5;

/** Beyond this the town says too little about where the reader is. */
const NEAR_TOWN_KM = 30;

const EARTH_DIAMETER_KM = 12_742;

type Coordinates = Pick<City, "latitude" | "longitude">;

function distanceKm(from: Coordinates, to: Coordinates): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const a =
    Math.sin(radians(to.latitude - from.latitude) / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(radians(to.longitude - from.longitude) / 2) ** 2;
  return EARTH_DIAMETER_KM * Math.asin(Math.sqrt(a));
}

/** Reads the `places` text of `@pray-times/places`, one place a line. */
export function parsePlaces(text: string): Place[] {
  return text.split("\n").map((line) => {
    const [latitude, longitude, thousands, nameEn = "", nameAr] = line.split("|");
    return {
      latitude: Number(latitude),
      longitude: Number(longitude),
      radius: Math.sqrt((Number(thousands) * 1000) / (Math.PI * PEOPLE_PER_SQUARE_KILOMETRE)),
      nameEn,
      nameAr: nameAr || nameEn,
    };
  });
}

/**
 * The town a position is in or near.
 *
 * Where towns overlap, as Dammam and Saihat do, the one whose centre is closest
 * for its size wins. Outside every town it is the one whose edge is closest.
 */
export function findPlace(
  places: readonly Place[],
  at: Coordinates
): { place: Place; outside: boolean } | undefined {
  let around: { place: Place; ratio: number } | undefined;
  let beside: { place: Place; gap: number } | undefined;
  for (const place of places) {
    const distance = distanceKm(at, place);
    const gap = distance - place.radius;
    if (gap <= 0) {
      const ratio = place.radius === 0 ? 0 : distance / place.radius;
      if (!around || ratio < around.ratio) around = { place, ratio };
    } else if (!beside || gap < beside.gap) {
      beside = { place, gap };
    }
  }
  if (around) return { place: around.place, outside: false };
  if (!beside || beside.gap > NEAR_TOWN_KM) return undefined;
  return { place: beside.place, outside: beside.gap > IN_TOWN_KM };
}

/** Whether a place is still called "Current location" rather than by its name. */
export function isUnnamedPlace(city: City): boolean {
  return city.source === "detected" && city.nameEn === CURRENT_LOCATION_NAMES.nameEn;
}

/**
 * Gives a detected place the name of the town it is in, and leaves every other
 * place alone. Far from any town it keeps the generic name, which is true there.
 */
export function nameDetectedPlace(city: City, placesText: string): City {
  if (!isUnnamedPlace(city)) return city;
  const found = findPlace(parsePlaces(placesText), city);
  if (!found) return city;
  const { nameAr, nameEn } = found.place;
  return found.outside
    ? { ...city, nameAr: `محيط ${nameAr}`, nameEn: `${nameEn} area` }
    : { ...city, nameAr, nameEn };
}
