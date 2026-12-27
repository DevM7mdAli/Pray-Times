import type { ReactNode } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  CITIES,
  cityName,
  followsIthnaAshariMethod,
  formatHijriDate,
  formatPrayerTime,
  formatRemainingTime,
  nextPrayerFor,
  prayerKeysForCity,
  prayerNameForCity,
  type PrayerDay,
} from "@pray-times/core";
import { useLocale } from "../../../i18n/useLocale";
import { usePreferences, useSelectedCity } from "../../../stores/preferences";
import { ICON_BASE } from "../../../styles/tokens";
import { LiveWidget } from "./LiveWidget";

const TABS = ["today", "quran", "adhkar", "qibla", "settings"] as const;

/** The mobile app's own tab bar icons. */
const TAB_ICONS: Record<(typeof TABS)[number], ReactNode> = {
  today: (
    <>
      <circle cx="12" cy="12" r="3.5" />
      <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19" />
    </>
  ),
  quran: (
    <path d="M12 6.5C10 5 7 4.5 3 4.5V18c4 0 7 .5 9 2 2-1.5 5-2 9-2V4.5c-4 0-7 .5-9 2Zm0 0V20" />
  ),
  adhkar: (
    <>
      <circle cx="12" cy="9.8" r="7" strokeDasharray="0.1 4.79" strokeWidth="3.4" />
      <path d="M12 18.4V22" />
    </>
  ),
  qibla: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.8 8.2-2.3 5.3-5.3 2.3 2.3-5.3 5.3-2.3Z" />
    </>
  ),
  settings: (
    <>
      <path d="M4 6h16M4 12h16M4 18h16" />
      <circle className="fill-white" cx="9" cy="6" r="2" />
      <circle className="fill-white" cx="15" cy="12" r="2" />
      <circle className="fill-white" cx="8" cy="18" r="2" />
    </>
  ),
};

/** The phone app's Today screen, with real times for the reader's own city. */
export function MobileProductVisual({
  day,
  loading,
  failed,
}: {
  day?: PrayerDay;
  loading: boolean;
  failed: boolean;
}) {
  const { t } = useTranslation(["landing", "common", "adhkar", "duas"]);
  const locale = useLocale();
  const city = useSelectedCity();
  const savedCities = usePreferences((state) => state.savedCities);
  const selectCity = usePreferences((state) => state.selectCity);
  const next = day ? nextPrayerFor(day) : undefined;

  const tabLabels = {
    today: t("tabs.today"),
    quran: t("tabs.quran"),
    adhkar: t(followsIthnaAshariMethod(city) ? "duas:navTitle" : "adhkar:navTitle"),
    qibla: t("tabs.qibla"),
    settings: t("tabs.settings"),
  };

  return (
    <div className="flex items-end justify-end gap-5 max-tablet:justify-center">
      <LiveWidget className="mb-12 shrink max-[1160px]:hidden" day={day} size="small" />

      <section
        className="relative w-[356px] shrink-0 overflow-hidden rounded-[48px] border-[7px] border-layl-deep bg-nur text-layl shadow-[0_30px_60px_-30px_rgba(11,23,54,0.6)] max-mobile:w-full max-mobile:max-w-[356px] max-mobile:shrink"
        aria-label={t("livePreview")}
      >
        <span
          className="absolute inset-x-0 top-3 mx-auto h-7 w-[105px] rounded-full bg-black"
          aria-hidden="true"
        />
        <div className="px-[18px] pb-4 pt-14">
          <h2 className="m-0 font-display text-22 font-bold">{t("tabs.today")}</h2>

          <label className="mt-3 flex items-center justify-between gap-3 rounded-15 border border-line bg-white ps-3.5 text-13 text-ink">
            {t("common:city")}
            <select
              className="min-h-11 min-w-0 max-w-[190px] cursor-pointer border-0 bg-transparent text-end text-13 font-bold text-layl"
              value={city.id}
              onChange={(event) => selectCity(event.target.value)}
              aria-label={t("choosePreviewCity")}
            >
              {[...CITIES, ...savedCities].map((option) => (
                <option key={option.id} value={option.id}>
                  {cityName(option, locale)}
                </option>
              ))}
            </select>
          </label>

          <div className="mt-3 min-h-[142px] rounded-20 bg-layl p-4 text-nur">
            {next && day ? (
              <>
                <span className="text-13 font-bold text-raml">
                  {next.isTomorrow ? t("common:nextPrayerTomorrow") : t("common:nextPrayer")}
                </span>
                <div className="mt-1 flex items-baseline justify-between gap-3">
                  <strong className="font-display text-27">
                    {prayerNameForCity(next.key, day.city, locale)}
                  </strong>
                  <time className="font-display text-19 text-raml">
                    {formatPrayerTime(next.time, locale)}
                  </time>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-nur/10 pt-3 text-13 text-muted">
                  <span>{t("common:remaining")}</span>
                  <strong className="text-nur">
                    {formatRemainingTime(next.minutesUntil, locale)}
                  </strong>
                </div>
              </>
            ) : (
              <p className="m-0 text-13 text-muted" role="status">
                {loading ? t("loadingDay") : failed ? t("unavailableTimes") : null}
              </p>
            )}
          </div>

          <div className="mt-3 rounded-20 border border-line bg-white p-4">
            <div className="flex items-baseline justify-between gap-3 pb-2">
              <strong className="font-display text-15">{t("schedule")}</strong>
              <span className="text-11 text-ink">
                {day ? formatHijriDate(day.hijri, locale) : ""}
              </span>
            </div>
            {prayerKeysForCity(city).map((key) => (
              <div
                className={clsx(
                  "flex items-center justify-between py-2 text-13",
                  key === next?.key
                    ? "-mx-2 rounded-10 bg-layl px-2 font-bold text-raml"
                    : "border-t border-line"
                )}
                key={key}
              >
                <span>{prayerNameForCity(key, city, locale)}</span>
                <time>{day ? formatPrayerTime(day.timings[key], locale) : ""}</time>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-5 border-t border-line bg-white px-2 pb-4 pt-2.5">
          {TABS.map((name) => (
            <span
              className={clsx(
                "grid justify-items-center gap-1 text-10",
                name === "today" ? "font-bold text-layl" : "text-ink-faint"
              )}
              key={name}
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={`${ICON_BASE} size-5 stroke-[1.8]`}
              >
                {TAB_ICONS[name]}
              </svg>
              {tabLabels[name]}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}
