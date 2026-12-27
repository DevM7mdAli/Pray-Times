import { Link } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { localDateFor } from "@pray-times/core";
import { Shell } from "../../../components/Shell";
import { ArrowIcon, CheckIcon } from "../../../components/icons";
import { prayerDayQuery } from "../../../queries/prayerDay";
import { TODAY_ROUTE } from "../../../routes";
import { useSelectedCity } from "../../../stores/preferences";
import { BUTTON_PRIMARY, HEADING, LINK } from "../../../styles/tokens";
import { MobileProductVisual } from "../components/MobileProductVisual";

export function HeroSection() {
  const { t } = useTranslation("landing");
  const city = useSelectedCity();
  const prayerDay = useQuery(prayerDayQuery(city, localDateFor(city.timeZone)));

  return (
    <Shell className="grid grid-cols-[1fr_1fr] items-center gap-12 py-14 max-tablet:grid-cols-1 max-tablet:py-10">
      <div>
        <h1 className={`${HEADING} text-display-xl text-layl`}>{t("heroTitle")}</h1>
        <p className="mb-0 mt-6 max-w-lg text-17 leading-[1.9] text-ink">{t("heroLead")}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link className={BUTTON_PRIMARY} to={TODAY_ROUTE}>
            {t("openToday")} <ArrowIcon className="size-[17px] stroke-2 rtl:rotate-180" />
          </Link>
          <a className={LINK} href="#features">
            {t("featuresTitle")}
          </a>
        </div>
        <p className="mb-0 mt-5 inline-flex items-center gap-2 text-13 text-ink">
          <CheckIcon className="size-4 stroke-ink stroke-[2.2]" /> {t("heroNote")}
        </p>
      </div>

      <MobileProductVisual
        day={prayerDay.data}
        failed={prayerDay.isError}
        loading={prayerDay.isPending}
      />
    </Shell>
  );
}
