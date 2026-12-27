import { useMemo } from "react";
import { ActivityIndicator } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";
import {
  VerificationError,
  cityName,
  dayTimeline,
  fastingStatusFor,
  formatHijriDate,
  formatPrayerTime,
  formatRemainingTime,
  iqamahTimeFor,
  isRamadanSeason,
  localizedNumber,
  nextPrayerFor,
  prayerNameForCity,
  sunriseName,
  sunsetName,
} from "@pray-times/core";
import {
  Card,
  DirectionalStack,
  FeaturedCard,
  OutlineButton,
  PrimaryButton,
  Screen,
} from "@/components/ui";
import { Pressable, Text, View } from "@/components/primitives";
import { useAyah, useFreshAyahNumber, usePrayerDays } from "@/features/prayer-times/queries";
import { Occasions } from "@/features/prayer-times/occasions";
import { VoluntaryWorship } from "@/features/prayer-times/voluntary-worship";
import { useCurrentTime } from "@/lib/clock";
import { useAppDirection } from "@/lib/direction";
import { selectedCityForPreferences, usePreferencesStore } from "@/store/preferences-store";

export default function TodayScreen() {
  const { t } = useTranslation();
  const { isRtl } = useAppDirection();
  const now = useCurrentTime();
  const preferences = usePreferencesStore(
    useShallow((state) => ({
      locale: state.locale,
      cityId: state.cityId,
      savedCities: state.savedCities,
      methodOverrides: state.methodOverrides,
      iqamahByCity: state.iqamahByCity,
    }))
  );
  const city = useMemo(() => selectedCityForPreferences(preferences), [preferences]);
  const { yesterday, today, tomorrow, upcomingDays } = usePrayerDays(city, now);
  const [ayahNumber, refreshAyah] = useFreshAyahNumber();
  const ayah = useAyah(ayahNumber);

  const day = today.data;
  const todayNext = day ? nextPrayerFor(day, now) : undefined;
  const nextDay = todayNext?.isTomorrow ? tomorrow.data : day;
  const next = nextDay ? nextPrayerFor(nextDay, now) : undefined;
  const fasting = day ? fastingStatusFor(day, now) : undefined;
  const todayError = today.error;
  const zoneMismatch = todayError instanceof VerificationError && todayError.field === "timeZone";

  return (
    <Screen>
      <DirectionalStack>
        <Text className="text-29 text-layl font-bold">{t("prayerTimes")}</Text>
      </DirectionalStack>

      <Pressable
        className="rounded-15 border-line flex-row items-center justify-between border bg-white p-4"
        onPress={() => router.push("/places")}
      >
        <View>
          <Text className="text-11 text-ink">{t("choosePlace")}</Text>
          <Text className="text-17 text-layl mt-1 font-bold">
            {cityName(city, preferences.locale)}
          </Text>
        </View>
        <Text className="text-layl" contentDirection="ltr">
          {isRtl ? "‹" : "›"}
        </Text>
      </Pressable>

      {today.isPending && !day ? (
        <Card className="items-center gap-3 py-12">
          <ActivityIndicator color="#0b1736" />
          <Text className="text-ink">{t("loading")}</Text>
        </Card>
      ) : null}

      {today.isError && !day ? (
        <Card className="items-center gap-4 py-10">
          <Text align="center" className="text-17 text-fajr-deep font-bold">
            {zoneMismatch ? t("zoneMismatch") : t("unavailable")}
          </Text>
          <PrimaryButton onPress={() => void today.refetch()}>{t("retry")}</PrimaryButton>
        </Card>
      ) : null}

      {day ? (
        <>
          <FeaturedCard>
            <DirectionalStack gap={4}>
              <Text className="text-13 text-raml font-bold">
                {nextDay?.requestedDate !== day.requestedDate
                  ? t("nextPrayerTomorrow")
                  : t("nextPrayer")}
              </Text>
              {next && nextDay ? (
                <>
                  <Text className="text-29 text-nur font-bold">
                    {prayerNameForCity(next.key, nextDay.city, preferences.locale)}
                  </Text>
                  <Text className="text-22 text-raml">
                    {formatPrayerTime(next.time, preferences.locale)}
                  </Text>
                </>
              ) : (
                <Text className="text-17 text-muted">{t("loading")}</Text>
              )}
            </DirectionalStack>
            {next ? (
              <View className="border-nur/10 flex-row items-center justify-between border-t pt-4">
                <Text className="text-muted">{t("remaining")}</Text>
                <Text className="text-19 text-nur font-bold">
                  {formatRemainingTime(next.minutesUntil, preferences.locale)}
                </Text>
              </View>
            ) : null}
          </FeaturedCard>

          {fasting ? (
            <Card className="border-raml bg-raml-pale gap-2">
              {fasting.phase === "completed" ? (
                <DirectionalStack>
                  <Text className="text-19 text-layl font-bold">
                    {preferences.locale === "ar" ? "تقبل الله صيامكم" : "May your fast be accepted"}
                  </Text>
                </DirectionalStack>
              ) : (
                <View className="flex-row items-baseline justify-between gap-4">
                  <Text className="text-ink">
                    {fasting.phase === "suhoor"
                      ? preferences.locale === "ar"
                        ? "يتبقى على الإمساك"
                        : "Until imsak"
                      : preferences.locale === "ar"
                        ? "يتبقى على الإفطار"
                        : "Until iftar"}
                  </Text>
                  <Text className="text-19 text-layl font-bold">
                    {formatRemainingTime(fasting.minutesUntil ?? 0, preferences.locale)}
                  </Text>
                </View>
              )}
            </Card>
          ) : null}

          {isRamadanSeason(day) ? (
            <Pressable
              accessibilityRole="link"
              className="rounded-15 border-line flex-row items-center justify-between border bg-white p-4"
              onPress={() => router.push("/ramadan")}
            >
              <Text className="text-17 text-layl font-bold">{t("ramadanTimetable")}</Text>
              <Text
                accessibilityElementsHidden
                className="text-ink"
                contentDirection="ltr"
                importantForAccessibility="no"
              >
                {isRtl ? "‹" : "›"}
              </Text>
            </Pressable>
          ) : null}

          <Card className="gap-4">
            <View className="flex-row items-end justify-between gap-4">
              <View className="gap-1">
                <Text className="text-13 text-ink">{cityName(city, preferences.locale)}</Text>
                <Text className="text-22 text-layl font-bold">{t("schedule")}</Text>
              </View>
              <Text className="text-11 text-ink">
                {formatHijriDate(day.hijri, preferences.locale)}
              </Text>
            </View>
            <View>
              {dayTimeline(day).map((entry) => {
                const isNext =
                  entry.kind === "prayer" && nextDay === day && entry.key === next?.key;
                const isMarker = entry.kind !== "prayer";
                const iqamah =
                  entry.kind === "prayer"
                    ? preferences.iqamahByCity[day.city.id]?.[entry.key]
                    : undefined;
                return (
                  <View
                    className={`flex-row items-center gap-3 py-4 ${isNext ? "rounded-13 bg-layl -mx-2 px-2" : "border-line border-t"}`}
                    key={entry.kind === "prayer" ? entry.key : entry.kind}
                  >
                    <View
                      className={`size-2 rounded-full ${isNext ? "bg-raml" : isMarker ? "" : "border-ink-faint border"}`}
                    />
                    <View className="flex-1 gap-0.5">
                      <Text
                        className={
                          isMarker
                            ? "text-ink"
                            : isNext
                              ? "text-nur font-bold"
                              : "text-layl font-bold"
                        }
                      >
                        {entry.kind === "prayer"
                          ? prayerNameForCity(entry.key, day.city, preferences.locale)
                          : entry.kind === "sunrise"
                            ? sunriseName(preferences.locale)
                            : sunsetName(preferences.locale)}
                      </Text>
                      {entry.kind !== "prayer" ? (
                        <Text className="text-11 text-ink">
                          {t(entry.kind === "sunrise" ? "sunriseNote" : "sunsetNote")}
                        </Text>
                      ) : iqamah ? (
                        <Text className={`text-13 ${isNext ? "text-raml" : "text-ink"}`}>
                          {t("iqamahShort")} ·{" "}
                          {formatPrayerTime(iqamahTimeFor(entry.time, iqamah), preferences.locale)}
                        </Text>
                      ) : null}
                    </View>
                    <Text className={isNext ? "text-raml font-bold" : "text-ink"}>
                      {formatPrayerTime(entry.time, preferences.locale)}
                    </Text>
                  </View>
                );
              })}
            </View>
          </Card>

          <VoluntaryWorship
            day={day}
            locale={preferences.locale}
            now={now}
            upcomingDays={upcomingDays}
            yesterday={yesterday}
          />
          <Occasions day={day} locale={preferences.locale} now={now} upcomingDays={upcomingDays} />

          {today.isFetching && !today.isPending ? (
            <Text className="text-11 text-ink">{t("cached")}</Text>
          ) : null}

          <Card className="gap-4">
            <DirectionalStack gap={4}>
              <Text className="text-22 text-layl font-bold">{t("ayah")}</Text>
            </DirectionalStack>
            {ayah.data ? (
              <DirectionalStack gap={12}>
                <Text
                  align="right"
                  className="font-quran text-layl text-2xl leading-12"
                  contentDirection="rtl"
                >
                  ﴿{ayah.data.text}﴾
                </Text>
                <Text className="text-ink">
                  {preferences.locale === "en" && ayah.data.surah.englishName
                    ? ayah.data.surah.englishName
                    : ayah.data.surah.name}{" "}
                  · {localizedNumber(ayah.data.numberInSurah, preferences.locale)}
                </Text>
              </DirectionalStack>
            ) : (
              <Text className={ayah.isError ? "text-fajr-deep" : "text-ink"}>
                {ayah.isError ? t("unavailable") : t("loading")}
              </Text>
            )}
            <OutlineButton onPress={refreshAyah}>{t("anotherAyah")}</OutlineButton>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
