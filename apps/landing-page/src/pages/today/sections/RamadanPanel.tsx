import { useTranslation } from "react-i18next";
import {
  formatPrayerTime,
  formatRemainingTime,
  type FastingStatus,
  type PrayerDay,
} from "@pray-times/core";
import { useLocale } from "../../../i18n/useLocale";

/** Suhoor and iftar guidance, shown only while core reports a fast in progress. */
export function RamadanPanel({ day, fasting }: { day: PrayerDay; fasting: FastingStatus }) {
  const { t } = useTranslation("today");
  const locale = useLocale();

  return (
    <section
      className="mt-6 rounded-22 border border-raml bg-raml-pale px-7 py-[22px]"
      data-phase={fasting.phase}
      aria-live="polite"
    >
      {fasting.phase === "completed" ? (
        <div className="flex flex-wrap items-baseline gap-3.5">
          <strong className="font-display text-display-md leading-[1.1]">
            {t("fastCompleted")}
          </strong>
          <span className="text-13 text-ink">
            {t("fastCompletedDetail")} {formatPrayerTime(day.timings.Maghrib, locale)}
          </span>
        </div>
      ) : (
        <div className="flex flex-wrap items-baseline gap-3.5">
          <span className="text-13 text-ink">
            {fasting.phase === "suhoor" ? t("suhoorLabel") : t("iftarLabel")}
          </span>
          <strong className="font-display text-display-md leading-[1.1]">
            {formatRemainingTime(fasting.minutesUntil ?? 0, locale)}
          </strong>
          <time className="ms-auto text-xl font-bold text-layl" dateTime={fasting.time}>
            {formatPrayerTime(fasting.time ?? "", locale)}
          </time>
        </div>
      )}
    </section>
  );
}
