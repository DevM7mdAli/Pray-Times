import type { ComponentType } from "react";
import { FullDayWidget } from "./FullDayWidget";
import { HijriDateWidget } from "./HijriDateWidget";
import { NextPrayerMediumWidget } from "./NextPrayerMediumWidget";
import { NextPrayerSmallWidget } from "./NextPrayerSmallWidget";
import type { AndroidWidgetProps } from "./parts";
import { PrayerStripWidget } from "./PrayerStripWidget";
import { TodayTimesWidget } from "./TodayTimesWidget";

/** Every Android widget by the name it is declared under in app.json. */
export const androidWidgets: Readonly<Record<string, ComponentType<AndroidWidgetProps>>> = {
  NextPrayerSmall: NextPrayerSmallWidget,
  NextPrayerMedium: NextPrayerMediumWidget,
  FullDay: FullDayWidget,
  TodayTimes: TodayTimesWidget,
  HijriDate: HijriDateWidget,
  PrayerStrip: PrayerStripWidget,
};
