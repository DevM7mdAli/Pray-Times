import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { Link, useLocation, useNavigationType } from "react-router";
import {
  localizedNumber,
  quranBlockIndex,
  type QuranSurah,
  type QuranSurahInfo,
} from "@pray-times/core";
import { ArrowIcon } from "../../../components/icons";
import { useLocale } from "../../../i18n/useLocale";
import { scrollToRecited } from "../../../lib/scrollToRecited";
import { surahQuery } from "../../../queries/quran";
import { QURAN_ROUTE } from "../../../routes";
import { useQuranPlaces } from "../../../stores/quranPlaces";
import { surahLink } from "../quranParams";
import { Block, ayahElementId } from "./Block";
import { RecitationPlayer } from "./RecitationPlayer";

export function SurahReader({
  surahs,
  info,
  startAyah,
  previous,
  next,
}: {
  surahs: readonly QuranSurahInfo[];
  info: QuranSurahInfo;
  startAyah: number;
  previous: QuranSurahInfo | undefined;
  next: QuranSurahInfo | undefined;
}) {
  const { t } = useTranslation(["quran", "today"]);
  const locale = useLocale();
  const { data: surah, isError } = useQuery(surahQuery(info.number));
  const remember = useQuranPlaces((state) => state.remember);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const followedLink = useNavigationType() === "PUSH";
  const readingAyahRef = useRef(startAyah);
  const [recitedAyah, setRecitedAyah] = useState<number>();

  // The link that led here is gone, so the keyboard and screen readers start at the title.
  useEffect(() => {
    if (followedLink) headingRef.current?.focus({ preventScroll: true });
  }, [followedLink]);

  const name = (candidate: QuranSurahInfo) =>
    locale === "ar" ? candidate.name : candidate.transliteration;

  return (
    <article className="mx-auto max-w-3xl">
      <Link
        className="inline-flex min-h-11 items-center gap-2 font-bold text-layl hover:underline hover:underline-offset-4"
        to={QURAN_ROUTE}
      >
        <ArrowIcon className="size-4 stroke-2 ltr:rotate-180" />
        {t("allSurahs")}
      </Link>
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="mb-0 mt-2 font-display text-27 font-bold leading-normal outline-none max-mobile:text-22"
      >
        {t("surah", { name: name(info) })}
      </h1>
      <p className="mb-6 mt-1 text-13 text-ink">
        {locale === "en" ? `${info.meaning} · ` : null}
        {t("ayahCount", { value: localizedNumber(info.ayahCount, locale) })} · {t(info.revelation)}
      </p>

      {surah ? (
        <>
          <SurahText surah={surah} ayahRef={readingAyahRef} recitedAyah={recitedAyah} />
          <RecitationPlayer
            surahs={surahs}
            info={info}
            ayah={recitedAyah}
            onAyahChange={setRecitedAyah}
            readingAyah={() => readingAyahRef.current}
          />
        </>
      ) : isError ? (
        <div role="alert">
          <h2 className="m-0 text-19 font-bold">{t("errorTitle")}</h2>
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

      <nav
        className="mt-8 flex justify-between gap-6 border-t border-line pt-6"
        aria-label={t("surahNav")}
      >
        {previous ? (
          <Link
            className="hover:underline hover:underline-offset-4"
            to={surahLink({ surah: previous.number })}
          >
            <span className="block text-13 text-ink">{t("previous")}</span>
            {name(previous)}
          </Link>
        ) : null}
        {next ? (
          <Link
            className="ms-auto text-end hover:underline hover:underline-offset-4"
            to={surahLink({ surah: next.number })}
            onClick={() => remember({ surah: next.number, ayah: 1, page: next.page }, info.number)}
          >
            <span className="block text-13 text-ink">{t("next")}</span>
            {name(next)}
          </Link>
        ) : null}
      </nav>
    </article>
  );
}

/** Keeps the ayah being read in the address, for a reload or a copied link. */
function showInAddress(ayah: number) {
  const url = new URL(window.location.href);
  if (ayah > 1) url.searchParams.set("ayah", String(ayah));
  else url.searchParams.delete("ayah");
  window.history.replaceState(window.history.state, "", url);
}

function SurahText({
  surah,
  ayahRef,
  recitedAyah,
}: {
  surah: QuranSurah;
  /** Kept at the ayah being read. */
  ayahRef: RefObject<number>;
  recitedAyah: number | undefined;
}) {
  const locale = useLocale();
  const remember = useQuranPlaces((state) => state.remember);
  const rootRef = useRef<HTMLDivElement>(null);
  const isFirstPage = useLocation().key === "default";
  // Going back is left to the browser, which knows the exact position.
  const leavesPosition = useRef(useNavigationType() === "POP" && !isFirstPage);

  // Again when the language changes, because the text above grows or shrinks.
  useEffect(() => {
    if (!leavesPosition.current && ayahRef.current > 1) {
      document
        .getElementById(ayahElementId(ayahRef.current))
        ?.scrollIntoView({ behavior: "instant" });
    }
    leavesPosition.current = false;
  }, [ayahRef, locale]);

  useEffect(() => {
    if (recitedAyah) scrollToRecited(ayahElementId(recitedAyah));
  }, [recitedAyah]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entered = entries.filter(({ isIntersecting }) => isIntersecting).at(-1);
        if (!entered) return;
        const ayah = Number((entered.target as HTMLElement).dataset.ayah);
        const index = quranBlockIndex(surah.blocks, ayah);
        ayahRef.current = ayah;
        showInAddress(ayah);
        // Opening a surah at its start does not lose the reader's place further on.
        if (index === 0) return;
        remember({ surah: surah.number, ayah, page: surah.blocks[index]!.page });
      },
      // A line just below where an ayah lands when a link leads to it.
      { rootMargin: "-12% 0px -87% 0px" }
    );
    for (const ayah of root.querySelectorAll("[data-ayah]")) observer.observe(ayah);
    return () => observer.disconnect();
  }, [ayahRef, locale, remember, surah]);

  return (
    <div ref={rootRef}>
      {surah.blocks.map((block, index) => (
        <Block key={block.from} surah={surah} index={index} recitedAyah={recitedAyah} />
      ))}
    </div>
  );
}
