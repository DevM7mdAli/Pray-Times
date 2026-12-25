import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  addDaysToLocalDate,
  duhaWindow,
  formatGregorianDate,
  formatPrayerTime,
  localDateFor,
  nightTimesFor,
  voluntaryFastsFor,
  type PrayerDay,
  type SupportedLocale,
} from "@pray-times/core";
import { Text, View } from "@/components/primitives";
import { Card } from "@/components/ui";

function Row({ label, note, values }: { label: string; note?: string; values: string[] }) {
  return (
    <View
      accessible
      className="border-nur/10 flex-row items-center justify-between gap-4 border-t py-4"
    >
      <View className="flex-1 gap-0.5">
        <Text className="text-nur font-bold">{label}</Text>
        {note ? <Text className="text-11 text-muted">{note}</Text> : null}
      </View>
      <View className="items-end">
        {values.map((value) => (
          <Text className="text-muted" key={value}>
            {value}
          </Text>
        ))}
      </View>
    </View>
  );
}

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

  const today = localDateFor(day.city.timeZone, now);
  const time = (value: string) => formatPrayerTime(value, locale);
  const date = (value: string) => {
    if (value === today) return t("fastToday");
    if (value === addDaysToLocalDate(today, 1)) return t("fastTomorrow");
    return formatGregorianDate(value, locale, "short");
  };

  return (
    <>
      {duha || night ? (
        <Card className="gap-4">
          <Text className="text-22 text-nur font-bold">{t("nightTitle")}</Text>
          <View>
            {duha ? (
              <Row
                label={t("duha")}
                note={t("duhaNote")}
                values={[`${time(duha.start)} – ${time(duha.end)}`]}
              />
            ) : null}
            {night ? (
              <>
                <Row
                  label={t("nightMiddle")}
                  note={t("nightMiddleNote")}
                  values={[time(night.middle)]}
                />
                <Row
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
            {fasts.weekly ? <Row label={t("fastWeekly")} values={[date(fasts.weekly)]} /> : null}
            {fasts.occasions.map(({ kind, from, to }) => (
              <Row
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
