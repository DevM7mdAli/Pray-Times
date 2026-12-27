import { useTranslation } from "react-i18next";
import { followsIthnaAshariMethod } from "@pray-times/core";
import { ADHKAR_ROUTE, QURAN_ROUTE, RAMADAN_ROUTE, TODAY_ROUTE } from "../routes";
import { useSelectedCity } from "../stores/preferences";

/** The pages of the site, as its headers and footer list them. */
export function usePages() {
  const { t } = useTranslation(["today", "ramadan", "adhkar", "duas", "quran"]);
  const readsDuas = followsIthnaAshariMethod(useSelectedCity());

  return [
    { to: TODAY_ROUTE, label: t("ramadan:todayLink") },
    { to: QURAN_ROUTE, label: t("quran:navTitle") },
    { to: ADHKAR_ROUTE, label: t(readsDuas ? "duas:navTitle" : "adhkar:navTitle") },
    { to: RAMADAN_ROUTE, label: t("ramadan:title") },
  ];
}
