import type { ReactNode } from "react";
import clsx from "clsx";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import { Shell } from "../../../components/Shell";
import { ArrowIcon } from "../../../components/icons";
import { EXTENSION_URL } from "../../../lib/urls";
import { TODAY_ROUTE } from "../../../routes";
import { HEADING, ICON_BASE } from "../../../styles/tokens";

type Surface = "app" | "extension" | "web";

function SurfaceIcon({ surface }: { surface: Surface }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`${ICON_BASE} size-8 stroke-[1.55]`}>
      {surface === "app" ? (
        <>
          <rect x="8" y="3" width="16" height="26" rx="4" />
          <path d="M13 7h6M14 25h4" />
          <circle cx="16" cy="15" r="3.5" />
          <path d="M16 9v2m0 8v2m-6-6h2m8 0h2" />
        </>
      ) : null}
      {surface === "extension" ? (
        <>
          <rect x="3" y="5" width="26" height="22" rx="4" />
          <path d="M3 11h26M8 8h.01M12 8h.01M16 8h.01" />
          <path d="M14 16h7v7h-7zM17.5 16v-2.5M14 19.5h-2.5" />
        </>
      ) : null}
      {surface === "web" ? (
        <>
          <circle cx="16" cy="16" r="13" />
          <path d="M3 16h26M16 3c4 4 6 8 6 13s-2 9-6 13c-4-4-6-8-6-13s2-9 6-13Z" />
        </>
      ) : null}
    </svg>
  );
}

function SurfaceCard({
  surface,
  title,
  body,
  action,
  featured = false,
}: {
  surface: Surface;
  title: string;
  body: string;
  action: ReactNode;
  featured?: boolean;
}) {
  return (
    <article
      className={clsx(
        "flex flex-col rounded-26 border p-7.5 max-mobile:p-6",
        featured ? "border-layl bg-layl text-nur" : "border-line bg-white text-layl"
      )}
    >
      <div
        className={clsx(
          "grid size-14 place-items-center rounded-15",
          featured ? "bg-layl-lift text-sama" : "bg-surface-chip text-fajr"
        )}
      >
        <SurfaceIcon surface={surface} />
      </div>
      <h3 className="mb-0 mt-6 font-display text-22 font-bold">{title}</h3>
      <p className={clsx("mb-0 mt-3 text-15", featured ? "text-muted" : "text-ink")}>{body}</p>
      <div className="mt-auto pt-5 text-15 font-bold">{action}</div>
    </article>
  );
}

const ACTION = "inline-flex min-h-11 items-center gap-2 hover:underline hover:underline-offset-4";

export function EverywhereSection() {
  const { t } = useTranslation("landing");

  return (
    <Shell className="pb-20 max-mobile:pb-14">
      <h2 className={`${HEADING} text-display-lg text-layl`}>{t("everywhereTitle")}</h2>

      <div className="mt-10 grid grid-cols-3 gap-4 max-tablet:grid-cols-1 max-mobile:mt-7">
        <SurfaceCard
          surface="web"
          title={t("webSurfaceTitle")}
          body={t("webSurfaceBody")}
          action={
            <Link className={ACTION} to={TODAY_ROUTE}>
              {t("webSurfaceAction")}
              <ArrowIcon className="size-4 stroke-2 rtl:rotate-180" />
            </Link>
          }
        />
        <SurfaceCard
          featured
          surface="extension"
          title={t("extensionSurfaceTitle")}
          body={t("extensionSurfaceBody")}
          action={
            <a
              className={`${ACTION} text-raml`}
              href={EXTENSION_URL}
              target="_blank"
              rel="noreferrer"
            >
              {t("extensionSurfaceAction")}
              <ArrowIcon className="size-4 stroke-2 rtl:rotate-180" />
            </a>
          }
        />
        <SurfaceCard
          surface="app"
          title={t("appSurfaceTitle")}
          body={t("appSurfaceBody")}
          action={
            <span className="inline-flex min-h-11 items-center">{t("appSurfaceStatus")}</span>
          }
        />
      </div>
    </Shell>
  );
}
