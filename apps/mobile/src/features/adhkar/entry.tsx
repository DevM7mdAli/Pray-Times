import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  adhkarTextParts,
  arabicNumerals,
  type AdhkarEntry,
  type SupportedLocale,
} from "@pray-times/core";
import { Pressable, Text, View } from "@/components/primitives";

function digits(value: number, locale: SupportedLocale): string {
  return locale === "ar" ? arabicNumerals(value) : String(value);
}

/** The text with its footnote numbers set small, in brackets as in the printed book. */
function marked(text: string, locale: SupportedLocale, direction: "rtl" | "ltr"): ReactNode[] {
  return adhkarTextParts(text).map((part, index) =>
    part.kind === "text" ? (
      part.text
    ) : (
      <Text className="text-13 text-raml" contentDirection={direction} key={index}>
        {/* Tied to the word before it, so it never starts a line. */}
        {`\u00a0(${digits(part.number, locale)})`}
      </Text>
    )
  );
}

/** A paragraph of the book: its Arabic, the translation for English readers, and its footnotes. */
export function Entry({ entry, locale }: { entry: AdhkarEntry; locale: SupportedLocale }) {
  return (
    <View className="border-nur/10 gap-4 border-t py-6">
      <View className="gap-1">
        {entry.number ? (
          <Text align="auto" className="text-13 text-muted">
            {digits(entry.number, locale)}
          </Text>
        ) : null}
        <Text
          accessibilityLanguage="ar"
          align="right"
          className="font-quran text-nur text-2xl leading-12"
          contentDirection="rtl"
        >
          {marked(entry.text.ar, locale, "rtl")}
        </Text>
      </View>
      {locale === "en" ? (
        <Text align="auto" className="text-15 text-nur">
          {marked(entry.text.en, locale, "ltr")}
        </Text>
      ) : null}
      {entry.repeat ? <Counter locale={locale} total={entry.repeat} /> : null}
      {entry.notes.length > 0 ? (
        <View className="gap-2">
          {entry.notes.map((note, index) => (
            <View className="flex-row gap-2" key={index}>
              <Text className="text-13 text-raml">{digits(index + 1, locale)}</Text>
              <Text align="auto" className="text-13 text-muted flex-1">
                {note[locale]}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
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
        value: digits(count, locale),
        total: digits(total, locale),
      })}
      accessibilityRole="button"
      className={`rounded-13 min-h-12 min-w-36 flex-row items-center justify-between gap-4 self-start border px-4 ${isDone ? "border-success" : "border-raml/40"}`}
      onPress={() => setCount(isDone ? 0 : count + 1)}
    >
      <Text className={`font-bold ${colour}`}>{t(isDone ? "adhkarCounted" : "adhkarCount")}</Text>
      <Text className={`font-bold ${colour}`}>
        {digits(count, locale)} / {digits(total, locale)}
      </Text>
    </Pressable>
  );
}
