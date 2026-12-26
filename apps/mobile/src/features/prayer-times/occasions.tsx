import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { occasionsFor, type PrayerDay, type SupportedLocale } from "@pray-times/core";
import { DetailRow } from "@/components/detail-row";
import { Text, View } from "@/components/primitives";
import { Card } from "@/components/ui";
import { useNearDate } from "@/lib/near-date";

/** The next births, martyrdoms and feasts, where the chosen method is one that keeps them. */
export function Occasions({
  day,
  upcomingDays,
  now,
  locale,
}: {
  day: PrayerDay;
  upcomingDays: readonly PrayerDay[];
  now: Date;
  locale: SupportedLocale;
}) {
  const { t } = useTranslation();
  const nearDate = useNearDate(day.city.timeZone, now, locale);
  const occasions = useMemo(() => occasionsFor(upcomingDays, now), [now, upcomingDays]);
  if (occasions.length === 0) return null;

  return (
    <Card className="gap-4">
      <Text className="text-22 text-nur font-bold">{t("occasionsTitle")}</Text>
      <View>
        {occasions.map(({ kind, date, isNight }) => (
          <DetailRow
            key={kind}
            label={t(`occasions.${kind}`)}
            note={isNight ? t("occasionsNightNote") : undefined}
            values={[nearDate(date)]}
          />
        ))}
      </View>
      <Text className="text-11 text-muted">{t("occasionsDateNote")}</Text>
    </Card>
  );
}
