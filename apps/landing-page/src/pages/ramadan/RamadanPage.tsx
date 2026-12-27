import clsx from "clsx";
import { useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  RAMADAN_START_SHIFTS,
  addDaysToLocalDate,
  arabicNumerals,
  cityById,
  cityName,
  formatGregorianDate,
  isUnnamedPlace,
  parseRamadanTimetableParams,
  prayerMethodForCity,
  prayerMethodName,
  type RamadanStartShift,
} from "@pray-times/core";
import { SiteFooter } from "../../components/SiteFooter";
import { useDocumentLocale, useLocale } from "../../i18n/useLocale";
import { useSelectedCity } from "../../stores/preferences";
import { LocationPicker } from "../today/components/LocationPicker";
import { SiteHeader } from "../../components/SiteHeader";
import { TimetableActions } from "./components/TimetableActions";
import { TimetableTable } from "./components/TimetableTable";
import { clearLinkedCity, sharesTimes, writeStart } from "./timetableParams";
import { useRamadanTimetable } from "./useRamadanTimetable";

const LAST_DAY_NOTE_ID = "ramadan-last-day-note";

export function RamadanPage() {
  const { t } = useTranslation(["ramadan", "today"]);
  const locale = useLocale();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const link = parseRamadanTimetableParams(searchParams);
  const ownCity = useSelectedCity();
  // A link only decides what this page shows. It never becomes the reader's city.
  const city = link.city ?? ownCity;
  const showsLinkedCity = !sharesTimes(city, ownCity);
  const { today, timetable, status, retry } = useRamadanTimetable(city, link.start, {
    persistDay: !showsLinkedCity,
  });
  const [pickerOpen, setPickerOpen] = useState(link.chooseCity);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const name = cityName(city, locale);
  const method = prayerMethodForCity(city);
  const year = timetable?.hijriYear;
  const title = year
    ? t("titleYear", { year: locale === "ar" ? arabicNumerals(year) : year })
    : t("title");
  // A searched or detected place is not named outside the page itself.
  const publicTitle = cityById(city.id) ? `${title} – ${name}` : title;

  // Also the file name a browser suggests for the PDF.
  useDocumentLocale({ title: publicTitle });

  // Starts from the address bar, not the router's copy: useDocumentLocale writes
  // ?lang= there without telling the router.
  const updateParams = (change: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(window.location.search);
    change(params);
    void navigate({ search: params.toString() }, { replace: true, preventScrollReset: true });
  };
  const showOwnCity = () => {
    updateParams(clearLinkedCity);
    // The button removes itself, so focus goes to what it changed.
    headingRef.current?.focus();
  };

  const first = timetable?.rows[0];
  const last = timetable?.rows.at(-1);

  return (
    <div className="min-h-screen bg-nur text-layl antialiased print:min-h-0 print:bg-white print:text-black">
      <div className="print:hidden">
        <SiteHeader />
      </div>

      <main className="mx-auto w-shell-today pb-14 pt-10 max-mobile:w-[calc(100%-28px)] max-mobile:pt-7 print:w-full print:p-0">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <div>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="m-0 font-display text-29 font-bold leading-snug max-mobile:text-22 print:text-22"
            >
              {title}
              <span
                className={clsx(
                  "block text-ink print:text-black",
                  isUnnamedPlace(city) && "print:hidden"
                )}
              >
                {name}
              </span>
            </h1>
            {first && last ? (
              <p className="mb-0 mt-2 print:text-13">
                {formatGregorianDate(first.date, locale, "long")} –{" "}
                {formatGregorianDate(last.date, locale, "long")}
              </p>
            ) : null}
            <p className="m-0 text-ink print:text-13 print:text-black">
              {t("method", { method: prayerMethodName(method, locale) })}
            </p>
          </div>
          {timetable ? (
            <TimetableActions
              key={`${city.id}:${method.id}:${timetable.startShift}`}
              city={city}
              start={{ hijriYear: timetable.hijriYear, shift: timetable.startShift }}
              title={publicTitle}
            />
          ) : null}
        </div>

        {showsLinkedCity ? (
          <p className="mb-0 mt-5 print:hidden">
            {t("linkNotice")}{" "}
            <button
              className="cursor-pointer border-0 bg-transparent p-0 text-layl underline decoration-fajr decoration-2 underline-offset-4"
              type="button"
              onClick={showOwnCity}
            >
              {t("showMine", { city: cityName(ownCity, locale) })}
            </button>
          </p>
        ) : null}

        {link.chooseCity ? <p className="mb-0 mt-5 print:hidden">{t("chooseCity")}</p> : null}

        <div className="mt-6 flex flex-wrap items-start gap-x-10 gap-y-4 print:hidden">
          {timetable ? (
            <div className="grid gap-1.5">
              <label className="text-13" htmlFor="ramadan-start">
                {t("startLabel")}
              </label>
              <select
                className="min-h-11 w-full rounded-10 border border-line-strong bg-white px-3 text-layl"
                id="ramadan-start"
                aria-describedby="ramadan-start-help"
                value={timetable.startShift}
                onChange={(event) =>
                  updateParams((params) =>
                    writeStart(params, {
                      hijriYear: timetable.hijriYear,
                      shift: Number(event.target.value) as RamadanStartShift,
                    })
                  )
                }
              >
                {RAMADAN_START_SHIFTS.map((shift) => (
                  <option key={shift} value={shift}>
                    {formatGregorianDate(
                      addDaysToLocalDate(timetable.calculatedStart, shift),
                      locale,
                      "long"
                    )}
                    {shift === 0 ? ` (${t("calculated")})` : ""}
                  </option>
                ))}
              </select>
              <p className="m-0 text-13 text-ink" id="ramadan-start-help">
                {t("startHelp")}
              </p>
            </div>
          ) : null}
          <details
            className="max-mobile:w-full"
            open={pickerOpen}
            onToggle={(event) => setPickerOpen(event.currentTarget.open)}
          >
            <summary className="w-fit cursor-pointer py-2.5 font-bold text-layl">
              {t("changeCity")}
            </summary>
            <div className="pt-2">
              <LocationPicker
                shownCityId={link.chooseCity ? "" : link.city?.id}
                onPick={() => updateParams(clearLinkedCity)}
              />
            </div>
          </details>
        </div>

        {timetable ? (
          <>
            <TimetableTable
              city={city}
              timetable={timetable}
              today={today}
              lastDayNoteId={LAST_DAY_NOTE_ID}
            />
            <div className="mt-4 grid gap-1 text-13 text-ink print:mt-2 print:gap-0 print:text-11 print:text-black">
              <p className="m-0" id={LAST_DAY_NOTE_ID}>
                * {t("lastDayNote")}
              </p>
              <p className="m-0">{t("imsakNote")}</p>
              {timetable.startShift === 0 ? (
                <p className="m-0 hidden print:block">{t("calculatedNote")}</p>
              ) : null}
              <p className="m-0">{t("accuracy")}</p>
              <p className="m-0 hidden print:block">pray-times.mohammed.win/ramadan</p>
            </div>
          </>
        ) : status === "loading" ? (
          <p className="mt-10" role="status">
            {t("loading")}
          </p>
        ) : status === "unavailable" ? (
          <div className="mt-10" role="status">
            <h2 className="m-0 text-19 font-bold">{t("unavailableTitle")}</h2>
            <p className="mb-0 mt-1 max-w-prose text-ink">{t("unavailableBody")}</p>
          </div>
        ) : (
          <div className="mt-10" role="alert">
            <h2 className="m-0 text-19 font-bold">
              {status === "zone-mismatch" ? t("today:errorZoneTitle") : t("errorTitle")}
            </h2>
            <p className="mb-4 mt-1 max-w-prose text-ink">
              {status === "zone-mismatch" ? t("today:errorZoneBody") : t("errorBody")}
            </p>
            <button
              className="min-h-11 cursor-pointer rounded-10 border-0 bg-raml px-4 text-13 font-bold text-layl hover:bg-raml-pale"
              type="button"
              onClick={retry}
            >
              {t("today:retry")}
            </button>
          </div>
        )}
      </main>

      <div className="print:hidden">
        <SiteFooter />
      </div>
    </div>
  );
}
