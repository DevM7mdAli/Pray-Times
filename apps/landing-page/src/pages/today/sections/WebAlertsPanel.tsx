import { useMemo } from "react";
import clsx from "clsx";
import { useTranslation } from "react-i18next";
import { prayerKeysForCity, prayerNameForCity, type City } from "@pray-times/core";
import { Card } from "../../../components/Card";
import { isIosBrowserTab } from "../../../lib/web-push";
import { useWebPushAlerts, type AlertStatus } from "../../../hooks/useWebPushAlerts";
import { useLocale } from "../../../i18n/useLocale";
import { usePreferences } from "../../../stores/preferences";

const ACTION = "min-h-[43px] cursor-pointer rounded-xl px-[17px] font-extrabold";
const PRIMARY = `${ACTION} border-0 bg-raml text-layl disabled:cursor-not-allowed disabled:opacity-[0.48]`;
const SECONDARY = `${ACTION} border border-line bg-transparent text-ink disabled:cursor-not-allowed disabled:opacity-[0.48]`;

/** What the button beside it does not already say. */
const MESSAGE_KEY = {
  unconfigured: "alertUnavailable",
  unsupported: "alertUnsupported",
  denied: "alertDenied",
  sent: "alertSent",
  error: "alertError",
} as const satisfies Partial<Record<AlertStatus, string>>;

function messageFor(status: AlertStatus) {
  if (status === "checking" || status === "enabled" || status === "disabled") return undefined;
  // An iPhone offers alerts only to a page opened from the Home Screen.
  if (status === "unsupported" && isIosBrowserTab()) return "iosHelp";
  return MESSAGE_KEY[status];
}

export function WebAlertsPanel({ city }: { city: City }) {
  const { t } = useTranslation("today");
  const locale = useLocale();
  const enabledPrayers = usePreferences((state) => state.enabledPrayers);
  const setPrayerEnabled = usePreferences((state) => state.setPrayerEnabled);

  const settings = useMemo(
    () => ({ place: city, locale, enabledPrayers }),
    [city, enabledPrayers, locale]
  );
  const alerts = useWebPushAlerts(settings);
  const isProblem = alerts.status === "error" || alerts.status === "denied";
  const message = messageFor(alerts.status);
  const on = alerts.status === "enabled" || alerts.status === "sent";

  return (
    <Card
      className="mt-6 grid gap-[22px] bg-white px-7.5 py-[27px] max-mobile:px-[19px] max-mobile:py-[22px]"
      data-state={alerts.status}
      aria-labelledby="web-alerts-title"
    >
      <div className="flex items-center justify-between gap-7 max-mobile:flex-col max-mobile:items-stretch">
        <div>
          <h2 className="m-0 font-display text-22 font-bold" id="web-alerts-title">
            {t("alertsTitle")}
          </h2>
          <p
            className={clsx(
              "m-0 text-13",
              isProblem ? "text-fajr-deep" : "text-ink",
              message && "pt-1.25"
            )}
            role="status"
          >
            {message ? t(message) : null}
          </p>
        </div>
        <div className="flex shrink-0 gap-[9px] max-mobile:flex-col">
          {on ? (
            <>
              <button
                className={PRIMARY}
                type="button"
                onClick={() => void alerts.sendTest()}
                disabled={alerts.busy}
              >
                {t("testAlert")}
              </button>
              <button
                className={SECONDARY}
                type="button"
                onClick={() => void alerts.disable()}
                disabled={alerts.busy}
              >
                {t("disableAlerts")}
              </button>
            </>
          ) : (
            <button
              className={PRIMARY}
              type="button"
              onClick={() => void alerts.enable()}
              disabled={
                alerts.busy ||
                alerts.status === "checking" ||
                alerts.status === "unconfigured" ||
                alerts.status === "unsupported" ||
                alerts.status === "denied"
              }
            >
              {t("enableAlerts")}
            </button>
          )}
        </div>
      </div>

      {on ? (
        <div
          className="grid grid-cols-[auto_1fr] items-center gap-x-[22px] gap-y-3.5 border-t border-line pt-[18px] max-mobile:grid-cols-1"
          aria-label={t("choosePrayers")}
        >
          <span className="text-13 font-bold text-ink">{t("choosePrayers")}</span>
          <div className="flex flex-wrap gap-2">
            {prayerKeysForCity(city).map((key) => (
              <label className="relative cursor-pointer" key={key}>
                <input
                  className="peer pointer-events-none absolute opacity-0"
                  type="checkbox"
                  checked={enabledPrayers[key]}
                  onChange={(event) => setPrayerEnabled(key, event.target.checked)}
                />
                <span className="block rounded-full border border-line px-[13px] py-2 text-13 text-ink transition-[border-color,background,color] duration-150 peer-checked:border-layl peer-checked:bg-layl peer-checked:text-nur peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-sama">
                  {prayerNameForCity(key, city, locale)}
                </span>
              </label>
            ))}
          </div>
        </div>
      ) : null}
    </Card>
  );
}
