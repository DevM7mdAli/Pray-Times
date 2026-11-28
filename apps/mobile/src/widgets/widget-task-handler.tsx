import type { WidgetTaskHandlerProps } from "react-native-android-widget";
import { appStorage } from "@/lib/storage";
import { syncPrayerScheduleInBackground } from "@/features/sync/background-sync";
import { NextPrayerMediumWidget } from "./NextPrayerMediumWidget";
import { NextPrayerSmallWidget } from "./NextPrayerSmallWidget";
import { pickNextEntry, remainingCachedDays, type WidgetPayload } from "./payload";
import { WIDGET_PAYLOAD_STORAGE_KEY } from "./sync";

const nameToWidget = {
  NextPrayerSmall: NextPrayerSmallWidget,
  NextPrayerMedium: NextPrayerMediumWidget,
} as const;

/** Top up the multi-day cache when fewer than two weeks remain in the stored payload. */
const MIN_REMAINING_DAYS_BEFORE_REFRESH = 14;
/** Refresh once a day so rolling local notifications stay topped up even if WorkManager is deferred. */
const MAX_PAYLOAD_AGE_MS = 24 * 60 * 60_000;

async function readPayload(): Promise<WidgetPayload | undefined> {
  const raw = await appStorage.getItem(WIDGET_PAYLOAD_STORAGE_KEY);
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as WidgetPayload;
  } catch {
    return undefined;
  }
}

/**
 * Runs in a headless JS context (no Activity, no foreground app) whenever
 * Android adds, resizes, or periodically refreshes a widget. Serves directly
 * from the multi-day cached payload, and quietly tops up the monthly calendar
 * + local notifications whenever the stored runway gets low.
 */
export async function widgetTaskHandler(props: WidgetTaskHandlerProps) {
  const Widget = nameToWidget[props.widgetInfo.widgetName as keyof typeof nameToWidget];
  if (!Widget) return;

  switch (props.widgetAction) {
    case "WIDGET_ADDED":
    case "WIDGET_UPDATE":
    case "WIDGET_RESIZED": {
      const now = Date.now();
      let payload = await readPayload();
      const needsRefresh =
        !payload ||
        !pickNextEntry(payload, now) ||
        remainingCachedDays(payload, now) < MIN_REMAINING_DAYS_BEFORE_REFRESH ||
        now - payload.updatedAt >= MAX_PAYLOAD_AGE_MS;

      if (needsRefresh) {
        try {
          const refreshed = await syncPrayerScheduleInBackground({
            now: new Date(now),
            skipAndroidPush: true,
          });
          if (refreshed) {
            await appStorage.setItem(WIDGET_PAYLOAD_STORAGE_KEY, JSON.stringify(refreshed));
            payload = refreshed;
          }
        } catch {
          // Offline or transient network error: fall back to the cached multi-day payload.
        }
      }

      if (payload) props.renderWidget(<Widget payload={payload} />);
      break;
    }
    case "WIDGET_CLICK":
    case "WIDGET_DELETED":
    default:
      break;
  }
}
