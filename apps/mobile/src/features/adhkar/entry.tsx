import { useState } from "react";
import { useTranslation } from "react-i18next";
import { localizedNumber, type AdhkarEntry, type SupportedLocale } from "@pray-times/core";
import { Footnotes, footnoted } from "@/components/footnotes";
import { Pressable, Text, View } from "@/components/primitives";

/** A paragraph of the book: its Arabic, the translation for English readers, and its footnotes. */
export function Entry({ entry, locale }: { entry: AdhkarEntry; locale: SupportedLocale }) {
  return (
    <View className="border-nur/10 gap-4 border-t py-6">
      <View className="gap-1">
        {entry.number ? (
          <Text align="auto" className="text-13 text-muted">
            {localizedNumber(entry.number, locale)}
          </Text>
        ) : null}
        <Text
          accessibilityLanguage="ar"
          align="right"
          className="font-quran text-nur text-2xl leading-12"
          contentDirection="rtl"
        >
          {footnoted(entry.text.ar, locale, "rtl")}
        </Text>
      </View>
      {locale === "en" ? (
        <Text align="auto" className="text-15 text-nur">
          {footnoted(entry.text.en, locale, "ltr")}
        </Text>
      ) : null}
      {entry.repeat ? <Counter locale={locale} total={entry.repeat} /> : null}
      <Footnotes locale={locale} notes={entry.notes.map((note) => note[locale])} />
    </View>
  );
}

/** Counts taps up to the book's number. Kept only while the chapter is open. */
function Counter({ locale, total }: { locale: SupportedLocale; total: number }) {
  const { t } = useTranslation();
  const [count, setCount] = useState(0);
  const isDone = count === total;
  const colour = isDone ? "text-success" : "text-raml";

  return (
    <Pressable
      accessibilityLabel={t(isDone ? "adhkarCountAgain" : "adhkarCountLabel", {
        value: localizedNumber(count, locale),
        total: localizedNumber(total, locale),
      })}
      accessibilityRole="button"
      className={`rounded-13 min-h-12 min-w-36 flex-row items-center justify-between gap-4 self-start border px-4 ${isDone ? "border-success" : "border-raml/40"}`}
      onPress={() => setCount(isDone ? 0 : count + 1)}
    >
      <Text className={`font-bold ${colour}`}>{t(isDone ? "adhkarCounted" : "adhkarCount")}</Text>
      <Text className={`font-bold ${colour}`}>
        {localizedNumber(count, locale)} / {localizedNumber(total, locale)}
      </Text>
    </Pressable>
  );
}
