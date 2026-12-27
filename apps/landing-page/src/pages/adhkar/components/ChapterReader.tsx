import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigationType } from "react-router";
import type { AdhkarChapter } from "@pray-times/core";
import { ArrowIcon } from "../../../components/icons";
import { useLocale } from "../../../i18n/useLocale";
import { ADHKAR_ROUTE } from "../../../routes";
import { chapterLink, type ChapterView } from "../adhkarParams";
import { Entry } from "./Entry";

export function ChapterReader({ chapter, previous, next }: ChapterView) {
  const { t } = useTranslation("adhkar");
  const locale = useLocale();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const followedLink = useNavigationType() === "PUSH";

  // The link that led here is gone, so the keyboard and screen readers start at the title.
  useEffect(() => {
    if (followedLink) headingRef.current?.focus({ preventScroll: true });
  }, [followedLink]);

  return (
    <article className="mx-auto max-w-3xl">
      <Link
        className="inline-flex min-h-11 items-center gap-2 font-bold text-layl hover:underline hover:underline-offset-4"
        to={ADHKAR_ROUTE}
      >
        <ArrowIcon className="size-4 stroke-2 ltr:rotate-180" />
        {t("allChapters")}
      </Link>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mb-6 mt-2 font-display text-27 font-bold leading-normal outline-none max-mobile:text-22"
      >
        {chapter.title[locale]}
      </h1>

      {chapter.entries.map((entry, index) => (
        <Entry key={index} entry={entry} />
      ))}

      <nav
        className="flex justify-between gap-6 border-t border-line pt-6"
        aria-label={t("chapterNav")}
      >
        {previous ? <Neighbour chapter={previous} label={t("previous")} /> : null}
        {next ? <Neighbour chapter={next} label={t("next")} className="ms-auto text-end" /> : null}
      </nav>
    </article>
  );
}

function Neighbour({
  chapter,
  label,
  className = "",
}: {
  chapter: AdhkarChapter;
  label: string;
  className?: string;
}) {
  const locale = useLocale();
  return (
    <Link
      className={`max-w-[48%] hover:underline hover:underline-offset-4 ${className}`}
      to={chapterLink(chapter)}
    >
      <span className="block text-13 text-ink">{label}</span>
      {chapter.title[locale]}
    </Link>
  );
}
