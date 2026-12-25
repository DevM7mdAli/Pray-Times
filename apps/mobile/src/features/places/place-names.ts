import { isUnnamedPlace, nameDetectedPlace, type City } from "@pray-times/core";

/**
 * Names a detected place from the list bundled with the app. Without the list
 * the place still works under its generic name.
 */
export async function withPlaceName(city: City): Promise<City> {
  if (!isUnnamedPlace(city)) return city;
  try {
    const { default: list } = await import("@pray-times/places/places.json");
    return nameDetectedPlace(city, list.places);
  } catch {
    return city;
  }
}
