import { useTranslation } from "react-i18next";
import {
  duhaWindow,
  formatPrayerTime,
  type City,
  type NightTimes,
  type PrayerDay,
} from "@pray-times/core";
import { Card } from "../../../components/Card";
import { useNearDate } from "../../../hooks/useNearDate";
import { useVoluntaryFasts } from "../../../hooks/useVoluntaryFasts";
import { useLocale } from "../../../i18n/useLocale";
import { DetailRow } from "../components/DetailRow";

/** Duha, the night, and the fasts ahead. Either card is left out when it has nothing to say. */
export function VoluntaryWorship({
  city,
  day,
  night,
  now,
}: {
  city: City;
  day: PrayerDay;
  night: NightTimes | undefined;
  now: Date;
}) {
  const { t } = useTranslation("today");
  const locale = useLocale();
  const date = useNearDate(city.timeZone, now);
  const duha = duhaWindow(day);
  const fasts = useVoluntaryFasts(city, day, now);
  if (!duha && !night && !fasts) return null;

  const time = (value: string) => <time dateTime={value}>{formatPrayerTime(value, locale)}</time>;

  return (
    <div className="mt-6 grid grid-cols-2 items-start gap-6 max-tablet:grid-cols-1">
      {duha || night ? (
        <Card className="bg-layl-soft/[0.72] p-7.5" aria-labelledby="night-title">
          <h2 className="mb-4 mt-0 font-display text-2xl font-bold" id="night-title">
            {t("nightTitle")}
          </h2>
          <dl className="m-0">
            {duha ? (
              <DetailRow
                label={t("duha")}
                note={t("duhaNote")}
                value={
                  <>
                    {time(duha.start)} – {time(duha.end)}
                  </>
                }
              />
            ) : null}
            {night ? (
              <>
                <DetailRow
                  label={t("nightMiddle")}
                  note={t("nightMiddleNote")}
                  value={time(night.middle)}
                />
                <DetailRow
                  label={t("lastThird")}
                  note={t("lastThirdNote")}
                  value={time(night.lastThird)}
                />
              </>
            ) : null}
          </dl>
        </Card>
      ) : null}

      {fasts ? (
        <Card className="bg-layl-soft/[0.72] p-7.5" aria-labelledby="fasts-title">
          <h2 className="mb-4 mt-0 font-display text-2xl font-bold" id="fasts-title">
            {t("fastsTitle")}
          </h2>
          <dl className="m-0">
            {fasts.weekly ? <DetailRow label={t("fastWeekly")} value={date(fasts.weekly)} /> : null}
            {fasts.occasions.map(({ kind, from, to }) => (
              <DetailRow
                key={kind}
                label={t(`fast.${kind}`)}
                note={t(`fastNote.${kind}`)}
                value={
                  <>
                    <span className="block">{date(from)}</span>
                    {to === from ? null : (
                      <span className="block">{t("fastUntil", { date: date(to) })}</span>
                    )}
                  </>
                }
              />
            ))}
          </dl>
          {fasts.occasions.length > 0 ? (
            <p className="mb-0 mt-3 text-11 text-muted">{t("fastsDateNote")}</p>
          ) : null}
        </Card>
      ) : null}
    </div>
  );
}
