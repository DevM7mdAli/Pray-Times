import { useTranslation } from "react-i18next";
import { addDaysToLocalDate, formatGregorianDate, localDateFor } from "@pray-times/core";
import { useLocale } from "../i18n/useLocale";

/** Writes a DD-MM-YYYY date as today, tomorrow, or the day itself. */
export function useNearDate(timeZone: string, now: Date): (date: string) => string {
  const { t } = useTranslation("today");
  const locale = useLocale();
  const today = localDateFor(timeZone, now);
  return (date) => {
    if (date === today) return t("fastToday");
    if (date === addDaysToLocalDate(today, 1)) return t("fastTomorrow");
    return formatGregorianDate(date, locale, "short");
  };
}
