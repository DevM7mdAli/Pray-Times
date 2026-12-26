import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  duhaWindow,
  formatPrayerTime,
  nightTimesFor,
  voluntaryFastsFor,
  type PrayerDay,
  type SupportedLocale,
} from "@pray-times/core";
import { DetailRow } from "@/components/detail-row";
import { Text, View } from "@/components/primitives";
import { Card } from "@/components/ui";
import { useNearDate } from "@/lib/near-date";

/** Duha, the night, and the fasts ahead. Either card is left out when it has nothing to say. */
export function VoluntaryWorship({
  yesterday,
  day,
  upcomingDays,
  now,
  locale,
}: {
  yesterday: PrayerDay | undefined;
  day: PrayerDay;
  upcomingDays: readonly PrayerDay[];
  now: Date;
  locale: SupportedLocale;
}) {
  const { t } = useTranslation();
  const duha = duhaWindow(day);
  const night = useMemo(
    () => nightTimesFor([...(yesterday ? [yesterday] : []), ...upcomingDays.slice(0, 2)], now),
    [now, upcomingDays, yesterday]
  );
  const fasts = useMemo(() => voluntaryFastsFor(upcomingDays, now), [now, upcomingDays]);

  const time = (value: string) => formatPrayerTime(value, locale);
  const date = useNearDate(day.city.timeZone, now, locale);

  return (
    <>
      {duha || night ? (
        <Card className="gap-4">
          <Text className="text-22 text-nur font-bold">{t("nightTitle")}</Text>
          <View>
            {duha ? (
              <DetailRow
                label={t("duha")}
                note={t("duhaNote")}
                values={[`${time(duha.start)} – ${time(duha.end)}`]}
              />
            ) : null}
            {night ? (
              <>
                <DetailRow
                  label={t("nightMiddle")}
                  note={t("nightMiddleNote")}
                  values={[time(night.middle)]}
                />
                <DetailRow
                  label={t("lastThird")}
                  note={t("lastThirdNote")}
                  values={[time(night.lastThird)]}
                />
              </>
            ) : null}
          </View>
        </Card>
      ) : null}

      {fasts ? (
        <Card className="gap-4">
          <Text className="text-22 text-nur font-bold">{t("fastsTitle")}</Text>
          <View>
            {fasts.weekly ? (
              <DetailRow label={t("fastWeekly")} values={[date(fasts.weekly)]} />
            ) : null}
            {fasts.occasions.map(({ kind, from, to }) => (
              <DetailRow
                key={kind}
                label={t(`fast.${kind}`)}
                note={t(`fastNote.${kind}`)}
                values={
                  to === from ? [date(from)] : [date(from), t("fastUntil", { date: date(to) })]
                }
              />
            ))}
          </View>
          {fasts.occasions.length > 0 ? (
            <Text className="text-11 text-muted">{t("fastsDateNote")}</Text>
          ) : null}
        </Card>
      ) : null}
    </>
  );
}
