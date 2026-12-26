import { useTranslation } from "react-i18next";
import {
  addDaysToLocalDate,
  formatGregorianDate,
  localDateFor,
  type SupportedLocale,
} from "@pray-times/core";

/** Writes a DD-MM-YYYY date as today, tomorrow, or the day itself. */
export function useNearDate(
  timeZone: string,
  now: Date,
  locale: SupportedLocale
): (date: string) => string {
  const { t } = useTranslation();
  const today = localDateFor(timeZone, now);
  return (date) => {
    if (date === today) return t("fastToday");
    if (date === addDaysToLocalDate(today, 1)) return t("fastTomorrow");
    return formatGregorianDate(date, locale, "short");
  };
}
