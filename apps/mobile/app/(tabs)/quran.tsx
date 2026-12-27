import { useState } from "react";
import { FlatList } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import {
  findSurahs,
  localizedNumber,
  type QuranPlace,
  type QuranSurahInfo,
} from "@pray-times/core";
import { Pressable, SafeAreaView, Text, TextInput, View } from "@/components/primitives";
import { Sources } from "@/features/quran/sources";
import { surahs } from "@/features/quran/surahs";
import { useAppDirection } from "@/lib/direction";
import { usePreferencesStore } from "@/store/preferences-store";
import { useQuranPlacesStore } from "@/store/quran-places-store";

function openSurah({ surah, ayah }: Pick<QuranPlace, "surah"> & { ayah?: number }) {
  router.push({ pathname: "/quran/[surah]", params: { surah, ayah } });
}

function SurahRow({ surah }: { surah: QuranSurahInfo }) {
  const { t } = useTranslation();
  const locale = usePreferencesStore((state) => state.locale);
  return (
    <Pressable
      accessibilityRole="button"
      className="border-line mx-5 min-h-14 flex-row items-center gap-3 border-b py-2"
      onPress={() => openSurah({ surah: surah.number })}
    >
      <View className="w-8 items-start">
        <Text className="text-15 text-ink">{localizedNumber(surah.number, locale)}</Text>
      </View>
      <View className="flex-1">
        <Text align="auto" className="text-17 text-layl font-bold">
          {locale === "ar" ? surah.name : surah.transliteration}
        </Text>
        {locale === "en" ? (
          <Text align="auto" className="text-13 text-ink">
            {surah.meaning}
          </Text>
        ) : null}
      </View>
      <Text className="text-13 text-ink">
        {t("quranAyahCount", { value: localizedNumber(surah.ayahCount, locale) })}
      </Text>
    </Pressable>
  );
}

function ContinueReading() {
  const { t } = useTranslation();
  const locale = usePreferencesStore((state) => state.locale);
  const places = useQuranPlacesStore((state) => state.places);
  if (places.length === 0) return null;
  return (
    <View className="gap-3">
      <Text accessibilityRole="header" align="auto" className="text-19 text-layl font-bold">
        {t("quranContinueTitle")}
      </Text>
      {places.map((place) => {
        const surah = surahs[place.surah - 1]!;
        return (
          <Pressable
            accessibilityRole="button"
            className="rounded-13 border-line min-h-14 flex-row items-center justify-between gap-3 border bg-white px-4 py-3"
            key={place.surah}
            onPress={() => openSurah(place)}
          >
            <Text align="auto" className="text-17 text-layl flex-1 font-bold">
              {locale === "ar" ? surah.name : surah.transliteration}
            </Text>
            <Text className="text-13 text-ink">
              {t("quranPage", { value: localizedNumber(place.page, locale) })}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function QuranScreen() {
  const { t } = useTranslation();
  const { viewStyle } = useAppDirection();
  const [query, setQuery] = useState("");

  return (
    <SafeAreaView className="bg-nur flex-1" edges={["top", "left", "right"]} style={viewStyle}>
      <FlatList
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 20 }}
        data={findSurahs(surahs, query)}
        keyExtractor={({ number }) => String(number)}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text align="auto" className="text-15 text-ink mx-5">
            {t("quranNoResults", { query: query.trim() })}
          </Text>
        }
        ListFooterComponent={<Sources />}
        ListHeaderComponent={
          <View className="mx-5 mb-2 gap-8">
            <Text accessibilityRole="header" align="auto" className="text-29 text-layl font-bold">
              {t("quranTitle")}
            </Text>
            <ContinueReading />
            <View className="gap-3">
              <Text accessibilityRole="header" align="auto" className="text-19 text-layl font-bold">
                {t("quranSurahsTitle")}
              </Text>
              <View className="gap-1.5">
                <Text align="auto" className="text-13 text-ink">
                  {t("quranSearch")}
                </Text>
                <TextInput
                  accessibilityLabel={t("quranSearch")}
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
        renderItem={({ item }) => <SurahRow surah={item} />}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
}
