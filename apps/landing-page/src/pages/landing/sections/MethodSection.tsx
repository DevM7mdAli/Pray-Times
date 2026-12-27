import { useTranslation } from "react-i18next";
import { Shell } from "../../../components/Shell";
import { HEADING } from "../../../styles/tokens";

const ROWS = ["calculation", "checks", "accuracy"] as const;

/** Where a time comes from, and what is checked before it is shown. */
export function MethodSection() {
  const { t } = useTranslation("landing");

  return (
    <Shell className="grid grid-cols-2 gap-12 py-20 max-tablet:grid-cols-1 max-tablet:gap-7 max-mobile:py-14">
      <h2 className={`${HEADING} text-display-lg text-layl`}>{t("methodTitle")}</h2>
      <dl className="m-0 border-t border-line">
        {ROWS.map((row) => (
          <div className="border-b border-line py-5" key={row}>
            <dt className="font-display text-17 font-bold text-layl">{t(`method.${row}.title`)}</dt>
            <dd className="m-0 mt-1.5 text-15 text-ink">{t(`method.${row}.body`)}</dd>
          </div>
        ))}
      </dl>
    </Shell>
  );
}
