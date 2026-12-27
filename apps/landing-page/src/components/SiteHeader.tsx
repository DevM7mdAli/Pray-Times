import clsx from "clsx";
import { Link, NavLink, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowIcon, BrandMark } from "./icons";
import { usePages } from "../hooks/usePages";
import { useToggleLocale } from "../i18n/useLocale";
import { HOME_ROUTE, TODAY_ROUTE } from "../routes";
import { BUTTON_DARK } from "../styles/tokens";

/** The header of every page. It follows the reader down the home page, but not down a page they read. */
export function SiteHeader() {
  const { t } = useTranslation(["landing", "common"]);
  const toggleLocale = useToggleLocale();
  const pages = usePages();
  const isHome = useLocation().pathname === HOME_ROUTE;

  return (
    <header
      className={clsx(
        "z-20 mx-auto mt-4 flex min-h-16 w-shell flex-wrap items-center justify-between gap-x-5 rounded-20 border border-line bg-white px-3 max-mobile:mt-3 max-mobile:w-[calc(100%-24px)]",
        isHome && "sticky top-4 shadow-lg max-mobile:top-3"
      )}
    >
      <Link
        className="inline-flex min-h-16 shrink-0 items-center gap-2.5 font-display text-base font-bold"
        to={{ pathname: HOME_ROUTE, hash: "#top" }}
        aria-label={t("homeLabel")}
      >
        <BrandMark className="size-[34px] rounded-10" />
        <span>{t("common:appName")}</span>
      </Link>
      <nav
        className="max-nav:order-last max-nav:-mx-3 max-nav:w-[calc(100%+24px)] max-nav:overflow-x-auto max-nav:border-t max-nav:border-line max-nav:px-1"
        aria-label={t("navigationLabel")}
      >
        <ul className="m-0 flex list-none items-center gap-1 p-0 text-13 text-ink max-nav:justify-between">
          {pages.map(({ to, label }) => (
            <li key={to}>
              <NavLink
                className="flex min-h-11 items-center whitespace-nowrap rounded-13 px-3 hover:bg-surface-panel hover:text-layl aria-[current=page]:bg-surface-panel aria-[current=page]:font-bold aria-[current=page]:text-layl max-nav:aria-[current=page]:bg-transparent max-mobile:px-2"
                to={to}
              >
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="flex shrink-0 items-center gap-3">
        <button
          className="inline-grid size-11 cursor-pointer place-items-center rounded-13 border border-line-strong bg-transparent font-display text-13 font-bold text-layl transition-colors duration-200 hover:border-layl hover:bg-layl hover:text-nur"
          type="button"
          onClick={toggleLocale}
          aria-label={t("common:switchLanguage")}
        >
          {t("languageShort")}
        </button>
        {isHome ? (
          <Link className={`${BUTTON_DARK} whitespace-nowrap max-mobile:hidden`} to={TODAY_ROUTE}>
            {t("openToday")}
            <ArrowIcon className="size-[17px] stroke-2 rtl:rotate-180" />
          </Link>
        ) : null}
      </div>
    </header>
  );
}
