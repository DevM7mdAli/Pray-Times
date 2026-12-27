import { useTranslation } from "react-i18next";
import {
  cityName,
  formatPrayerTime,
  formatRemainingTime,
  prayerKeysForCity,
  prayerNameForCity,
  type NextPrayer,
  type PrayerDay,
} from "@pray-times/core";
import { useLocale } from "../../../i18n/useLocale";

export function LiveWidget({
  day,
  next,
  size,
  className = "",
}: {
  day?: PrayerDay;
  next?: NextPrayer;
  size: "small" | "medium";
  className?: string;
}) {
  const { t } = useTranslation(["landing", "common"]);
  const locale = useLocale();
  const nextToday = next?.isTomorrow ? undefined : next?.key;
  const rows = day ? prayerKeysForCity(day.city) : [];

  if (size === "small") {
    return (
      <article
        className={`grid aspect-square w-[210px] content-between rounded-27 border border-nur/10 bg-layl-raised p-5 text-nur ${className}`}
      >
        <div>
          <span className="text-11 font-bold text-raml">
            {next?.isTomorrow ? t("common:nextPrayerTomorrow") : t("common:nextPrayer")}
          </span>
          <strong className="mt-1 block font-display text-22">
            {next && day ? prayerNameForCity(next.key, day.city, locale) : "—"}
          </strong>
          <time className="mt-1 block font-display text-17 text-raml">
            {next ? formatPrayerTime(next.time, locale) : ""}
          </time>
        </div>
        <div className="flex items-end justify-between gap-3 border-t border-nur/10 pt-3 text-11 text-muted">
          <span className="max-w-[95px] truncate">
            {day ? cityName(day.city, locale) : t("loadingDay")}
          </span>
          <strong className="text-end text-11 text-nur">
            {next ? formatRemainingTime(next.minutesUntil, locale) : ""}
          </strong>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`grid min-h-[210px] grid-cols-[1fr_1px_1.2fr] gap-4 rounded-27 border border-nur/10 bg-layl-raised p-5 text-nur ${className}`}
    >
      <div className="self-center">
        <span className="text-11 font-bold text-raml">
          {next?.isTomorrow ? t("common:nextPrayerTomorrow") : t("common:nextPrayer")}
        </span>
        <strong className="mt-1 block font-display text-22">
          {next && day ? prayerNameForCity(next.key, day.city, locale) : "—"}
        </strong>
        <time className="mt-1 block font-display text-17 text-raml">
          {next ? formatPrayerTime(next.time, locale) : ""}
        </time>
        <p className="mb-0 mt-3 text-11 font-bold text-muted">
          {next ? formatRemainingTime(next.minutesUntil, locale) : t("loadingDay")}
        </p>
      </div>
      <span className="h-full w-px bg-nur/10" aria-hidden="true" />
      <div className="self-center">
        <span className="text-11 font-bold text-muted">{t("schedule")}</span>
        <div className="mt-2 grid gap-1.5">
          {rows.map((key) => (
            <div className="flex items-center justify-between gap-4 text-11" key={key}>
              <span className={key === nextToday ? "font-bold text-nur" : "text-nur/80"}>
                {day ? prayerNameForCity(key, day.city, locale) : "—"}
              </span>
              <time className={key === nextToday ? "font-bold text-raml" : "text-muted"}>
                {day ? formatPrayerTime(day.timings[key], locale) : ""}
              </time>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
