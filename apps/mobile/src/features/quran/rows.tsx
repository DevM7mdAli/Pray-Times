import { Fragment } from "react";
import { useTranslation } from "react-i18next";
import {
  arabicNumerals,
  localizedNumber,
  quranBlockAyahs,
  type QuranAyah,
  type QuranBlock,
  type QuranSurah,
  type SupportedLocale,
} from "@pray-times/core";
import { Footnotes, footnoted } from "@/components/footnotes";
import { Text, View } from "@/components/primitives";

type NumberedAyah = { number: number; ayah: QuranAyah };

export type QuranRow = {
  ayahs: NumberedAyah[];
  block: QuranBlock;
  /** Set on the first row of a block, which says what page or juz starts there. */
  starts?: { page: boolean };
};

/** One page of the mushaf to a row in Arabic, and one ayah to a row beside its translation. */
export function quranRows(surah: QuranSurah, locale: SupportedLocale): QuranRow[] {
  return surah.blocks.flatMap((block, index): QuranRow[] => {
    const ayahs = quranBlockAyahs(surah, index);
    const starts = { page: surah.blocks[index - 1]?.page !== block.page };
    if (locale === "ar") return [{ ayahs, block, starts }];
    return ayahs.map((ayah, position) => ({
      ayahs: [ayah],
      block,
      starts: position === 0 ? starts : undefined,
    }));
  });
}

/** Padded, because the pause marks of a first line would otherwise be cut off. */
const ARABIC = "font-quran text-nur text-ayah pt-2";

const RECITED = "bg-raml/15";

function ArabicText({
  ayahs,
  recitedAyah,
}: {
  ayahs: NumberedAyah[];
  recitedAyah: number | undefined;
}) {
  return (
    <Text accessibilityLanguage="ar" align="right" className={ARABIC} contentDirection="rtl">
      {ayahs.map(({ number, ayah }, index) => (
        <Fragment key={number}>
          {index > 0 ? " " : null}
          <Text className={number === recitedAyah ? RECITED : ""} contentDirection="rtl">
            {ayah.ar}
            <Text className="text-raml" contentDirection="rtl">
              {/* Tied to the ayah it ends, so it never starts a line. */}
              {`\u00a0﴿${arabicNumerals(number)}﴾`}
            </Text>
          </Text>
        </Fragment>
      ))}
    </Text>
  );
}

export function QuranRowView({
  basmala,
  locale,
  recitedAyah,
  row,
}: {
  basmala?: string;
  locale: SupportedLocale;
  recitedAyah: number | undefined;
  row: QuranRow;
}) {
  const { t } = useTranslation();
  const { ayahs, block, starts } = row;
  return (
    <View className="px-5">
      {starts ? (
        <View className="border-nur/10 mt-4 mb-2 flex-row justify-between border-t pt-3">
          <Text className="text-13 text-muted">
            {starts.page ? t("quranPage", { value: localizedNumber(block.page, locale) }) : null}
          </Text>
          {block.juz ? (
            <Text className="text-13 text-raml font-bold">
              {t("quranJuz", { value: localizedNumber(block.juz, locale) })}
            </Text>
          ) : null}
        </View>
      ) : null}
      {basmala ? (
        <Text accessibilityLanguage="ar" align="center" className={ARABIC} contentDirection="rtl">
          {basmala}
        </Text>
      ) : null}
      {locale === "ar" ? (
        <ArabicText ayahs={ayahs} recitedAyah={recitedAyah} />
      ) : (
        ayahs.map(({ number, ayah }) => (
          <View className="gap-3 py-4" key={number}>
            <ArabicText ayahs={[{ number, ayah }]} recitedAyah={recitedAyah} />
            <Text align="auto" className="text-15 text-nur">
              <Text className="text-15 text-muted">{number}. </Text>
              {footnoted(ayah.en, locale, "ltr")}
            </Text>
            <Footnotes locale={locale} notes={ayah.notes ?? []} />
          </View>
        ))
      )}
    </View>
  );
}
