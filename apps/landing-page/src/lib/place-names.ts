import { isUnnamedPlace, nameDetectedPlace, type City } from "@pray-times/core";
import { usePreferences } from "../stores/preferences";

/**
 * Names a detected place from the list served with the site, which is only
 * downloaded once there is a position to name. Without the list the place still
 * works under its generic name.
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

/** Names a place that was detected before places had names, or while offline. */
export async function nameSavedPlace(): Promise<void> {
  const saved = usePreferences.getState().savedCities.find(isUnnamedPlace);
  if (!saved) return;
  const named = await withPlaceName(saved);
  // The reader may have detected a new position in the meantime.
  if (named !== saved && usePreferences.getState().savedCities.includes(saved)) {
    usePreferences.getState().savePlace(named);
  }
}
