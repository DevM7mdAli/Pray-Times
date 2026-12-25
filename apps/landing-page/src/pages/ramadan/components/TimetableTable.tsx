import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  arabicNumerals,
  cityName,
  formatGregorianDate,
  parseTime,
  prayerKeysForCity,
  prayerNameForCity,
  type City,
  type RamadanTimetable,
  type SupportedLocale,
} from "@pray-times/core";
import { useLocale } from "../../../i18n/useLocale";

const CELL =
  "border-b border-nur/10 px-3 py-2.5 text-start max-tablet:px-1.5 max-mobile:px-0.5 max-mobile:py-1.5 print:border-black/20 print:px-1.5 print:py-1";
const HEAD =
  "sticky top-0 border-b border-nur/25 bg-layl px-3 py-2.5 text-start align-top font-bold max-tablet:px-1.5 max-mobile:px-0.5 max-mobile:text-11 print:static print:border-black print:bg-transparent print:px-1.5 print:py-1";

/** Twelve-hour without the period: the column already says which half of the day it is. */
function columnTime(value: string, locale: SupportedLocale): string {
  const { hour, minute } = parseTime(value);
  const text = `${hour % 12 || 12}:${String(minute).padStart(2, "0")}`;
  return locale === "ar" ? arabicNumerals(text) : text;
}

/** Two lines on a narrow screen, so every row breaks at the same place and the times keep their width. */
function DateLabel({ date, locale }: { date: string; locale: SupportedLocale }) {
  const [weekday = "", ...rest] = formatGregorianDate(date, locale, "short").split(" ");
  return (
    <>
      {weekday.replace(/[,،]$/, "")} <span className="max-mobile:block">{rest.join(" ")}</span>
    </>
  );
}

export function TimetableTable({
  city,
  timetable,
  today,
  lastDayNoteId,
}: {
  city: City;
  timetable: RamadanTimetable;
  /** DD-MM-YYYY in the city's time zone. */
  today: string;
  /** The element that explains the asterisk on day 30. */
  lastDayNoteId: string;
}) {
  const { t } = useTranslation("ramadan");
  const locale = useLocale();
  const prayers = prayerKeysForCity(city);

  return (
    <table className="mt-6 w-full border-separate border-spacing-0 text-15 tabular-nums leading-normal max-mobile:text-13 print:mt-3 print:text-13 print:leading-tight">
      <caption className="sr-only">{t("caption", { city: cityName(city, locale) })}</caption>
      <thead>
        <tr>
          <th className={HEAD} scope="col">
            {t("day")}
          </th>
          <th className={HEAD} scope="col">
            {t("date")}
          </th>
          <th className={HEAD} scope="col">
            {t("imsak")}
          </th>
          {prayers.map((key) => (
            <th className={HEAD} scope="col" key={key}>
              {prayerNameForCity(key, city, locale)}
              {key === "Maghrib" ? <span className="block font-normal">{t("iftar")}</span> : null}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {timetable.rows.map((row) => {
          const isToday = row.date === today;
          return (
            <tr
              className={clsx(isToday && "bg-raml/15 print:bg-transparent")}
              key={row.number}
              aria-current={isToday ? "date" : undefined}
            >
              <th
                className={clsx(CELL, "font-bold")}
                scope="row"
                aria-describedby={row.onlyIfCompleted ? lastDayNoteId : undefined}
              >
                {locale === "ar" ? arabicNumerals(row.number) : row.number}
                {row.onlyIfCompleted ? "*" : null}
              </th>
              <td className={clsx(CELL, "whitespace-nowrap max-mobile:text-11")}>
                <DateLabel date={row.date} locale={locale} />
                {isToday ? (
                  <strong className="ms-2 text-raml max-mobile:ms-0 max-mobile:block print:hidden">
                    {t("todayMark")}
                  </strong>
                ) : null}
              </td>
              <td className={CELL}>
                {row.imsak ? (
                  <time dateTime={row.imsak}>{columnTime(row.imsak, locale)}</time>
                ) : (
                  <>
                    <span aria-hidden="true">—</span>
                    <span className="sr-only">{t("imsakMissing")}</span>
                  </>
                )}
              </td>
              {prayers.map((key) => (
                <td
                  className={clsx(
                    CELL,
                    key === "Fajr" || key === "Maghrib"
                      ? "font-bold"
                      : "text-muted print:text-black"
                  )}
                  key={key}
                >
                  <time dateTime={row.timings[key]}>{columnTime(row.timings[key], locale)}</time>
                </td>
              ))}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
