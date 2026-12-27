import { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, type ViewToken } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { localizedNumber, type QuranSurah, type QuranSurahInfo } from "@pray-times/core";
import { Pressable, SafeAreaView, Text, View } from "@/components/primitives";
import { RecitationPlayer } from "@/features/quran/recitation-player";
import { QuranRowView, quranRows, type QuranRow } from "@/features/quran/rows";
import { Sources } from "@/features/quran/sources";
import { placeFrom, surahQuery, surahs } from "@/features/quran/surahs";
import { useAppDirection } from "@/lib/direction";
import { usePreferencesStore } from "@/store/preferences-store";
import { useQuranPlacesStore } from "@/store/quran-places-store";

function useSurahName() {
  const locale = usePreferencesStore((state) => state.locale);
  return (surah: QuranSurahInfo) => (locale === "ar" ? surah.name : surah.transliteration);
}

/** Opens in place of the current surah, so going back always leads to the list. */
function Neighbour({
  label,
  onOpen,
  surah,
}: {
  label: string;
  onOpen?: () => void;
  surah: QuranSurahInfo;
}) {
  const name = useSurahName();
  return (
    <Pressable
      accessibilityRole="button"
      className="rounded-13 border-line min-h-14 justify-center border bg-white px-4 py-3"
      onPress={() => {
        onOpen?.();
        router.setParams({ surah: String(surah.number), ayah: undefined });
      }}
    >
      <Text align="auto" className="text-13 text-ink">
        {label}
      </Text>
      <Text align="auto" className="text-17 text-layl font-bold">
        {name(surah)}
      </Text>
    </Pressable>
  );
}

function SurahEnd({ info }: { info: QuranSurahInfo }) {
  const { t } = useTranslation();
  const remember = useQuranPlacesStore((state) => state.remember);
  const previous = surahs[info.number - 2];
  const next = surahs[info.number];
  return (
    <>
      <View className="mx-5 mt-8 gap-3">
        {next ? (
          <Neighbour
            label={t("quranNext")}
            onOpen={() => remember({ surah: next.number, ayah: 1, page: next.page }, info.number)}
            surah={next}
          />
        ) : null}
        {previous ? <Neighbour label={t("quranPrevious")} surah={previous} /> : null}
      </View>
      <Sources />
    </>
  );
}

/** The row an ayah is in. */
function rowOf(rows: readonly QuranRow[], ayah: number): number {
  return rows.findLastIndex(({ ayahs }) => ayahs[0]!.number <= ayah);
}

/** The row that starts the page before this one. */
function previousPageRow(rows: readonly QuranRow[], row: number): number {
  return Math.max(
    0,
    rows.findLastIndex(({ starts }, index) => starts && index < row)
  );
}

const VIEWABILITY = { viewAreaCoveragePercentThreshold: 40 };

function SurahText({
  info,
  startAyah,
  surah,
}: {
  info: QuranSurahInfo;
  startAyah: number;
  surah: QuranSurah;
}) {
  const { t } = useTranslation();
  const locale = usePreferencesStore((state) => state.locale);
  const remember = useQuranPlacesStore((state) => state.remember);
  const rows = useMemo(() => quranRows(surah, locale), [locale, surah]);
  // The list opens at the reader's row and adds the page before it on the way up. Were they all
  // there from the start, the list would keep moving as it guessed at their heights.
  const [firstRow, setFirstRow] = useState(() => rowOf(rows, startAyah));
  const listRef = useRef<FlatList<QuranRow>>(null);
  const readingAyahRef = useRef(startAyah);
  const [recitedAyah, setRecitedAyah] = useState<number>();

  // The list goes along with the recitation, a row at a time.
  const recitedRow = recitedAyah === undefined ? undefined : rowOf(rows, Math.max(1, recitedAyah));
  const followedRowRef = useRef<number>(undefined);
  useEffect(() => {
    if (recitedRow === undefined || recitedRow === followedRowRef.current) {
      followedRowRef.current = recitedRow;
      return;
    }
    if (recitedRow < firstRow) {
      setFirstRow(recitedRow);
      return;
    }
    followedRowRef.current = recitedRow;
    listRef.current?.scrollToIndex({ index: recitedRow - firstRow, animated: true });
  }, [firstRow, recitedRow]);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const row = viewableItems[0]?.item as QuranRow | undefined;
    if (row) readingAyahRef.current = row.ayahs[0]!.number;
    // Opening a surah at its start does not lose the reader's place further on.
    if (!row || row.block === surah.blocks[0]) return;
    remember({ surah: surah.number, ayah: row.ayahs[0]!.number, page: row.block.page });
  }).current;

  return (
    <>
      <FlatList
        contentContainerStyle={{ paddingBottom: 40 }}
        data={firstRow === 0 ? rows : rows.slice(firstRow)}
        extraData={recitedAyah}
        initialNumToRender={4}
        keyExtractor={({ ayahs }) => String(ayahs[0]!.number)}
        ListFooterComponent={<SurahEnd info={info} />}
        maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
        // A row this far off has no height yet, so go near it first.
        onScrollToIndexFailed={({ averageItemLength, index }) => {
          listRef.current?.scrollToOffset({ offset: averageItemLength * index, animated: false });
          setTimeout(() => listRef.current?.scrollToIndex({ index, animated: false }), 100);
        }}
        onStartReached={() => setFirstRow((row) => previousPageRow(rows, row))}
        onViewableItemsChanged={onViewableItemsChanged}
        ref={listRef}
        renderItem={({ item }) => (
          <>
            {item === rows[0] ? (
              <Text align="auto" className="text-13 text-ink mx-5 mt-4">
                {locale === "en" ? `${info.meaning} · ` : null}
                {t("quranAyahCount", { value: localizedNumber(info.ayahCount, locale) })} ·{" "}
                {t(`quranRevelation.${info.revelation}`)}
              </Text>
            ) : null}
            <QuranRowView
              basmala={item === rows[0] ? surah.basmala : undefined}
              locale={locale}
              recitedAyah={recitedAyah}
              row={item}
            />
          </>
        )}
        showsVerticalScrollIndicator={false}
        viewabilityConfig={VIEWABILITY}
      />
      <RecitationPlayer
        ayah={recitedAyah}
        info={info}
        onAyahChange={setRecitedAyah}
        readingAyah={() => readingAyahRef.current}
      />
    </>
  );
}

export default function SurahScreen() {
  const { t } = useTranslation();
  const { isRtl, viewStyle } = useAppDirection();
  const name = useSurahName();
  const place = placeFrom(useLocalSearchParams<{ surah: string; ayah?: string }>());
  const { data: surah } = useQuery(surahQuery(place?.surah.number ?? 1));
  if (!place) return <Redirect href="/quran" />;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/quran");
  };

  return (
    <SafeAreaView className="bg-nur flex-1" edges={["top", "left", "right"]} style={viewStyle}>
      <View className="border-line flex-row items-center justify-between gap-4 border-b px-5 py-2">
        <Pressable
          accessibilityLabel={t("back")}
          accessibilityRole="button"
          className="min-h-11 flex-row items-center gap-2 pe-4"
          onPress={goBack}
        >
          <Text className="text-layl" contentDirection="ltr">
            {isRtl ? "›" : "‹"}
          </Text>
          <Text className="text-layl font-bold">{t("quranAllSurahs")}</Text>
        </Pressable>
        <Text accessibilityRole="header" className="text-17 text-layl shrink font-bold">
          {t("quranSurah", { name: name(place.surah) })}
        </Text>
      </View>
      {/* A new key opens each surah at its own start. */}
      {surah ? (
        <SurahText
          info={place.surah}
          key={place.surah.number}
          startAyah={place.ayah}
          surah={surah}
        />
      ) : (
        <ActivityIndicator className="mt-10" color="#0b1736" />
      )}
    </SafeAreaView>
  );
}
