import clsx from "clsx";
import { useTranslation } from "react-i18next";
import {
  arabicNumerals,
  localizedNumber,
  quranBlockAyahs,
  type QuranAyah,
  type QuranSurah,
} from "@pray-times/core";
import { FootnotedText, Footnotes } from "../../../components/Footnotes";
import { useLocale } from "../../../i18n/useLocale";

const ARABIC = "m-0 font-quran text-ayah";

/** How far down the window a link to an ayah puts it. */
const LANDING = "scroll-mt-[10vh]";

const RECITED = "rounded-10 bg-raml/50";

export function ayahElementId(ayah: number): string {
  return `ayah-${ayah}`;
}

function AyahNumber({ number }: { number: number }) {
  return <span className="whitespace-nowrap text-raml-deep">﴿{arabicNumerals(number)}﴾</span>;
}

/** One page of the mushaf: running text in Arabic, or ayah by ayah beside its translation. */
export function Block({
  surah,
  index,
  recitedAyah,
}: {
  surah: QuranSurah;
  index: number;
  recitedAyah: number | undefined;
}) {
  const { t } = useTranslation("quran");
  const locale = useLocale();
  const block = surah.blocks[index]!;
  const ayahs = quranBlockAyahs(surah, index);
  const startsPage = surah.blocks[index - 1]?.page !== block.page;

  return (
    <section>
      <p className="mb-3 mt-6 flex justify-between border-t border-line pt-3 text-13 text-ink">
        <span>{startsPage ? t("page", { value: localizedNumber(block.page, locale) }) : null}</span>
        {block.juz ? (
          <strong className="text-raml-deep">
            {t("juz", { value: localizedNumber(block.juz, locale) })}
          </strong>
        ) : null}
      </p>
      {index === 0 && surah.basmala ? (
        <p className={`${ARABIC} text-center`} lang="ar" dir="rtl">
          {surah.basmala}
        </p>
      ) : null}
      {locale === "ar" ? (
        <p className={ARABIC}>
          {ayahs.map(({ number, ayah }) => (
            <span
              key={number}
              id={ayahElementId(number)}
              data-ayah={number}
              className={clsx(LANDING, number === recitedAyah && RECITED)}
            >
              {ayah.ar} <AyahNumber number={number} />{" "}
            </span>
          ))}
        </p>
      ) : (
        ayahs.map(({ number, ayah }) => (
          <TranslatedAyah
            key={number}
            number={number}
            ayah={ayah}
            isRecited={number === recitedAyah}
          />
        ))
      )}
    </section>
  );
}

function TranslatedAyah({
  number,
  ayah,
  isRecited,
}: {
  number: number;
  ayah: QuranAyah;
  isRecited: boolean;
}) {
  const { t } = useTranslation("quran");
  const id = ayahElementId(number);
  return (
    <div id={id} data-ayah={number} className={clsx(LANDING, "py-4", isRecited && RECITED)}>
      <p className={ARABIC} lang="ar" dir="rtl">
        {ayah.ar} <AyahNumber number={number} />
      </p>
      <p className="mb-0 mt-3 text-15">
        <span className="text-ink">{number}.</span> <FootnotedText text={ayah.en} id={id} />
      </p>
      <Footnotes notes={ayah.notes ?? []} id={id} label={t("notes")} />
    </div>
  );
}
