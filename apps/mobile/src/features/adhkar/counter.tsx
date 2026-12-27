import { useState } from "react";
import { useTranslation } from "react-i18next";
import { localizedNumber, type SupportedLocale } from "@pray-times/core";
import { Pressable, Text } from "@/components/primitives";

/** Counts taps up to the number the text asks for. Kept only while it is open. */
export function Counter({ locale, total }: { locale: SupportedLocale; total: number }) {
  const { t } = useTranslation();
  const [count, setCount] = useState(0);
  const isDone = count === total;
  const colour = isDone ? "text-nur" : "text-layl";

  return (
    <Pressable
      accessibilityLabel={t(isDone ? "adhkarCountAgain" : "adhkarCountLabel", {
        value: localizedNumber(count, locale),
        total: localizedNumber(total, locale),
      })}
      accessibilityRole="button"
      className={`rounded-13 min-h-12 min-w-36 flex-row items-center justify-between gap-4 self-start border px-4 ${isDone ? "border-layl bg-layl" : "border-line-strong bg-white"}`}
      onPress={() => setCount(isDone ? 0 : count + 1)}
    >
      <Text className={`font-bold ${colour}`}>{t(isDone ? "adhkarCounted" : "adhkarCount")}</Text>
      <Text className={`font-bold ${colour}`}>
        {localizedNumber(count, locale)} / {localizedNumber(total, locale)}
      </Text>
    </Pressable>
  );
}
