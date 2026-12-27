import { useTranslation } from "react-i18next";
import { SiteFooter } from "../../components/SiteFooter";
import { usePrayerDays } from "../../hooks/usePrayerDays";
import { useDocumentLocale } from "../../i18n/useLocale";
import { QiblaCompass } from "./components/QiblaCompass";
import { SiteHeader } from "../../components/SiteHeader";
import { AyahPanel } from "./sections/AyahPanel";
import { DayStatePanel } from "./sections/DayStatePanel";
import { IqamahSettingsPanel } from "./sections/IqamahSettingsPanel";
import { MethodPanel } from "./sections/MethodPanel";
import { NextPrayerCard } from "./sections/NextPrayerCard";
import { Occasions } from "./sections/Occasions";
import { RamadanPanel } from "./sections/RamadanPanel";
import { ScheduleCard } from "./sections/ScheduleCard";
import { TodayIntro } from "./sections/TodayIntro";
import { VoluntaryWorship } from "./sections/VoluntaryWorship";
import { WebAlertsPanel } from "./sections/WebAlertsPanel";

export function TodayPage() {
  const { t } = useTranslation("today");
  const { city, now, day, next, nextDay, fasting, night, status, refreshFailed, retry } =
    usePrayerDays();

  useDocumentLocale({ title: t("documentTitle") });

  return (
    <div className="min-h-screen bg-nur text-layl antialiased">
      <SiteHeader />

      <main className="mx-auto w-shell-today pb-14 pt-10 max-mobile:w-[calc(100%-28px)] max-mobile:pb-[38px] max-mobile:pt-6">
        <TodayIntro />

        {day && fasting ? <RamadanPanel day={day} fasting={fasting} /> : null}

        {day ? (
          <>
            <div className="mt-8 grid grid-cols-2 gap-6 max-tablet:grid-cols-1">
              <NextPrayerCard day={day} next={next} nextDay={nextDay} />
              <ScheduleCard day={day} next={next} isNextToday={nextDay === day} />
            </div>
            <WebAlertsPanel city={city} />
            <VoluntaryWorship city={city} day={day} night={night} now={now} />
            <Occasions city={city} day={day} now={now} />
            <IqamahSettingsPanel day={day} />
          </>
        ) : (
          <>
            <DayStatePanel status={status} onRetry={retry} />
            <WebAlertsPanel city={city} />
          </>
        )}

        <QiblaCompass city={city} />
        <AyahPanel />

        {day ? <MethodPanel city={city} refreshFailed={refreshFailed} /> : null}
      </main>

      <SiteFooter />
    </div>
  );
}
