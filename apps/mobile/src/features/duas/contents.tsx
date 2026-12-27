import { useState } from "react";
import { SectionList } from "react-native";
import { router } from "expo-router";
import { useTranslation } from "react-i18next";
import { duasForDate, findDuas, localDateFor, type DuaInfo } from "@pray-times/core";
import { PlayMark } from "@/components/player-bar";
import { Pressable, SafeAreaView, Text, TextInput, View } from "@/components/primitives";
import { allDuas, duaGroups } from "@/features/duas/duas";
import { DuaSource } from "@/features/duas/source";
import { useCurrentTime } from "@/lib/clock";
import { useAppDirection } from "@/lib/direction";
import { selectedCityForPreferences, usePreferencesStore } from "@/store/preferences-store";

function openDua(id: string) {
  router.push({ pathname: "/adhkar/[chapter]", params: { chapter: id } });
}

function DuaRow({ dua }: { dua: DuaInfo }) {
  const { t } = useTranslation();
  const locale = usePreferencesStore((state) => state.locale);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={
        dua.isRecited ? `${dua.title[locale]}. ${t("duasRecited")}` : dua.title[locale]
      }
      className="border-line mx-5 min-h-14 flex-row items-center gap-3 border-b py-2"
      onPress={() => openDua(dua.id)}
    >
      <Text
        align="auto"
        className={`text-layl flex-1 ${locale === "ar" ? "font-quran text-19 leading-9" : "text-15"}`}
      >
        {dua.title[locale]}
      </Text>
      {dua.isRecited ? <PlayMark isOnLight size={16} /> : null}
    </Pressable>
  );
}

export function DuaContents() {
  const { t } = useTranslation();
  const { viewStyle } = useAppDirection();
  const locale = usePreferencesStore((state) => state.locale);
  const timeZone = usePreferencesStore((state) => selectedCityForPreferences(state).timeZone);
  const today = localDateFor(timeZone, useCurrentTime());
  const [query, setQuery] = useState("");
  const sections = findDuas(duaGroups, query).map(({ id, duas }) => ({ id, data: duas }));

  return (
    <SafeAreaView className="bg-nur flex-1" edges={["top", "left", "right"]} style={viewStyle}>
      <SectionList
        contentContainerStyle={{ paddingBottom: 40, paddingTop: 20 }}
        keyExtractor={(dua) => dua.id}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          <Text align="auto" className="text-15 text-ink mx-5 mt-6">
            {t("duasNoResults", { query: query.trim() })}
          </Text>
        }
        ListFooterComponent={<DuaSource />}
        ListHeaderComponent={
          <View className="mx-5 gap-8">
            <View className="gap-1">
              <Text accessibilityRole="header" align="auto" className="text-29 text-layl font-bold">
                {t("duasTitle")}
              </Text>
              <Text align="auto" className="text-17 text-ink">
                {t("duasSubtitle")}
              </Text>
            </View>

            <View className="gap-3">
              <Text accessibilityRole="header" align="auto" className="text-19 text-layl font-bold">
                {t("duasToday")}
              </Text>
              <View className="flex-row flex-wrap justify-between gap-y-3">
                {duasForDate(today).map((id) => (
                  <Pressable
                    accessibilityRole="button"
                    className="rounded-13 border-line min-h-16 w-[48.5%] justify-center border bg-white px-4 py-3"
                    key={id}
                    onPress={() => openDua(id)}
                  >
                    <Text align="auto" className="text-15 text-layl font-bold">
                      {allDuas.find((dua) => dua.id === id)?.title[locale]}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            <View className="gap-1.5">
              <Text align="auto" className="text-13 text-ink">
                {t("duasSearch")}
              </Text>
              <TextInput
                accessibilityLabel={t("duasSearch")}
                autoCorrect={false}
                className="rounded-13 border-line-strong text-layl border bg-white px-4 py-3"
                clearButtonMode="while-editing"
                onChangeText={setQuery}
                returnKeyType="search"
                value={query}
              />
            </View>
          </View>
        }
        renderItem={({ item }) => <DuaRow dua={item} />}
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole="header"
            align="auto"
            className="text-19 text-layl mx-5 mt-8 mb-1 font-bold"
          >
            {t(`duasGroup.${section.id}`)}
          </Text>
        )}
        sections={sections}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
      />
    </SafeAreaView>
  );
}
