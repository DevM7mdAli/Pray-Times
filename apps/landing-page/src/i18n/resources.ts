import arCommon from "./locales/ar/common.json";
import arLanding from "./locales/ar/landing.json";
import arToday from "./locales/ar/today.json";
import arLocation from "./locales/ar/location.json";
import arQibla from "./locales/ar/qibla.json";
import arRamadan from "./locales/ar/ramadan.json";
import arAdhkar from "./locales/ar/adhkar.json";
import arDuas from "./locales/ar/duas.json";
import arQuran from "./locales/ar/quran.json";
import enCommon from "./locales/en/common.json";
import enLanding from "./locales/en/landing.json";
import enToday from "./locales/en/today.json";
import enLocation from "./locales/en/location.json";
import enQibla from "./locales/en/qibla.json";
import enRamadan from "./locales/en/ramadan.json";
import enAdhkar from "./locales/en/adhkar.json";
import enDuas from "./locales/en/duas.json";
import enQuran from "./locales/en/quran.json";

/** Where the language preference has been stored since before i18next. */
export const LOCALE_STORAGE_KEY = "pray-times:landing-locale";

export const NAMESPACES = [
  "common",
  "landing",
  "today",
  "location",
  "qibla",
  "ramadan",
  "adhkar",
  "duas",
  "quran",
] as const;

export const DEFAULT_NAMESPACE = "common";

export const resources = {
  ar: {
    common: arCommon,
    landing: arLanding,
    today: arToday,
    location: arLocation,
    qibla: arQibla,
    ramadan: arRamadan,
    adhkar: arAdhkar,
    duas: arDuas,
    quran: arQuran,
  },
  en: {
    common: enCommon,
    landing: enLanding,
    today: enToday,
    location: enLocation,
    qibla: enQibla,
    ramadan: enRamadan,
    adhkar: enAdhkar,
    duas: enDuas,
    quran: enQuran,
  },
} as const;
