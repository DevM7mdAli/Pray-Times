import clsx from "clsx";
import { Link, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { followsIthnaAshariMethod } from "@pray-times/core";
import { useToggleLocale } from "../../../i18n/useLocale";
import { EXTENSION_URL, ICON_URL } from "../../../lib/urls";
import { ADHKAR_ROUTE, HOME_ROUTE, QURAN_ROUTE, RAMADAN_ROUTE, TODAY_ROUTE } from "../../../routes";
import { useSelectedCity } from "../../../stores/preferences";

export function TodayHeader() {
  const { t } = useTranslation(["today", "common", "ramadan", "adhkar", "duas", "quran"]);
  const { pathname } = useLocation();
  const readsDuas = followsIthnaAshariMethod(useSelectedCity());
  // The page's own link is left out. A phone has room for one, back to today's
  // times; the today page links to the others under its schedule.
  const pages = [
    { to: TODAY_ROUTE, label: t("ramadan:todayLink"), onPhone: true },
    { to: RAMADAN_ROUTE, label: t("ramadan:title"), onPhone: false },
    { to: QURAN_ROUTE, label: t("quran:navTitle"), onPhone: false },
    { to: ADHKAR_ROUTE, label: t(readsDuas ? "duas:navTitle" : "adhkar:navTitle"), onPhone: false },
  ].filter(({ to }) => !pathname.startsWith(to.slice(0, -1)));
  const toggleLocale = useToggleLocale();

  return (
    <header className="mx-auto flex min-h-[86px] w-shell-today items-center justify-between gap-6 border-b border-nur/10 max-mobile:min-h-[74px] max-mobile:w-[calc(100%-28px)]">
      <Link
        className="flex items-center gap-[11px] font-display font-bold text-nur no-underline"
        to={HOME_ROUTE}
      >
        <img
          className="rounded-13 shadow-[0_9px_25px_rgba(0,0,0,0.25)]"
          src={ICON_URL}
          width="46"
          height="46"
          alt=""
        />
        <span>Pray Times</span>
      </Link>
      <nav className="flex items-center gap-[18px]" aria-label={t("title")}>
        <Link
          className="cursor-pointer border-0 bg-transparent text-muted no-underline hover:text-nur max-mobile:hidden"
          to={HOME_ROUTE}
        >
          {t("back")}
        </Link>
        {pages.map(({ to, label, onPhone }) => (
          <Link
            key={to}
            className={clsx(
              "text-muted no-underline hover:text-nur",
              !onPhone && "max-mobile:hidden"
            )}
            to={to}
          >
            {label}
          </Link>
        ))}
        <a
          className="rounded-full border border-raml/[0.42] px-[15px] py-2.5 text-raml no-underline max-nav:hidden"
          href={EXTENSION_URL}
          target="_blank"
          rel="noreferrer"
        >
          {t("extension")}
        </a>
        <button
          className="cursor-pointer border-0 bg-transparent text-muted hover:text-nur"
          type="button"
          onClick={toggleLocale}
          aria-label={t("common:switchLanguage")}
        >
          {t("language")}
        </button>
      </nav>
    </header>
  );
}
