import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Share, type ScrollView as NativeScrollView } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";
import {
  RAMADAN_START_SHIFTS,
  addDaysToLocalDate,
  arabicNumerals,
  cityById,
  cityName,
  formatGregorianDate,
  formatPrayerTime,
  localDateFor,
  prayerKeysForCity,
  prayerMethodForCity,
  prayerMethodName,
  prayerNameForCity,
  ramadanTimetableUrl,
  type City,
  type PrayerKey,
  type RamadanStartShift,
  type RamadanTimetableRow,
  type SupportedLocale,
} from "@pray-times/core";
import { Card, PrimaryButton } from "@/components/ui";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "@/components/primitives";
import { usePrayerDays, useRamadanTimetable } from "@/features/prayer-times/queries";
import { isAwaitingReply } from "@/features/prayer-times/ramadan";
import { useCurrentTime } from "@/lib/clock";
import { useAppDirection } from "@/lib/direction";
import { selectedCityForPreferences, usePreferencesStore } from "@/store/preferences-store";

/** Room above today for the pinned column headings and the day before. */
const TODAY_SCROLL_MARGIN = 100;

const TIME_COLUMN = "w-[58px]";
/** The largest text at which a prayer name still fits its column in one piece. */
const MAX_HEADING_SCALE = 1.2;
const FASTING_KEYS = ["Fajr", "Maghrib"] as const satisfies readonly PrayerKey[];

function localizedNumber(value: number | string, locale: SupportedLocale): string {
  return locale === "ar" ? arabicNumerals(value) : String(value);
}

/**
 * "Wed 10 Feb", breaking only after the weekday, so a narrow phone or large text
 * gives two clean lines instead of a stranded month.
 */
function shortDate(date: string, locale: SupportedLocale): string {
  const [weekday, ...rest] = formatGregorianDate(date, locale, "short")
    .replace(/[،,]/g, "")
    .split(" ");
  return `${weekday} ${rest.join("\u00a0")}`;
}

/** `auto` follows the writing direction, so wrapped Arabic lines start at the right edge. */
function Note({ children }: { children: ReactNode }) {
  return (
    <Text align="auto" className="text-13 text-ink">
      {children}
    </Text>
  );
}

function StartPicker({
  calculatedStart,
  locale,
  shift,
  onChange,
}: {
  calculatedStart: string;
  locale: SupportedLocale;
  shift: RamadanStartShift;
  onChange: (shift: RamadanStartShift) => void;
}) {
  const { t } = useTranslation();
  return (
    <View className="gap-3">
      <View className="gap-1">
        <Text align="auto" className="text-17 text-layl font-bold">
          {t("ramadanStart")}
        </Text>
        <Note>{t("ramadanStartNote")}</Note>
      </View>
      <View
        accessibilityLabel={t("ramadanStart")}
        accessibilityRole="radiogroup"
        className="flex-row gap-2"
      >
        {RAMADAN_START_SHIFTS.map((option) => {
          const date = addDaysToLocalDate(calculatedStart, option);
          const isSelected = option === shift;
          const isCalculated = option === 0;
          return (
            <Pressable
              accessibilityLabel={[
                formatGregorianDate(date, locale, "long"),
                ...(isCalculated ? [t("ramadanCalculated")] : []),
              ].join(", ")}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              className={`rounded-10 min-h-14 flex-1 items-center justify-center border p-2 ${isSelected ? "border-layl bg-layl" : "border-line-strong bg-white"}`}
              key={option}
              onPress={() => onChange(option)}
            >
              <Text
                align="center"
                className={`text-13 font-bold ${isSelected ? "text-nur" : "text-ink"}`}
              >
                {shortDate(date, locale)}
              </Text>
              {isCalculated ? (
                <Text
                  align="center"
                  className={`text-11 ${isSelected ? "text-muted" : "text-ink"}`}
                >
                  {t("ramadanCalculated")}
                </Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const DayRow = memo(function DayRow({
  city,
  isToday,
  locale,
  row,
  onTodayLayout,
}: {
  city: City;
  isToday: boolean;
  locale: SupportedLocale;
  row: RamadanTimetableRow;
  onTodayLayout: (y: number) => void;
}) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(isToday);
  const keys = prayerKeysForCity(city);
  const time = (value: string) => formatPrayerTime(value, locale);
  const name = (key: PrayerKey) => prayerNameForCity(key, city, locale);

  const label = [
    ...(isToday ? [t("today")] : []),
    t("ramadanDayLabel", {
      day: localizedNumber(row.number, locale),
      date: formatGregorianDate(row.date, locale, "long"),
    }),
    ...(row.onlyIfCompleted ? [t("ramadanIfCompleted")] : []),
    ...(row.imsak ? [`${t("imsak")} ${time(row.imsak)}`] : []),
    ...keys.map((key) => `${name(key)} ${time(row.timings[key])}`),
  ].join(locale === "ar" ? "، " : ", ");

  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ expanded: isExpanded }}
      className={`border-line gap-2 border-t p-3 ${isToday ? "bg-raml/50" : ""}`}
      onLayout={isToday ? (event) => onTodayLayout(event.nativeEvent.layout.y) : undefined}
      onPress={() => setIsExpanded((value) => !value)}
    >
      <View className="flex-row items-center gap-1">
        <View className="w-6 items-start">
          <Text className={`text-15 font-bold ${isToday ? "text-raml-deep" : "text-layl"}`}>
            {localizedNumber(row.number, locale)}
          </Text>
        </View>
        <View className="flex-1 items-start">
          <Text align="auto" className="text-13 text-ink">
            {shortDate(row.date, locale)}
          </Text>
          {isToday ? <Text className="text-11 text-raml-deep font-bold">{t("today")}</Text> : null}
        </View>
        <Text align="center" className={`${TIME_COLUMN} text-13 text-layl`}>
          {row.imsak ? time(row.imsak) : "—"}
        </Text>
        {FASTING_KEYS.map((key) => (
          <Text align="center" className={`${TIME_COLUMN} text-13 text-layl font-bold`} key={key}>
            {time(row.timings[key])}
          </Text>
        ))}
      </View>
      {isExpanded ? (
        <View className="flex-row flex-wrap gap-x-5 gap-y-1 ps-7">
          {keys
            .filter((key) => key !== "Fajr" && key !== "Maghrib")
            .map((key) => (
              <Text className="text-13 text-ink" key={key}>
                {name(key)} {time(row.timings[key])}
              </Text>
            ))}
        </View>
      ) : null}
      {row.onlyIfCompleted ? (
        <View className="ps-7">
          <Text align="auto" className="text-13 text-raml-deep">
            {t("ramadanIfCompleted")}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
});

/** Hidden from screen readers, because each row already names its own times. */
function ColumnHeadings({ city, locale }: { city: City; locale: SupportedLocale }) {
  const { t } = useTranslation();
  return (
    <View
      accessibilityElementsHidden
      className="rounded-t-15 flex-row items-end gap-1 bg-white p-3"
      importantForAccessibility="no-hide-descendants"
    >
      <View className="flex-1 items-start">
        <Text className="text-11 text-ink font-bold" maxFontSizeMultiplier={MAX_HEADING_SCALE}>
          {t("ramadanDay")}
        </Text>
      </View>
      <Text
        align="center"
        className={`${TIME_COLUMN} text-11 text-ink font-bold`}
        maxFontSizeMultiplier={MAX_HEADING_SCALE}
      >
        {t("imsak")}
      </Text>
      {FASTING_KEYS.map((key) => (
        <Text
          align="center"
          className={`${TIME_COLUMN} text-11 text-ink font-bold`}
          key={key}
          maxFontSizeMultiplier={MAX_HEADING_SCALE}
        >
          {prayerNameForCity(key, city, locale)}
        </Text>
      ))}
    </View>
  );
}

export default function RamadanScreen() {
  const { t } = useTranslation();
  const { isRtl, viewStyle } = useAppDirection();
  const now = useCurrentTime();
  const preferences = usePreferencesStore(
    useShallow((state) => ({
      locale: state.locale,
      cityId: state.cityId,
      savedCities: state.savedCities,
      methodOverrides: state.methodOverrides,
      ramadanStart: state.ramadanStart,
    }))
  );
  const setRamadanStart = usePreferencesStore((state) => state.setRamadanStart);
  const { locale } = preferences;
  const city = useMemo(() => selectedCityForPreferences(preferences), [preferences]);
  const { today } = usePrayerDays(city, now);
  const { state, refetch } = useRamadanTimetable(city, today.data, preferences.ramadanStart);
  const timetable = state.status === "ready" ? state.timetable : undefined;
  // Without today there is no knowing which Ramadan to ask for.
  const status = today.data ? state.status : isAwaitingReply(today) ? "loading" : "failed";
  const todayDate = localDateFor(city.timeZone, now);

  const scrollRef = useRef<NativeScrollView>(null);
  const rowsY = useRef(0);
  // Pinned here rather than with stickyHeaderIndices, which drops its header when
  // the screen opens already scrolled, exactly as this one does during Ramadan.
  const headingsY = useRef(Infinity);
  const [areHeadingsPinned, setAreHeadingsPinned] = useState(false);
  const [todayRowY, setTodayRowY] = useState<number>();
  // The first position only: after opening, the reader decides where they are.
  const onTodayLayout = useCallback((y: number) => setTodayRowY((first) => first ?? y), []);
  useEffect(() => {
    if (todayRowY === undefined) return;
    // A frame later, so the rows' own position has been reported too.
    const frame = requestAnimationFrame(() =>
      scrollRef.current?.scrollTo({
        y: Math.max(0, rowsY.current + todayRowY - TODAY_SCROLL_MARGIN),
        animated: false,
      })
    );
    return () => cancelAnimationFrame(frame);
  }, [todayRowY]);

  const year = timetable ? localizedNumber(timetable.hijriYear, locale) : undefined;

  const share = () => {
    if (!timetable || !year) return;
    const url = ramadanTimetableUrl(city, {
      hijriYear: timetable.hijriYear,
      shift: timetable.startShift,
    });
    // Only a bundled city travels in the link. For any other the page asks the
    // recipient for theirs, so the message says to expect that.
    const lines = cityById(city.id)
      ? [t("ramadanShareCity", { year, city: cityName(city, locale) })]
      : [t("ramadanShare", { year }), t("ramadanShareChooseCity")];
    void Share.share({ message: [...lines, url].join("\n") }).catch(() => {
      // Dismissing the sheet is not a failure worth reporting.
    });
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/");
  };

  return (
    <SafeAreaView className="bg-nur flex-1" edges={["top", "left", "right"]} style={viewStyle}>
      <View className="flex-1">
        <ScrollView
          className="flex-1"
          contentContainerClassName="pb-10 pt-5"
          onScroll={(event) =>
            setAreHeadingsPinned(event.nativeEvent.contentOffset.y >= headingsY.current)
          }
          ref={scrollRef}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
        >
          <View className="gap-5 px-5">
            <View className="flex-row items-center justify-between">
              <Pressable
                accessibilityLabel={t("back")}
                accessibilityRole="button"
                className="min-h-11 flex-row items-center gap-2 pe-4"
                onPress={goBack}
              >
                <Text className="text-layl" contentDirection="ltr">
                  {isRtl ? "›" : "‹"}
                </Text>
                <Text className="text-layl font-bold">{t("back")}</Text>
              </Pressable>
              {timetable ? (
                <Pressable
                  accessibilityRole="button"
                  className="min-h-11 justify-center ps-4"
                  onPress={share}
                >
                  <Text className="text-layl font-bold">{t("share")}</Text>
                </Pressable>
              ) : null}
            </View>

            <View className="gap-1">
              <Text accessibilityRole="header" align="auto" className="text-29 text-layl font-bold">
                {t("ramadanTimetable")}
              </Text>
              <Text align="auto" className="text-15 text-ink">
                {year ? `${t("ramadanYear", { year })} · ` : ""}
                {cityName(city, locale)}
              </Text>
              <Note>
                {t("ramadanMethod", {
                  method: prayerMethodName(prayerMethodForCity(city), locale),
                })}
              </Note>
            </View>

            {timetable ? (
              <>
                <StartPicker
                  calculatedStart={timetable.calculatedStart}
                  locale={locale}
                  onChange={(shift) => setRamadanStart({ hijriYear: timetable.hijriYear, shift })}
                  shift={timetable.startShift}
                />
                <View className="pb-2">
                  <Note>{t("ramadanRowHint")}</Note>
                </View>
              </>
            ) : status === "loading" ? (
              <Card className="items-center gap-3 py-12">
                <ActivityIndicator color="#0b1736" />
                <Text className="text-ink">{t("loading")}</Text>
              </Card>
            ) : status === "no-usable-times" ? (
              <Card>
                <Text align="auto" className="text-15 text-layl">
                  {t("ramadanNoUsableTimes")}
                </Text>
              </Card>
            ) : (
              <Card className="items-center gap-4 py-10">
                <Text align="center" className="text-17 text-fajr-deep font-bold">
                  {t("unavailable")}
                </Text>
                <PrimaryButton onPress={() => void (today.data ? refetch() : today.refetch())}>
                  {t("retry")}
                </PrimaryButton>
              </Card>
            )}
          </View>

          {timetable ? (
            <View
              className="px-5"
              onLayout={(event) => {
                headingsY.current = event.nativeEvent.layout.y;
              }}
            >
              <ColumnHeadings city={city} locale={locale} />
            </View>
          ) : null}

          {timetable ? (
            <View
              className="gap-3 px-5"
              onLayout={(event) => {
                rowsY.current = event.nativeEvent.layout.y;
              }}
            >
              <View className="rounded-b-15 overflow-hidden bg-white">
                {timetable.rows.map((row) => (
                  <DayRow
                    city={city}
                    isToday={row.date === todayDate}
                    key={row.date}
                    locale={locale}
                    onTodayLayout={onTodayLayout}
                    row={row}
                  />
                ))}
              </View>
              <View className="gap-1">
                <Note>{t("ramadanImsakNote")}</Note>
                <Note>{t("ramadanAccuracyNote")}</Note>
              </View>
            </View>
          ) : null}
        </ScrollView>
        {timetable && areHeadingsPinned ? (
          // The page colour covers the rows passing behind the rounded corners.
          <View className="bg-nur absolute inset-x-0 top-0 px-5">
            <ColumnHeadings city={city} locale={locale} />
          </View>
        ) : null}
      </View>
    </SafeAreaView>
  );
}
