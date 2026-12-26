import { useTranslation } from "react-i18next";
import {
  followsIthnaAshariMethod,
  occasionsFor,
  type City,
  type PrayerDay,
} from "@pray-times/core";
import { Card } from "../../../components/Card";
import { useMonthsAhead } from "../../../hooks/useMonthsAhead";
import { useNearDate } from "../../../hooks/useNearDate";
import { DetailRow } from "../components/DetailRow";

/** The next births, martyrdoms and feasts, where the chosen method is one that keeps them. */
export function Occasions({ city, day, now }: { city: City; day: PrayerDay; now: Date }) {
  const { t } = useTranslation("today");
  const nearDate = useNearDate(city.timeZone, now);
  const days = useMonthsAhead(city, followsIthnaAshariMethod(city) ? day : undefined);
  const occasions = occasionsFor(days, now);
  if (occasions.length === 0) return null;

  return (
    <Card className="mt-6 bg-layl-soft/[0.72] p-7.5" aria-labelledby="occasions-title">
      <h2 className="mb-4 mt-0 font-display text-2xl font-bold" id="occasions-title">
        {t("occasionsTitle")}
      </h2>
      <dl className="m-0">
        {occasions.map(({ kind, date, isNight }) => (
          <DetailRow
            key={kind}
            label={t(`occasions.${kind}`)}
            note={isNight ? t("occasionsNightNote") : undefined}
            value={nearDate(date)}
          />
        ))}
      </dl>
      <p className="mb-0 mt-3 text-11 text-muted">{t("occasionsDateNote")}</p>
    </Card>
  );
}
