import { useTranslation } from "react-i18next";
import { HEADING } from "../../../styles/tokens";
import { LocationPicker } from "../components/LocationPicker";

export function TodayIntro() {
  const { t } = useTranslation("today");

  return (
    <section className="flex flex-wrap items-start justify-between gap-x-12 gap-y-4">
      <h1 className={`${HEADING} text-display-lg`}>{t("title")}</h1>
      <LocationPicker />
    </section>
  );
}
