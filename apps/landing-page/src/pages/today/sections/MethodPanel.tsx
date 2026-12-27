import { useTranslation } from "react-i18next";
import {
  allPrayerMethods,
  isPrayerMethodId,
  prayerMethodForCity,
  prayerMethodName,
  type City,
} from "@pray-times/core";
import { Card } from "../../../components/Card";
import { useLocale } from "../../../i18n/useLocale";
import { useDefaultCity, usePreferences } from "../../../stores/preferences";

/** How the times on screen are calculated, and the control to change it. */
export function MethodPanel({ city, refreshFailed }: { city: City; refreshFailed: boolean }) {
  const { t } = useTranslation("today");
  const locale = useLocale();
  const defaultCity = useDefaultCity();
  const methodOverrides = usePreferences((state) => state.methodOverrides);
  const setMethodOverride = usePreferences((state) => state.setMethodOverride);
  const override = methodOverrides[city.id];

  return (
    <Card className="mt-6 grid grid-cols-1 gap-3 bg-white p-7.5">
      <h2 className="m-0 font-display text-2xl font-bold">
        <label htmlFor="method-select">{t("methodLabel")}</label>
      </h2>
      <select
        className="min-h-11 max-w-full justify-self-start rounded-11 border border-line-strong bg-white px-3 text-15 text-layl"
        id="method-select"
        value={override === undefined ? "" : String(override)}
        onChange={(event) => {
          const chosen = Number(event.target.value);
          // An empty choice returns the place to its country default.
          const valid = event.target.value !== "" && isPrayerMethodId(chosen);
          setMethodOverride(city.id, valid ? chosen : undefined);
        }}
      >
        <option value="">
          {t("methodDefault", {
            method: prayerMethodName(prayerMethodForCity(defaultCity), locale),
          })}
        </option>
        {allPrayerMethods().map((method) => (
          <option key={method.id} value={method.id}>
            {prayerMethodName(method, locale)}
          </option>
        ))}
      </select>
      <p className="m-0 text-13 text-ink">{t("accuracy")}</p>
      <p className="m-0 text-13 text-ink empty:hidden" role="status">
        {refreshFailed ? t("cached") : null}
      </p>
    </Card>
  );
}
