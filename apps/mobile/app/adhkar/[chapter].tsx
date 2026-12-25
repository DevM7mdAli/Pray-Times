import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import type { AdhkarChapter } from "@pray-times/core";
import { Pressable, SafeAreaView, ScrollView, Text, View } from "@/components/primitives";
import { adhkarBook } from "@/features/adhkar/book";
import { Entry } from "@/features/adhkar/entry";
import { useAppDirection } from "@/lib/direction";
import { usePreferencesStore } from "@/store/preferences-store";

/** Opens in place of the current chapter, so going back always leads to the contents. */
function Neighbour({ chapter, label }: { chapter: AdhkarChapter; label: string }) {
  const locale = usePreferencesStore((state) => state.locale);
  return (
    <Pressable
      accessibilityRole="button"
      className="rounded-13 bg-layl-soft min-h-14 justify-center px-4 py-3"
      onPress={() => router.setParams({ chapter: chapter.id })}
    >
      <Text align="auto" className="text-13 text-muted">
        {label}
      </Text>
      <Text
        align="auto"
        className={`text-nur ${locale === "ar" ? "font-quran text-19 leading-9" : "text-15 font-bold"}`}
      >
        {chapter.title[locale]}
      </Text>
    </Pressable>
  );
}

export default function AdhkarChapterScreen() {
  const { t } = useTranslation();
  const { isRtl, viewStyle } = useAppDirection();
  const locale = usePreferencesStore((state) => state.locale);
  const { chapter: id } = useLocalSearchParams<{ chapter: string }>();
  const { chapters } = adhkarBook();
  const index = chapters.findIndex((candidate) => candidate.id === id);
  const chapter = chapters[index];
  if (!chapter) return <Redirect href="/adhkar" />;
  const previous = chapters[index - 1];
  const next = chapters[index + 1];

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/adhkar");
  };

  return (
    <SafeAreaView className="bg-layl flex-1" style={viewStyle}>
      {/* A new key starts each chapter at its top, with its counters at zero. */}
      <ScrollView
        className="flex-1"
        contentContainerClassName="px-5 pb-10 pt-5"
        key={chapter.id}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityLabel={t("back")}
          accessibilityRole="button"
          className="min-h-11 flex-row items-center gap-2 self-start pe-4"
          onPress={goBack}
        >
          <Text className="text-raml" contentDirection="ltr">
            {isRtl ? "›" : "‹"}
          </Text>
          <Text className="text-raml font-bold">{t("adhkar")}</Text>
        </Pressable>
        <Text
          accessibilityRole="header"
          align="auto"
          className={`text-nur mt-2 mb-5 ${locale === "ar" ? "font-quran text-29 leading-14" : "text-27 font-bold"}`}
        >
          {chapter.title[locale]}
        </Text>
        {chapter.entries.map((entry, position) => (
          <Entry entry={entry} key={position} locale={locale} />
        ))}
        <View className="gap-3">
          {next ? <Neighbour chapter={next} label={t("adhkarNext")} /> : null}
          {previous ? <Neighbour chapter={previous} label={t("adhkarPrevious")} /> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
