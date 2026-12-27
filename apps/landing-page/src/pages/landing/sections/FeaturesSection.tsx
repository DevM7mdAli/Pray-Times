import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  DAILY_ADHKAR_CHAPTERS,
  arabicNumerals,
  cityName,
  compassPointFor,
  duasForDate,
  followsIthnaAshariMethod,
  localizedNumber,
  qiblaForCity,
  type DuaGroup,
} from "@pray-times/core";
import duaList from "@pray-times/duas/dua-list.json";
import { Shell } from "../../../components/Shell";
import { ArrowIcon, PlayIcon } from "../../../components/icons";
import { useLocalDate } from "../../../hooks/useLocalDate";
import { useLocale } from "../../../i18n/useLocale";
import { surahQuery } from "../../../queries/quran";
import { ADHKAR_ROUTE, QURAN_ROUTE, RAMADAN_ROUTE, TODAY_ROUTE } from "../../../routes";
import { useSelectedCity } from "../../../stores/preferences";
import { HEADING } from "../../../styles/tokens";
import { chapterLink } from "../../adhkar/adhkarParams";
import { duaLink } from "../../duas/duaParams";
import { surahLink } from "../../quran/quranParams";

const CARD = "flex flex-col rounded-20 border border-line bg-white p-7.5 max-mobile:p-6";
const CARD_TITLE = "m-0 font-display text-19 font-bold text-layl";
const CARD_BODY = "mb-0 mt-3 text-15 text-ink";
const CARD_LINK =
  "mt-auto inline-flex min-h-11 items-center gap-2 self-start pt-4 text-15 font-bold hover:underline hover:underline-offset-4";
const ARROW = "size-4 stroke-2 rtl:rotate-180";

const AL_FATIHAH = 1;

export function FeaturesSection() {
  const { t } = useTranslation(["landing", "quran", "ramadan", "today"]);

  return (
    <Shell id="features" className="scroll-mt-28 py-20 max-mobile:py-14">
      <h2 className={`${HEADING} text-display-lg text-layl`}>{t("featuresTitle")}</h2>

      <div className="mt-10 grid grid-cols-6 gap-4 max-tablet:grid-cols-1 max-mobile:mt-7">
        <QuranCard />
        <DailyReadingCard />

        <article className={`${CARD} col-span-2 max-tablet:col-span-1`}>
          <h3 className={CARD_TITLE}>{t("ramadan:title")}</h3>
          <p className={CARD_BODY}>{t("ramadanBody")}</p>
          <Link className={CARD_LINK} to={RAMADAN_ROUTE}>
            {t("ramadanAction")} <ArrowIcon className={ARROW} />
          </Link>
        </article>
        <QiblaCard />
        <article className={`${CARD} col-span-2 max-tablet:col-span-1`}>
          <h3 className={CARD_TITLE}>{t("dayTitle")}</h3>
          <p className={CARD_BODY}>{t("dayBody")}</p>
          <Link className={CARD_LINK} to={TODAY_ROUTE}>
            {t("dayAction")} <ArrowIcon className={ARROW} />
          </Link>
        </article>
      </div>
    </Shell>
  );
}

/** Al-Fatihah as the reader shows it. */
function QuranCard() {
  const { t } = useTranslation(["landing", "quran"]);
  const surah = useQuery(surahQuery(AL_FATIHAH));

  return (
    <article className="col-span-4 flex flex-col rounded-20 bg-layl p-7.5 text-nur max-tablet:col-span-1 max-mobile:p-6">
      <h3 className="m-0 font-display text-22 font-bold">{t("quranTitle")}</h3>
      <p className="mb-0 mt-3 max-w-2xl text-15 text-muted">{t("quranBody")}</p>
      <p
        className="my-5 min-h-52 text-pretty border-t border-nur/10 pt-5 font-quran text-ayah max-mobile:min-h-96"
        lang="ar"
        dir="rtl"
      >
        {surah.data?.ayahs.map((ayah, index) => (
          <span key={index}>
            {ayah.ar}{" "}
            <span className="whitespace-nowrap text-raml">﴿{arabicNumerals(index + 1)}﴾</span>{" "}
          </span>
        ))}
      </p>
      <Link
        className="mt-auto inline-flex min-h-11 items-center gap-2 self-start text-15 font-bold text-raml hover:underline hover:underline-offset-4"
        to={QURAN_ROUTE + surahLink({ surah: AL_FATIHAH })}
      >
        <PlayIcon className="size-4" /> {t("quranAction")}
      </Link>
    </article>
  );
}

/** The daily adhkar, or the day's duas for the places whose adhkar page holds those. */
function DailyReadingCard() {
  const { t } = useTranslation(["adhkar", "duas"]);
  const locale = useLocale();
  const city = useSelectedCity();
  const today = useLocalDate(city.timeZone);
  const readsDuas = followsIthnaAshariMethod(city);

  const duas = (duaList as DuaGroup[]).flatMap((group) => group.duas);
  const links = readsDuas
    ? duasForDate(today).map((id) => ({
        to: duaLink({ id }),
        label: duas.find((dua) => dua.id === id)?.title[locale],
      }))
    : DAILY_ADHKAR_CHAPTERS.map((id) => ({
        to: chapterLink({ id }),
        label: t(`adhkar:daily.${id}`),
      }));

  return (
    <article className={`${CARD} col-span-2 max-tablet:col-span-1`}>
      <h3 className="m-0 font-display text-22 font-bold text-layl">
        {t(readsDuas ? "duas:title" : "adhkar:title")}
      </h3>
      <p className={CARD_BODY}>{t(readsDuas ? "duas:subtitle" : "adhkar:subtitle")}</p>
      <ul className="mb-0 mt-5 list-none p-0">
        {links.map(({ to, label }) => (
          <li key={to} className="border-t border-line">
            <Link
              className="flex min-h-12 items-center justify-between gap-3 py-2 text-15 font-bold hover:underline hover:underline-offset-4"
              to={ADHKAR_ROUTE + to}
            >
              {label} <ArrowIcon className={`${ARROW} shrink-0 text-ink`} />
            </Link>
          </li>
        ))}
      </ul>
      <Link className={CARD_LINK} to={ADHKAR_ROUTE}>
        {t(readsDuas ? "duas:all" : "adhkar:allChapters")} <ArrowIcon className={ARROW} />
      </Link>
    </article>
  );
}

function QiblaCard() {
  const { t } = useTranslation(["landing", "qibla"]);
  const locale = useLocale();
  const city = useSelectedCity();
  const { atHaram, bearing } = qiblaForCity(city);

  return (
    <article className={`${CARD} col-span-2 max-tablet:col-span-1`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className={CARD_TITLE}>{t("qiblaTitle")}</h3>
          <p className={CARD_BODY}>
            {atHaram
              ? t("qibla:atHaram")
              : t("qiblaBody", {
                  city: cityName(city, locale),
                  degrees: localizedNumber(Math.round(bearing), locale),
                  point: t(`qibla:points.${compassPointFor(bearing)}`),
                })}
          </p>
        </div>
        {atHaram ? null : (
          <svg className="size-20 shrink-0" viewBox="0 0 80 80" aria-hidden="true">
            <circle className="fill-layl" cx="40" cy="40" r="40" />
            <path className="stroke-sama stroke-2" d="M40 5v7M40 68v7M5 40h7M68 40h7" />
            <path
              className="fill-fajr"
              d="M40 13 46 46 40 42 34 46Z"
              transform={`rotate(${bearing} 40 40)`}
            />
          </svg>
        )}
      </div>
      <Link className={CARD_LINK} to={TODAY_ROUTE}>
        {t("qiblaAction")} <ArrowIcon className={ARROW} />
      </Link>
    </article>
  );
}
