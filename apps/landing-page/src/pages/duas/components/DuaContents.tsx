import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";
import { duasForDate, findDuas, type DuaGroup } from "@pray-times/core";
import { PlayIcon } from "../../../components/icons";
import { useLocalDate } from "../../../hooks/useLocalDate";
import { useLocale } from "../../../i18n/useLocale";
import { useSelectedCity } from "../../../stores/preferences";
import { duaLink } from "../duaParams";

export function DuaContents({ groups }: { groups: readonly DuaGroup[] }) {
  const { t } = useTranslation("duas");
  const locale = useLocale();
  const today = useLocalDate(useSelectedCity().timeZone);
  const [query, setQuery] = useState("");
  const found = findDuas(groups, query);
  const duas = groups.flatMap((group) => group.duas);

  return (
    <>
      <h1 className="m-0 font-display text-29 font-bold leading-snug">{t("title")}</h1>
      <p className="mb-0 mt-1 text-17 text-ink">{t("subtitle")}</p>

      <h2 className="mb-3 mt-10 font-display text-19 font-bold">{t("todayTitle")}</h2>
      <ul className="m-0 grid list-none grid-cols-4 gap-3 p-0 max-tablet:grid-cols-2">
        {duasForDate(today).map((id) => (
          <li key={id}>
            <Link
              className="flex h-full min-h-16 items-center rounded-13 border border-line bg-white px-4 py-3 font-bold hover:border-layl"
              to={duaLink({ id })}
            >
              {duas.find((dua) => dua.id === id)?.title[locale]}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-10 grid w-80 gap-1.5 max-mobile:w-full">
        <label className="text-13" htmlFor="dua-search">
          {t("searchLabel")}
        </label>
        <input
          className="min-h-11 w-full rounded-10 border border-line-strong bg-white px-3 text-base text-layl"
          id="dua-search"
          type="search"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      {found.map((group) => (
        <section key={group.id} aria-labelledby={`duas-${group.id}`}>
          <h2 className="mb-2 mt-9 font-display text-19 font-bold" id={`duas-${group.id}`}>
            {t(`groups.${group.id}`)}
          </h2>
          <ul className="m-0 list-none columns-2 gap-10 p-0 max-tablet:columns-1">
            {group.duas.map((dua) => (
              <li key={dua.id} className="break-inside-avoid border-b border-line">
                <Link
                  className="flex items-center justify-between gap-3 py-3 hover:underline hover:underline-offset-4"
                  to={duaLink(dua)}
                >
                  {dua.title[locale]}
                  {dua.isRecited ? (
                    <span className="text-raml-deep" title={t("recited")}>
                      <PlayIcon className="size-4" />
                      <span className="sr-only">{t("recited")}</span>
                    </span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="mb-0 mt-6" role="status">
        {found.length === 0 ? t("noResults", { query: query.trim() }) : null}
      </p>
    </>
  );
}
