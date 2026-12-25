import { isUnnamedPlace, nameDetectedPlace, type City } from "@pray-times/core";
import { browserApi } from "./browser-api.js";
import { readExtensionSettings, writeExtensionSettings } from "./extension-state.js";

/**
 * Names a detected place from the list packaged with the extension. Without the
 * list the place still works under its generic name.
 */
export async function withPlaceName(city: City): Promise<City> {
  if (!isUnnamedPlace(city)) return city;
  try {
    const response = await fetch(browserApi.runtime.getURL("places.json"));
    const { places } = (await response.json()) as { places: string };
    return nameDetectedPlace(city, places);
  } catch (error) {
    console.error("Could not name the detected place", error);
    return city;
  }
}

/** Names a place that was detected before places had names. */
export async function nameSavedPlace(): Promise<void> {
  const saved = (await readExtensionSettings()).savedCities.find(isUnnamedPlace);
  if (!saved) return;
  const named = await withPlaceName(saved);
  if (named === saved) return;
  // Read again, so a choice made while the list was loading is kept.
  const settings = await readExtensionSettings();
  const index = settings.savedCities.findIndex(
    (city) =>
      isUnnamedPlace(city) && city.latitude === saved.latitude && city.longitude === saved.longitude
  );
  if (index === -1) return;
  const savedCities = [...settings.savedCities];
  savedCities[index] = named;
  await writeExtensionSettings({ ...settings, savedCities });
}
