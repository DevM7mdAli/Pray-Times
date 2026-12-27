import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { localizedNumber, type Ayah } from "@pray-times/core";
import { useLocale } from "../i18n/useLocale";

/**
 * The verse and its attribution. Returns a fragment, for the caller's own blockquote.
 */
export function AyahQuote({ ayah, className = "" }: { ayah: Ayah; className?: string }) {
  const { t } = useTranslation("common");
  const locale = useLocale();
  const surah =
    locale === "en" && ayah.surah.englishName ? ayah.surah.englishName : ayah.surah.name;

  return (
    <>
      <p
        className={clsx("m-0 font-quran text-display-md leading-loose", className)}
        lang="ar"
        dir="rtl"
      >
        ﴿{ayah.text}﴾
      </p>
      <cite className="mt-3 block font-display text-13 font-bold not-italic text-ink">
        {surah} · {t("verseNumber")} {localizedNumber(ayah.numberInSurah, locale)}
      </cite>
    </>
  );
}
