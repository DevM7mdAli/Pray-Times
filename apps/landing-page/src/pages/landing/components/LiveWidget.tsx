import clsx from "clsx";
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
        className={`grid aspect-square w-[210px] content-between rounded-27 border border-line bg-white p-5 text-layl ${className}`}
      >
        <div>
          <span className="text-11 font-bold text-raml-deep">
            {next?.isTomorrow ? t("common:nextPrayerTomorrow") : t("common:nextPrayer")}
          </span>
          <strong className="mt-1 block font-display text-22">
            {next && day ? prayerNameForCity(next.key, day.city, locale) : "—"}
          </strong>
          <time className="mt-1 block font-display text-17 text-raml-deep">
            {next ? formatPrayerTime(next.time, locale) : ""}
          </time>
        </div>
        <div className="flex items-end justify-between gap-3 border-t border-line pt-3 text-11 text-ink">
          <span className="max-w-[95px] truncate">
            {day ? cityName(day.city, locale) : t("loadingDay")}
          </span>
          <strong className="text-end text-11 text-layl">
            {next ? formatRemainingTime(next.minutesUntil, locale) : ""}
          </strong>
        </div>
      </article>
    );
  }

  return (
    <article
      className={`grid min-h-[210px] grid-cols-[1fr_1px_1.2fr] gap-4 rounded-27 border border-line bg-white p-5 text-layl ${className}`}
    >
      <div className="self-center">
        <span className="text-11 font-bold text-raml-deep">
          {next?.isTomorrow ? t("common:nextPrayerTomorrow") : t("common:nextPrayer")}
        </span>
        <strong className="mt-1 block font-display text-22">
          {next && day ? prayerNameForCity(next.key, day.city, locale) : "—"}
        </strong>
        <time className="mt-1 block font-display text-17 text-raml-deep">
          {next ? formatPrayerTime(next.time, locale) : ""}
        </time>
        <p className="mb-0 mt-3 text-11 font-bold text-ink">
          {next ? formatRemainingTime(next.minutesUntil, locale) : t("loadingDay")}
        </p>
      </div>
      <span className="h-full w-px bg-line" aria-hidden="true" />
      <div className="self-center">
        <div className="grid gap-0.5">
          {rows.map((key) => (
            <div
              className={clsx(
                "flex items-center justify-between gap-4 rounded-lg px-2 py-1 text-11",
                key === nextToday && "bg-layl text-nur"
              )}
              key={key}
            >
              <span className="font-bold">
                {day ? prayerNameForCity(key, day.city, locale) : "—"}
              </span>
              <time className={key === nextToday ? "font-bold text-raml" : "text-ink"}>
                {day ? formatPrayerTime(day.timings[key], locale) : ""}
              </time>
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
