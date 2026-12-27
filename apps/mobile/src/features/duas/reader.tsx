import { memo, useEffect, useRef, useState } from "react";
import { ActivityIndicator, FlatList, type ViewToken } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useTranslation } from "react-i18next";
import type { Dua, DuaInfo, DuaLine, SupportedLocale } from "@pray-times/core";
import { Pressable, SafeAreaView, Text, View } from "@/components/primitives";
import { Counter } from "@/features/adhkar/counter";
import { allDuas, duaQuery } from "@/features/duas/duas";
import { DuaPlayer } from "@/features/duas/player";
import { DuaSource } from "@/features/duas/source";
import { useAppDirection } from "@/lib/direction";
import { usePreferencesStore } from "@/store/preferences-store";

/** A phrase of the dua: its Arabic, and the translation for English readers. */
const Line = memo(function Line({
  isRecited,
  line,
  locale,
}: {
  isRecited: boolean;
  line: DuaLine;
  locale: SupportedLocale;
}) {
  return (
    <View className={`px-5 ${isRecited ? "bg-raml/50" : ""}`}>
      {line.section ? (
        <Text
          accessibilityRole="header"
          align="auto"
          className="text-17 text-raml-deep mt-7 mb-1 font-bold"
        >
          {line.section[locale]}
        </Text>
      ) : null}
      {line.isInstruction ? (
        <Text align="auto" className="text-15 text-raml-deep mt-5 mb-2">
          {line[locale]}
        </Text>
      ) : (
        <View className="gap-1 py-2">
          <Text
            accessibilityLanguage="ar"
            align="right"
            className="font-quran text-layl text-2xl leading-12"
            contentDirection="rtl"
          >
            {line.ar}
          </Text>
          {locale === "en" ? (
            <Text align="auto" className="text-15 text-ink">
              {line.en}
            </Text>
          ) : null}
          {line.repeat ? <Counter locale={locale} total={line.repeat} /> : null}
        </View>
      )}
    </View>
  );
});

/** Opens in place of the current dua, so going back always leads to the contents. */
function Neighbour({ dua, label }: { dua: DuaInfo; label: string }) {
  const locale = usePreferencesStore((state) => state.locale);
  return (
    <Pressable
      accessibilityRole="button"
      className="rounded-13 border-line min-h-14 justify-center border bg-white px-4 py-3"
      onPress={() => router.setParams({ chapter: dua.id })}
    >
      <Text align="auto" className="text-13 text-ink">
        {label}
      </Text>
      <Text
        align="auto"
        className={`text-layl ${locale === "ar" ? "font-quran text-19 leading-9" : "text-15 font-bold"}`}
      >
        {dua.title[locale]}
      </Text>
    </Pressable>
  );
}

const VIEWABILITY = { itemVisiblePercentThreshold: 100 };

function DuaText({ dua, index }: { dua: Dua; index: number }) {
  const { t } = useTranslation();
  const locale = usePreferencesStore((state) => state.locale);
  const previous = allDuas[index - 1];
  const next = allDuas[index + 1];
  const listRef = useRef<FlatList<DuaLine>>(null);
  /** The lines that are on the screen from top to bottom. */
  const visibleRef = useRef<number[]>([]);
  const [recitedLine, setRecitedLine] = useState<number>();

  // The list goes along with the recitation once it leaves the screen.
  useEffect(() => {
    if (recitedLine === undefined || visibleRef.current.includes(recitedLine)) return;
    listRef.current?.scrollToIndex({ animated: true, index: recitedLine, viewPosition: 0.2 });
  }, [recitedLine]);

  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    visibleRef.current = viewableItems.flatMap((item) => item.index ?? []);
  }).current;

  return (
    <>
      <FlatList
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 16 }}
        data={dua.lines}
        extraData={recitedLine}
        initialNumToRender={12}
        keyExtractor={(_, position) => String(position)}
        ListFooterComponent={
          <>
            <View className="mx-5 mt-8 gap-3">
              {next ? <Neighbour dua={next} label={t("adhkarNext")} /> : null}
              {previous ? <Neighbour dua={previous} label={t("adhkarPrevious")} /> : null}
            </View>
            <DuaSource />
          </>
        }
        ListHeaderComponent={
          <Text
            accessibilityRole="header"
            align="auto"
            className={`text-layl mx-5 mb-4 ${locale === "ar" ? "font-quran text-29 leading-14" : "text-27 font-bold"}`}
          >
            {allDuas[index]?.title[locale]}
          </Text>
        }
        // A line this far off has no height yet, so go near it first.
        onScrollToIndexFailed={({ averageItemLength, index: line }) => {
          listRef.current?.scrollToOffset({ offset: averageItemLength * line, animated: false });
          setTimeout(
            () =>
              listRef.current?.scrollToIndex({ animated: false, index: line, viewPosition: 0.2 }),
            100
          );
        }}
        onViewableItemsChanged={onViewableItemsChanged}
        ref={listRef}
        renderItem={({ index: line, item }) => (
          <Line isRecited={line === recitedLine} line={item} locale={locale} />
        )}
        showsVerticalScrollIndicator={false}
        viewabilityConfig={VIEWABILITY}
      />
      {dua.recitations ? (
        <DuaPlayer
          line={recitedLine}
          onLineChange={setRecitedLine}
          readingLine={() => visibleRef.current[0] ?? 0}
          recitations={dua.recitations}
          title={allDuas[index]?.title[locale] ?? ""}
        />
      ) : null}
    </>
  );
}

export function DuaReader({ id }: { id: string }) {
  const { t } = useTranslation();
  const { isRtl, viewStyle } = useAppDirection();
  const { data: dua } = useQuery(duaQuery(id));
  const index = allDuas.findIndex((candidate) => candidate.id === id);
  if (index === -1) return <Redirect href="/adhkar" />;

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/adhkar");
  };

  return (
    <SafeAreaView className="bg-nur flex-1" edges={["top", "left", "right"]} style={viewStyle}>
      <View className="border-line border-b px-5 py-2">
        <Pressable
          accessibilityLabel={t("back")}
          accessibilityRole="button"
          className="min-h-11 flex-row items-center gap-2 self-start pe-4"
          onPress={goBack}
        >
          <Text className="text-layl" contentDirection="ltr">
            {isRtl ? "›" : "‹"}
          </Text>
          <Text className="text-layl font-bold">{t("duasAll")}</Text>
        </Pressable>
      </View>
      {/* A new key starts each dua at its top, with its counters at zero. */}
      {dua ? (
        <DuaText dua={dua} index={index} key={id} />
      ) : (
        <ActivityIndicator className="mt-10" color="#0b1736" />
      )}
    </SafeAreaView>
  );
}
