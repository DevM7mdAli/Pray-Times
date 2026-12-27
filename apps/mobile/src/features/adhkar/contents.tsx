import { useState } from "react";
import { FlatList } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  DAILY_ADHKAR_CHAPTERS,
  arabicNumerals,
  findAdhkarChapters,
  type AdhkarChapter,
} from "@pray-times/core";
import { Pressable, SafeAreaView, Text, TextInput, View } from "@/components/primitives";
import { adhkarBook } from "@/features/adhkar/book";
import { useAppDirection } from "@/lib/direction";
import { usePreferencesStore } from "@/store/preferences-store";

function openChapter(chapter: string) {
  router.push({ pathname: "/adhkar/[chapter]", params: { chapter } });
}

function ChapterRow({ chapter }: { chapter: AdhkarChapter }) {
  const locale = usePreferencesStore((state) => state.locale);
  // The introduction and the merit of dhikr come before chapter 1.
  const number = /^\d+$/.test(chapter.id) ? chapter.id : "";
  return (
    <Pressable
      accessibilityRole="button"
      className="border-line mx-5 min-h-14 flex-row items-center gap-3 border-b py-2"
      onPress={() => openChapter(chapter.id)}
    >
      <View className="w-8 items-start">
        <Text className="text-15 text-ink">
          {locale === "ar" ? arabicNumerals(number) : number}
        </Text>
      </View>
      <Text
        align="auto"
        className={`text-layl flex-1 ${locale === "ar" ? "font-quran text-19 leading-9" : "text-15"}`}
      >
        {chapter.title[locale]}
      </Text>
    </Pressable>
  );
}

export function AdhkarContents() {
  const { t } = useTranslation();
  const { viewStyle } = useAppDirection();
  const [query, setQuery] = useState("");

  return (
    <SafeAreaView className="bg-nur flex-1" edges={["top", "left", "right"]} style={viewStyle}>
      <FlatList
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 20 }}
        data={findAdhkarChapters(adhkarBook().chapters, query)}
        keyExtractor={(chapter) => chapter.id}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text align="auto" className="text-15 text-ink mx-5">
            {t("adhkarNoResults", { query: query.trim() })}
          </Text>
        }
        ListFooterComponent={
          <Text align="auto" className="text-13 text-ink mx-5 mt-6">
            {t("adhkarSource")}
          </Text>
        }
        ListHeaderComponent={
          <View className="mx-5 mb-2 gap-8">
            <View className="gap-1">
              <Text accessibilityRole="header" align="auto" className="text-29 text-layl font-bold">
                {t("adhkarBook")}
              </Text>
              <Text align="auto" className="text-17 text-ink">
                {t("adhkarSubtitle")}
              </Text>
              <Text align="auto" className="text-13 text-ink mt-2">
                {t("adhkarAuthor")}
              </Text>
              <Text align="auto" className="text-13 text-ink">
                {t("adhkarWaqf")}
              </Text>
            </View>

            <View className="gap-3">
              <Text accessibilityRole="header" align="auto" className="text-19 text-layl font-bold">
                {t("adhkarDailyTitle")}
              </Text>
              <View className="flex-row flex-wrap justify-between gap-y-3">
                {DAILY_ADHKAR_CHAPTERS.map((id) => (
                  <Pressable
                    accessibilityRole="button"
                    className="rounded-13 border-line min-h-16 w-[48.5%] justify-center border bg-white px-4 py-3"
                    key={id}
                    onPress={() => openChapter(id)}
                  >
                    <Text align="auto" className="text-15 text-layl font-bold">
                      {t(`adhkarDaily.${id}`)}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="gap-3">
              <Text accessibilityRole="header" align="auto" className="text-19 text-layl font-bold">
                {t("adhkarChapters")}
              </Text>
              <View className="gap-1.5">
                <Text align="auto" className="text-13 text-ink">
                  {t("adhkarSearch")}
                </Text>
                <TextInput
                  accessibilityLabel={t("adhkarSearch")}
                  autoCorrect={false}
                  className="rounded-13 border-line-strong text-layl border bg-white px-4 py-3"
                  clearButtonMode="while-editing"
                  onChangeText={setQuery}
                  returnKeyType="search"
                  value={query}
                />
              </View>
            </View>
          </View>
        }
        renderItem={({ item }) => <ChapterRow chapter={item} />}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
