import { useTranslation } from "react-i18next";
import { Shell } from "../../../components/Shell";
import { HEADING } from "../../../styles/tokens";

export function MethodSection() {
  const { t } = useTranslation("landing");

  return (
    <Shell className="grid grid-cols-2 items-center gap-12 py-20 max-tablet:grid-cols-1 max-tablet:gap-7 max-mobile:py-14">
      <h2 className={`${HEADING} text-display-lg text-layl`}>{t("methodTitle")}</h2>
      <p className="m-0 text-17 text-ink">{t("methodBody")}</p>
    </Shell>
  );
}
