import { memo, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useNavigationType } from "react-router";
import type { DuaInfo, DuaLine } from "@pray-times/core";
import { ArrowIcon } from "../../../components/icons";
import { useLocale } from "../../../i18n/useLocale";
import { scrollToRecited } from "../../../lib/scrollToRecited";
import { duaQuery } from "../../../queries/duas";
import { ADHKAR_ROUTE } from "../../../routes";
import { Counter } from "../../adhkar/components/Counter";
import { duaLink, type DuaView } from "../duaParams";
import { DuaPlayer } from "./DuaPlayer";

export function DuaReader({ info, previous, next }: DuaView) {
  const { t } = useTranslation(["duas", "today"]);
  const locale = useLocale();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const followedLink = useNavigationType() === "PUSH";
  const { data: dua, isError } = useQuery(duaQuery(info.id));
  const [recitedLine, setRecitedLine] = useState<number>();

  useEffect(() => {
    if (recitedLine !== undefined) scrollToRecited(lineElementId(recitedLine), "center");
  }, [recitedLine]);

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
        {t("all")}
      </Link>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mb-6 mt-2 font-display text-27 font-bold leading-normal outline-none max-mobile:text-22"
      >
        {info.title[locale]}
      </h1>

      {dua ? (
        <>
          {dua.lines.map((line, index) => (
            <Line key={index} index={index} line={line} isRecited={index === recitedLine} />
          ))}
          {dua.recitations ? (
            <DuaPlayer
              recitations={dua.recitations}
              line={recitedLine}
              onLineChange={setRecitedLine}
              readingLine={readingLine}
            />
          ) : null}
          <nav
            className="mt-6 flex justify-between gap-6 border-t border-line pt-6"
            aria-label={t("nav")}
          >
            {previous ? <Neighbour dua={previous} label={t("previous")} /> : null}
            {next ? <Neighbour dua={next} label={t("next")} className="text-end" /> : null}
          </nav>
        </>
      ) : isError ? (
        <div role="alert">
          <p className="m-0 text-19 font-bold">{t("errorTitle")}</p>
          <p className="mb-4 mt-1 text-ink">{t("errorBody")}</p>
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
    </article>
  );
}

const lineElementId = (line: number) => `line-${line + 1}`;

/** The first line that is on the screen, below its very edge. */
function readingLine(): number {
  const lines = [...document.querySelectorAll("[data-dua-line]")];
  const edge = window.innerHeight * 0.1;
  return Math.max(
    0,
    lines.findIndex((line) => line.getBoundingClientRect().bottom > edge)
  );
}

/**
 * A phrase of the dua: its Arabic, and the translation for English readers.
 * Kept as it is while others are recited, because a dua can have 800 of them.
 */
const Line = memo(function Line({
  index,
  line,
  isRecited,
}: {
  index: number;
  line: DuaLine;
  isRecited: boolean;
}) {
  const locale = useLocale();
  return (
    <div
      id={lineElementId(index)}
      data-dua-line
      className={clsx("-mx-2 px-2", isRecited && "rounded-10 bg-raml/50")}
    >
      {line.section ? (
        <h2 className="mb-2 mt-9 font-display text-17 font-bold text-raml-deep">
          {line.section[locale]}
        </h2>
      ) : null}
      {line.isInstruction ? (
        <p className="mb-3 mt-7 text-15 text-raml-deep">{line[locale]}</p>
      ) : (
        <div className="py-2.5">
          <p className="m-0 font-quran text-22 leading-loose" lang="ar" dir="rtl">
            {line.ar}
          </p>
          {locale === "en" ? <p className="mb-0 mt-1 text-15 text-ink">{line.en}</p> : null}
          {line.repeat ? <Counter total={line.repeat} /> : null}
        </div>
      )}
    </div>
  );
});

function Neighbour({
  dua,
  label,
  className = "",
}: {
  dua: DuaInfo;
  label: string;
  className?: string;
}) {
  const locale = useLocale();
  return (
    <Link
      className={`min-w-0 flex-1 hover:underline hover:underline-offset-4 ${className}`}
      to={duaLink(dua)}
    >
      <span className="block text-13 text-ink">{label}</span>
      {dua.title[locale]}
    </Link>
  );
}
