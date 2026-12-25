import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { findSurahs, localizedNumber, type QuranSurahInfo } from "@pray-times/core";
import { useLocale } from "../../../i18n/useLocale";
import { useQuranPlaces } from "../../../stores/quranPlaces";
import { surahLink } from "../quranParams";

export function SurahList({ surahs }: { surahs: readonly QuranSurahInfo[] }) {
  const { t } = useTranslation("quran");
  const locale = useLocale();
  const places = useQuranPlaces((state) => state.places);
  const [query, setQuery] = useState("");
  const found = findSurahs(surahs, query);

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="m-0 font-display text-29 font-bold leading-snug">{t("title")}</h1>

      {places.length > 0 ? (
        <>
          <h2 className="mb-3 mt-8 font-display text-19 font-bold">{t("continueTitle")}</h2>
          <ul className="m-0 grid list-none grid-cols-3 gap-3 p-0 max-mobile:grid-cols-1">
            {places.map((place) => {
              const surah = surahs[place.surah - 1];
              return surah ? (
                <li key={place.surah}>
                  <Link
                    className="flex h-full min-h-16 flex-col justify-center rounded-13 border border-nur/[0.13] bg-layl-soft px-4 py-3 hover:border-raml"
                    to={surahLink(place)}
                  >
                    <span className="font-bold">
                      {locale === "ar" ? surah.name : surah.transliteration}
                    </span>
                    <span className="text-13 text-muted">
                      {t("page", { value: localizedNumber(place.page, locale) })}
                    </span>
                  </Link>
                </li>
              ) : null;
            })}
          </ul>
        </>
      ) : null}

      <div className="mb-2 mt-8 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 className="m-0 font-display text-19 font-bold">{t("surahsTitle")}</h2>
        <div className="grid gap-1.5 max-mobile:w-full">
          <label className="text-13" htmlFor="surah-search">
            {t("searchLabel")}
          </label>
          <input
            className="min-h-11 w-80 rounded-10 border border-nur/20 bg-layl-soft px-3 text-base text-nur max-mobile:w-full"
            id="surah-search"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      <ul className="m-0 list-none p-0">
        {found.map((surah) => (
          <li key={surah.number} className="border-b border-nur/10">
            <Link
              className="flex items-center gap-3 py-3 hover:text-raml"
              to={surahLink({ surah: surah.number })}
            >
              <span className="w-8 shrink-0 text-muted">
                {localizedNumber(surah.number, locale)}
              </span>
              {locale === "ar" ? (
                <span className="flex-1 font-bold">{surah.name}</span>
              ) : (
                <span className="flex-1">
                  <span className="block font-bold">{surah.transliteration}</span>
                  <span className="block text-13 text-muted">{surah.meaning}</span>
                </span>
              )}
              <span className="text-13 text-muted">
                {t("ayahCount", { value: localizedNumber(surah.ayahCount, locale) })}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="m-0" role="status">
        {found.length === 0 ? t("noResults", { query: query.trim() }) : null}
      </p>
    </div>
  );
}
