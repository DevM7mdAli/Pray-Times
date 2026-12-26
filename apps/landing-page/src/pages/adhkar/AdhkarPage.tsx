import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { followsIthnaAshariMethod } from "@pray-times/core";
import { SiteFooter } from "../../components/SiteFooter";
import { useDocumentLocale, useLocale } from "../../i18n/useLocale";
import { adhkarQuery } from "../../queries/adhkar";
import { useSelectedCity } from "../../stores/preferences";
import { DuasPage } from "../duas/DuasPage";
import { TodayHeader } from "../today/components/TodayHeader";
import { chapterFrom } from "./adhkarParams";
import { BookContents } from "./components/BookContents";
import { ChapterReader } from "./components/ChapterReader";

/** The book, or the duas in its place where the method is one that reads them. */
export function AdhkarPage() {
  return followsIthnaAshariMethod(useSelectedCity()) ? <DuasPage /> : <HisnAlMuslim />;
}

function HisnAlMuslim() {
  const { t } = useTranslation(["adhkar", "today"]);
  const locale = useLocale();
  const [searchParams] = useSearchParams();
  const { data: book, isError } = useQuery(adhkarQuery());
  const view = book && chapterFrom(book, searchParams);

  useDocumentLocale({
    title: view ? `${view.chapter.title[locale]} | ${t("title")}` : t("title"),
  });

  return (
    <div className="min-h-screen bg-layl text-nur antialiased">
      <TodayHeader />
      <main className="mx-auto w-shell-today pb-14 pt-10 max-mobile:w-[calc(100%-28px)] max-mobile:pt-7">
        {view ? (
          <ChapterReader key={view.chapter.id} {...view} />
        ) : book ? (
          <BookContents book={book} />
        ) : isError ? (
          <div role="alert">
            <h1 className="m-0 text-19 font-bold">{t("errorTitle")}</h1>
            <p className="mb-4 mt-1 text-muted">{t("errorBody")}</p>
            {/* Browsers remember a failed import, so only a new page load tries again. */}
            <button
              className="min-h-11 cursor-pointer rounded-10 border-0 bg-raml px-4 text-13 font-bold text-layl hover:bg-raml-pale"
              type="button"
              onClick={() => window.location.reload()}
            >
              {t("today:retry")}
            </button>
          </div>
        ) : (
          <p className="m-0" role="status">
            {t("loading")}
          </p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
