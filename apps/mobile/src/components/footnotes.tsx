import type { ReactNode } from "react";
import { footnotedParts, localizedNumber, type SupportedLocale } from "@pray-times/core";
import { Text, View } from "@/components/primitives";

/** The text with its footnote numbers set small, in brackets as in a printed book. */
export function footnoted(
  text: string,
  locale: SupportedLocale,
  direction: "rtl" | "ltr"
): ReactNode[] {
  return footnotedParts(text).map((part, index) =>
    part.kind === "text" ? (
      part.text
    ) : (
      <Text className="text-13 text-raml-deep" contentDirection={direction} key={index}>
        {/* Tied to the word before it, so it never starts a line. */}
        {`\u00a0(${localizedNumber(part.number, locale)})`}
      </Text>
    )
  );
}

export function Footnotes({
  locale,
  notes,
}: {
  locale: SupportedLocale;
  notes: readonly string[];
}) {
  if (notes.length === 0) return null;
  return (
    <View className="gap-2">
      {notes.map((note, index) => (
        <View className="flex-row gap-2" key={index}>
          <Text className="text-13 text-raml-deep">{localizedNumber(index + 1, locale)}</Text>
          <Text align="auto" className="text-13 text-ink flex-1">
            {note}
          </Text>
        </View>
      ))}
    </View>
  );
}
