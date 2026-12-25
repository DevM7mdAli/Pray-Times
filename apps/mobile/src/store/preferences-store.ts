import { getLocales } from "expo-localization";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import {
  CITIES,
  PRAYER_KEYS,
  cityWithMethod,
  resolveCity,
  type City,
  type IqamahTimeSetting,
  type PrayerKey,
  type PrayerMethodId,
  type RamadanStart,
  type SupportedLocale,
} from "@pray-times/core";
import { appStorage } from "@/lib/storage";
import {
  preferencesDataSchema,
  preferencesEnvelopeSchema,
  type PreferencesData,
} from "@/store/preferences-schema";

export type { PreferencesData };

export const PREFERENCES_STORAGE_KEY = "pray-times:mobile-preferences:v1";

type PreferencesStore = PreferencesData & {
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  setLocale: (locale: SupportedLocale) => void;
  selectCity: (cityId: string) => void;
  saveCity: (city: City) => void;
  setMethodOverride: (cityId: string, methodId?: PrayerMethodId) => void;
  setIqamahSetting: (cityId: string, key: PrayerKey, setting?: IqamahTimeSetting) => void;
  setPrayerEnabled: (key: PrayerKey, enabled: boolean) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setRamadanStart: (start: RamadanStart) => void;
};

const ALL_PRAYERS_ENABLED: Record<PrayerKey, boolean> = {
  Fajr: true,
  Dhuhr: true,
  Asr: true,
  Maghrib: true,
  Isha: true,
};

function deviceLocale(): SupportedLocale {
  return getLocales().some((locale) => locale.languageCode === "ar") ? "ar" : "en";
}

const initialPreferences: PreferencesData = {
  locale: deviceLocale(),
  cityId: "riyadh",
  savedCities: [],
  methodOverrides: {},
  iqamahByCity: {},
  enabledPrayers: ALL_PRAYERS_ENABLED,
  notificationsEnabled: false,
};

/** Zustand does not validate JSON persistence itself; reject corrupt or stale state at the boundary. */
const validatedStorage: StateStorage = {
  async getItem(name) {
    try {
      const raw = await appStorage.getItem(name);
      if (!raw) return null;
      const parsed = preferencesEnvelopeSchema.safeParse(JSON.parse(raw));
      return parsed.success ? JSON.stringify(parsed.data) : null;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => appStorage.setItem(name, value),
  removeItem: (name) => appStorage.removeItem(name),
};

export const usePreferencesStore = create<PreferencesStore>()(
  persist(
    (set) => ({
      ...initialPreferences,
      hasHydrated: false,
      setHasHydrated: (hasHydrated) => set({ hasHydrated }),
      setLocale: (locale) => set({ locale }),
      selectCity: (cityId) => set({ cityId }),
      saveCity: (city) =>
        set((state) => {
          const index = state.savedCities.findIndex((item) => item.id === city.id);
          const savedCities = index === -1 ? [...state.savedCities, city] : [...state.savedCities];
          if (index !== -1) savedCities[index] = city;
          return { savedCities };
        }),
      setMethodOverride: (cityId, methodId) =>
        set((state) => {
          const methodOverrides = { ...state.methodOverrides };
          if (methodId === undefined) delete methodOverrides[cityId];
          else methodOverrides[cityId] = methodId;
          return { methodOverrides };
        }),
      setIqamahSetting: (cityId, key, setting) =>
        set((state) => {
          const iqamahByCity = { ...state.iqamahByCity };
          const citySettings = { ...(iqamahByCity[cityId] ?? {}) };
          if (setting) citySettings[key] = setting;
          else delete citySettings[key];
          if (Object.keys(citySettings).length === 0) delete iqamahByCity[cityId];
          else iqamahByCity[cityId] = citySettings;
          return { iqamahByCity };
        }),
      setPrayerEnabled: (key, enabled) =>
        set((state) => ({ enabledPrayers: { ...state.enabledPrayers, [key]: enabled } })),
      setNotificationsEnabled: (notificationsEnabled) => set({ notificationsEnabled }),
      setRamadanStart: (ramadanStart) => set({ ramadanStart }),
    }),
    {
      name: PREFERENCES_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => validatedStorage),
      partialize: (state) => ({
        locale: state.locale,
        cityId: state.cityId,
        savedCities: state.savedCities,
        methodOverrides: state.methodOverrides,
        iqamahByCity: state.iqamahByCity,
        enabledPrayers: state.enabledPrayers,
        notificationsEnabled: state.notificationsEnabled,
        ramadanStart: state.ramadanStart,
      }),
      migrate: (persisted) => {
        const parsed = preferencesDataSchema.safeParse(persisted);
        return parsed.success ? parsed.data : initialPreferences;
      },
      onRehydrateStorage: () => (state) => state?.setHasHydrated(true),
    }
  )
);

/**
 * Reads persisted preferences directly from storage for headless contexts
 * (background sync tasks, Android widget updates) where Zustand hydration has
 * not run.
 */
export async function readPersistedPreferences(): Promise<PreferencesData> {
  try {
    const raw = await appStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return initialPreferences;
    const parsed = preferencesEnvelopeSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data.state : initialPreferences;
  } catch {
    return initialPreferences;
  }
}

export function selectedCityForPreferences(
  state: Pick<PreferencesData, "cityId" | "savedCities" | "methodOverrides">
): City {
  const base = resolveCity(state.cityId, state.savedCities) ?? CITIES[0]!;
  return cityWithMethod(base, state.methodOverrides[base.id]);
}

export { PRAYER_KEYS };
