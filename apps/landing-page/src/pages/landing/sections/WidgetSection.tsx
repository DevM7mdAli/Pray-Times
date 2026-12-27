import { useTranslation } from "react-i18next";
import { Shell } from "../../../components/Shell";
import { usePrayerDays } from "../../../hooks/usePrayerDays";
import { HEADING } from "../../../styles/tokens";
import { LiveWidget } from "../components/LiveWidget";

export function WidgetSection() {
  const { t } = useTranslation("landing");
  const { day, next } = usePrayerDays();

  return (
    <section className="bg-layl py-20 text-nur max-mobile:py-14">
      <Shell className="grid grid-cols-2 items-center gap-12 max-tablet:grid-cols-1">
        <div>
          <h2 className={`${HEADING} text-display-lg`}>{t("widgetTitle")}</h2>
          <p className="mb-0 mt-5 max-w-md text-17 text-muted">{t("widgetBody")}</p>
        </div>
        <div className="flex flex-wrap gap-4">
          <LiveWidget className="flex-none" day={day} next={next} size="small" />
          <LiveWidget className="min-w-72 flex-1" day={day} next={next} size="medium" />
        </div>
      </Shell>
    </section>
  );
}
