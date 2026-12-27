import { useTranslation } from "react-i18next";
import { Shell } from "../../../components/Shell";
import { HEADING } from "../../../styles/tokens";

export function PrivacySection() {
  const { t } = useTranslation("landing");

  return (
    <Shell className="mb-20 grid grid-cols-2 items-center gap-12 rounded-27 bg-layl-soft p-14 text-nur max-tablet:grid-cols-1 max-tablet:gap-5 max-mobile:mb-14 max-mobile:p-6">
      <h2 className={`${HEADING} text-display-lg`}>{t("privacyTitle")}</h2>
      <p className="m-0 text-15 text-nur/85">{t("privacyBody")}</p>
    </Shell>
  );
}
