import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { usePages } from "../hooks/usePages";
import { REPOSITORY_URL } from "../lib/urls";
import { HOME_ROUTE } from "../routes";
import { BrandMark } from "./icons";

/** The landing-page footer is the canonical footer across the public website. */
export function SiteFooter() {
  const { t } = useTranslation("common");
  const pages = usePages();

  return (
    <footer className="border-t border-nur/10 bg-layl px-4 py-7 text-13 text-muted">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-8 gap-y-2">
        <Link
          className="inline-flex min-h-11 items-center gap-2.5 font-display font-bold text-nur"
          to={{ pathname: HOME_ROUTE, hash: "#top" }}
        >
          <BrandMark className="size-7 rounded-lg" />
          <span>{t("appName")}</span>
        </Link>
        <nav className="flex flex-wrap gap-x-6">
          {pages.map(({ to, label }) => (
            <Link className="inline-flex min-h-11 items-center hover:text-nur" key={to} to={to}>
              {label}
            </Link>
          ))}
          <a
            className="inline-flex min-h-11 items-center hover:text-nur"
            href={REPOSITORY_URL}
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
        </nav>
      </div>
      <p className="mx-auto mb-0 mt-4 max-w-[1120px] border-t border-nur/10 pt-5 text-nur/75">
        {t("dedication")}
      </p>
    </footer>
  );
}
