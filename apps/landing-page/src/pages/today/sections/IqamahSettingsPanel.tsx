import { useTranslation } from "react-i18next";
import {
  prayerKeysForCity,
  prayerNameForCity,
  type IqamahTimeSetting,
  type PrayerDay,
  type PrayerKey,
} from "@pray-times/core";
import { Card } from "../../../components/Card";
import { useLocale } from "../../../i18n/useLocale";
import { usePreferences } from "../../../stores/preferences";

function defaultSetting(mode: IqamahTimeSetting["mode"], day: PrayerDay, key: PrayerKey) {
  return mode === "offset"
    ? ({ mode, minutes: 20 } as const)
    : ({ mode, time: day.timings[key].slice(0, 5) } as const);
}

export function IqamahSettingsPanel({ day }: { day: PrayerDay }) {
  const { t } = useTranslation("today");
  const locale = useLocale();
  const iqamahByCity = usePreferences((state) => state.iqamahByCity);
  const setIqamahSetting = usePreferences((state) => state.setIqamahSetting);
  const settings = iqamahByCity[day.city.id] ?? {};

  return (
    <Card className="mt-6 bg-white p-7.5" aria-labelledby="iqamah-settings-title">
      <details>
        <summary className="cursor-pointer">
          <h2 className="m-0 inline font-display text-2xl font-bold" id="iqamah-settings-title">
            {t("iqamahTitle")}
          </h2>
          <p className="mb-0 mt-2 text-15 text-ink">{t("iqamahDescription")}</p>
        </summary>

        <div className="mt-5 grid gap-2.5">
          {prayerKeysForCity(day.city).map((key) => {
            const setting = settings[key];
            return (
              <div
                className="grid grid-cols-3 items-center gap-3 rounded-13 border border-line bg-surface-panel p-3 max-mobile:grid-cols-1"
                key={key}
              >
                <strong className="text-13 text-layl">
                  {prayerNameForCity(key, day.city, locale)}
                </strong>
                <select
                  className="min-h-10 min-w-0 rounded-11 border border-line-strong bg-white px-3 text-13 text-layl"
                  aria-label={`${prayerNameForCity(key, day.city, locale)} · ${t("iqamahTitle")}`}
                  value={setting?.mode ?? "none"}
                  onChange={(event) => {
                    const mode = event.target.value;
                    setIqamahSetting(
                      day.city.id,
                      key,
                      mode === "none"
                        ? undefined
                        : defaultSetting(mode as IqamahTimeSetting["mode"], day, key)
                    );
                  }}
                >
                  <option value="none">{t("iqamahNotSet")}</option>
                  <option value="offset">{t("iqamahOffset")}</option>
                  <option value="exact">{t("iqamahExact")}</option>
                </select>

                {setting?.mode === "offset" ? (
                  <label className="flex min-w-0 items-center gap-2 text-13 text-ink">
                    <input
                      className="min-h-10 min-w-0 flex-1 rounded-11 border border-line-strong bg-white px-3 text-center text-13 text-layl"
                      type="number"
                      min="0"
                      max="180"
                      step="1"
                      value={setting.minutes}
                      onChange={(event) => {
                        const candidate = Number(event.target.value);
                        if (!Number.isFinite(candidate)) return;
                        const minutes = Math.min(180, Math.max(0, Math.round(candidate)));
                        setIqamahSetting(day.city.id, key, { mode: "offset", minutes });
                      }}
                    />
                    <span>{t("iqamahMinutes")}</span>
                  </label>
                ) : setting?.mode === "exact" ? (
                  <input
                    className="min-h-10 min-w-0 rounded-11 border border-line-strong bg-white px-3 text-center text-13 text-layl"
                    aria-label={`${prayerNameForCity(key, day.city, locale)} · ${t("iqamahExact")}`}
                    type="time"
                    value={setting.time}
                    onChange={(event) => {
                      if (event.target.value) {
                        setIqamahSetting(day.city.id, key, {
                          mode: "exact",
                          time: event.target.value,
                        });
                      }
                    }}
                  />
                ) : (
                  <span className="text-center text-ink">—</span>
                )}
              </div>
            );
          })}
        </div>
      </details>
    </Card>
  );
}
