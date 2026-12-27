import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import {
  DAILY_ADHKAR_CHAPTERS,
  arabicNumerals,
  findAdhkarChapters,
  type AdhkarBook,
} from "@pray-times/core";
import { useLocale } from "../../../i18n/useLocale";
import { chapterLink } from "../adhkarParams";

export function BookContents({ book }: { book: AdhkarBook }) {
  const { t } = useTranslation("adhkar");
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const chapters = findAdhkarChapters(book.chapters, query);

  return (
    <>
      <h1 className="m-0 font-display text-29 font-bold leading-snug">{t("title")}</h1>
      <p className="mb-0 mt-1 text-17 text-ink">{t("subtitle")}</p>
      <p className="mb-0 mt-3 text-ink">
        {t("author")}
        <span className="block">{t("waqf")}</span>
      </p>

      <h2 className="mb-3 mt-10 font-display text-19 font-bold">{t("dailyTitle")}</h2>
      <ul className="m-0 grid list-none grid-cols-4 gap-3 p-0 max-tablet:grid-cols-2">
        {DAILY_ADHKAR_CHAPTERS.map((id) => (
          <li key={id}>
            <Link
              className="flex h-full min-h-16 items-center rounded-13 border border-line bg-white px-4 py-3 font-bold hover:border-layl"
              to={chapterLink({ id })}
            >
              {t(`daily.${id}`)}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mb-2 mt-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 className="m-0 font-display text-19 font-bold">{t("chaptersTitle")}</h2>
        <div className="grid gap-1.5 max-mobile:w-full">
          <label className="text-13" htmlFor="adhkar-search">
            {t("searchLabel")}
          </label>
          <input
            className="min-h-11 w-80 rounded-10 border border-line-strong bg-white px-3 text-base text-layl max-mobile:w-full"
            id="adhkar-search"
            type="search"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
      </div>
      {chapters.length > 0 ? (
        <ul className="m-0 list-none columns-2 gap-10 p-0 max-tablet:columns-1">
          {chapters.map((chapter) => (
            <li key={chapter.id} className="break-inside-avoid border-b border-line">
              <Link
                className="flex gap-3 py-3 hover:underline hover:underline-offset-4"
                to={chapterLink(chapter)}
              >
                {/* The introduction and the merit of dhikr come before chapter 1. */}
                <span className="w-7 shrink-0 text-ink">
                  {/^\d+$/.test(chapter.id)
                    ? locale === "ar"
                      ? arabicNumerals(chapter.id)
                      : chapter.id
                    : null}
                </span>
                {chapter.title[locale]}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="m-0" role="status">
        {chapters.length === 0 ? t("noResults", { query: query.trim() }) : null}
      </p>

      <p className="mb-0 mt-8 max-w-prose text-13 text-ink">{t("source")}</p>
    </>
  );
}
