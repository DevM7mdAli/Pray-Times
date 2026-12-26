import { Trans, useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import type { DuaGroup } from "@pray-times/core";
import duaList from "@pray-times/duas/dua-list.json";
import { SiteFooter } from "../../components/SiteFooter";
import { SourceLink } from "../../components/SourceLink";
import { useDocumentLocale, useLocale } from "../../i18n/useLocale";
import { TodayHeader } from "../today/components/TodayHeader";
import { DuaContents } from "./components/DuaContents";
import { DuaReader } from "./components/DuaReader";
import { duaFrom } from "./duaParams";

const groups = duaList as DuaGroup[];

export function DuasPage() {
  const { t } = useTranslation("duas");
  const locale = useLocale();
  const [searchParams] = useSearchParams();
  const view = duaFrom(groups, searchParams);

  useDocumentLocale({
    title: view ? `${view.info.title[locale]} | ${t("title")}` : t("title"),
  });

  return (
    <div className="min-h-screen bg-layl text-nur antialiased">
      <TodayHeader />
      <main className="mx-auto w-shell-today pb-14 pt-10 max-mobile:w-[calc(100%-28px)] max-mobile:pt-7">
        {view ? <DuaReader key={view.info.id} {...view} /> : <DuaContents groups={groups} />}
        <p className="mx-auto mb-0 mt-10 max-w-3xl text-13 text-muted">
          <Trans
            t={t}
            i18nKey="source"
            components={{ site: <SourceLink href="https://duas.pro" /> }}
          />
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
