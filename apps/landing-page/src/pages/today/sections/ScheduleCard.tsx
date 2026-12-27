import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  cityName,
  dayTimeline,
  formatHijriDate,
  iqamahTimeFor,
  formatPrayerTime,
  prayerNameForCity,
  sunriseName,
  sunsetName,
  type NextPrayer,
  type PrayerDay,
} from "@pray-times/core";
import { Card } from "../../../components/Card";
import { useLocale } from "../../../i18n/useLocale";
import { usePreferences, useSelectedCity } from "../../../stores/preferences";

const ROW = "grid min-h-[57px] grid-cols-[14px_1fr_auto] items-center gap-3";

export function ScheduleCard({
  day,
  next,
  isNextToday,
}: {
  day: PrayerDay;
  next: NextPrayer | undefined;
  /** Whether the highlighted prayer belongs to this day rather than tomorrow's. */
  isNextToday: boolean;
}) {
  const { t } = useTranslation("today");
  const locale = useLocale();
  const city = useSelectedCity();
  const iqamahByCity = usePreferences((state) => state.iqamahByCity);

  return (
    <Card className="bg-white p-7.5" aria-labelledby="today-schedule-title">
      <div className="mb-4 flex items-end justify-between gap-6 max-mobile:flex-col max-mobile:items-start max-mobile:gap-2">
        <div>
          <p className="m-0 text-13 text-ink">{cityName(city, locale)}</p>
          <h2 className="m-0 mt-0.75 font-display text-2xl font-bold" id="today-schedule-title">
            {t("schedule")}
          </h2>
        </div>
        <span className="text-13 text-ink">{formatHijriDate(day.hijri, locale)}</span>
      </div>
      <div>
        {dayTimeline(day).map((entry) => {
          const isNext = entry.kind === "prayer" && entry.key === next?.key && isNextToday;
          const isMarker = entry.kind !== "prayer";
          const iqamah =
            entry.kind === "prayer" ? iqamahByCity[day.city.id]?.[entry.key] : undefined;
          return (
            <div
              className={
                isNext
                  ? `-mx-2 ${ROW} rounded-13 bg-layl px-[18px] text-nur`
                  : `${ROW} border-t border-line px-2.5`
              }
              key={entry.kind === "prayer" ? entry.key : entry.kind}
            >
              <span
                className={clsx(
                  "size-2 rounded-full border",
                  isNext ? "border-raml bg-raml" : "border-ink-faint",
                  isMarker && "invisible"
                )}
                aria-hidden="true"
              />
              <div className="grid gap-0.5">
                <strong className={isMarker ? "font-medium text-ink" : undefined}>
                  {entry.kind === "prayer"
                    ? prayerNameForCity(entry.key, day.city, locale)
                    : entry.kind === "sunrise"
                      ? sunriseName(locale)
                      : sunsetName(locale)}
                </strong>
                {entry.kind !== "prayer" ? (
                  <span className="text-13 text-ink">
                    {t(entry.kind === "sunrise" ? "sunriseNote" : "sunsetNote")}
                  </span>
                ) : iqamah ? (
                  <span className={clsx("text-13", isNext ? "text-raml" : "text-raml-deep")}>
                    {t("iqamahShort")} ·{" "}
                    {formatPrayerTime(iqamahTimeFor(entry.time, iqamah), locale)}
                  </span>
                ) : null}
              </div>
              <time className={isNext ? "font-bold text-raml" : "text-ink"} dateTime={entry.time}>
                {formatPrayerTime(entry.time, locale)}
              </time>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
