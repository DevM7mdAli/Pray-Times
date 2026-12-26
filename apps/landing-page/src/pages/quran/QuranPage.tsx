import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import type { QuranSurahList } from "@pray-times/core";
import surahList from "@pray-times/quran/surah-list.json";
import { SiteFooter } from "../../components/SiteFooter";
import { useDocumentLocale, useLocale } from "../../i18n/useLocale";
import { TodayHeader } from "../today/components/TodayHeader";
import { Sources } from "./components/Sources";
import { SurahList } from "./components/SurahList";
import { SurahReader } from "./components/SurahReader";
import { placeFrom } from "./quranParams";

const { surahs, textVersion, translationVersion } = surahList as QuranSurahList;

export function QuranPage() {
  const { t } = useTranslation("quran");
  const locale = useLocale();
  const [searchParams] = useSearchParams();
  const place = placeFrom(surahs, searchParams);
  const name = place && (locale === "ar" ? place.surah.name : place.surah.transliteration);

  useDocumentLocale({ title: name ? `${t("surah", { name })} | ${t("title")}` : t("title") });

  return (
    <div className="min-h-screen bg-layl text-nur antialiased">
      <TodayHeader />
      <main className="mx-auto w-shell-today pb-14 pt-10 max-mobile:w-[calc(100%-28px)] max-mobile:pt-7">
        {place ? (
          <SurahReader
            key={place.surah.number}
            surahs={surahs}
            info={place.surah}
            startAyah={place.ayah}
            previous={surahs[place.surah.number - 2]}
            next={surahs[place.surah.number]}
          />
        ) : (
          <SurahList surahs={surahs} />
        )}
        <Sources textVersion={textVersion} translationVersion={translationVersion} />
      </main>
      <SiteFooter />
    </div>
  );
}
