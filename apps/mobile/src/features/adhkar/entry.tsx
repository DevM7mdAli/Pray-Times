import { localizedNumber, type AdhkarEntry, type SupportedLocale } from "@pray-times/core";
import { Footnotes, footnoted } from "@/components/footnotes";
import { Text, View } from "@/components/primitives";
import { Counter } from "@/features/adhkar/counter";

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
