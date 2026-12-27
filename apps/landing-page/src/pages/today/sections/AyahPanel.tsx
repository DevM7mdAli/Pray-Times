import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { AyahQuote } from "../../../components/AyahQuote";
import { Card } from "../../../components/Card";
import { ayahQuery } from "../../../queries/ayah";
import { QURAN_ROUTE } from "../../../routes";
import { surahLink } from "../../quran/quranParams";

export function AyahPanel() {
  const { t } = useTranslation("today");
  const ayah = useQuery(ayahQuery());

  return (
    <Card
      className="mt-6 bg-white p-7.5"
      aria-labelledby="today-ayah-title"
      aria-busy={ayah.isFetching}
    >
      <div className="flex items-center justify-between gap-6">
        <h2 className="m-0 font-display text-2xl font-bold" id="today-ayah-title">
          {t("ayahTitle")}
        </h2>
        <button
          className="min-h-[42px] flex-none cursor-pointer rounded-xl border border-line-strong bg-transparent px-[17px] font-bold text-layl transition-colors duration-150 disabled:cursor-progress disabled:opacity-55 [&:hover:not(:disabled)]:bg-surface-panel"
          type="button"
          onClick={() => void ayah.refetch()}
          disabled={ayah.isFetching}
        >
          {t("ayahRefresh")}
        </button>
      </div>
      <div className="mt-6 min-h-[118px]" aria-live="polite">
        {ayah.data ? (
          <blockquote className="m-0 border-0 p-0">
            <AyahQuote ayah={ayah.data} className="text-layl" />
            <Link
              className="mt-3 inline-flex min-h-11 items-center text-15 text-layl underline decoration-fajr decoration-2 underline-offset-4"
              to={
                QURAN_ROUTE +
                surahLink({ surah: ayah.data.surah.number, ayah: ayah.data.numberInSurah })
              }
            >
              {t("ayahInSurah")}
            </Link>
          </blockquote>
        ) : (
          <p className={`mb-0 mt-[34px] ${ayah.isError ? "text-fajr-deep" : "text-ink"}`}>
            {ayah.isError ? t("ayahError") : t("ayahLoading")}
          </p>
        )}
      </div>
    </Card>
  );
}
