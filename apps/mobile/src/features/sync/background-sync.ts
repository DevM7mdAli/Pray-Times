import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { localeDirection } from "@pray-times/core";
import { reconcilePrayerNotifications } from "@/features/notifications/service";
import { withPlaceName } from "@/features/places/place-names";
import { ensureUpcomingPrayerDays } from "@/features/prayer-times/repository";
import { readPersistedPreferences, selectedCityForPreferences } from "@/store/preferences-store";
import { buildWidgetPayload, type WidgetPayload } from "@/widgets/payload";
import { writeWidgetPayload } from "@/widgets/sync";

export const BACKGROUND_SYNC_TASK = "pray-times-background-sync";

/** Minimum delay in minutes between OS-scheduled background refreshes (12 hours). */
const BACKGROUND_SYNC_INTERVAL_MINUTES = 12 * 60;

/**
 * Headless sync entry point shared by the periodic OS background task and
 * Android's headless widget updater. Ensures the current and next calendar
 * months are cached, refreshes the multi-day widget payload, and tops up the
 * rolling 12-day local notification schedule.
 */
export async function syncPrayerScheduleInBackground(
  options: { now?: Date; forceRefresh?: boolean; skipAndroidPush?: boolean } = {}
): Promise<WidgetPayload | undefined> {
  const now = options.now ?? new Date();
  const preferences = await readPersistedPreferences();
  const city = await withPlaceName(selectedCityForPreferences(preferences));
  const { days } = await ensureUpcomingPrayerDays(city, {
    now,
    forceRefresh: options.forceRefresh,
  });

  if (days.length === 0) return undefined;

  const payload = buildWidgetPayload({
    days,
    city,
    locale: preferences.locale,
    isRtl: localeDirection(preferences.locale) === "rtl",
    iqamahByCity: preferences.iqamahByCity,
    updatedAt: now.getTime(),
  });

  if (!options.skipAndroidPush) {
    await writeWidgetPayload(payload).catch(() => undefined);
  }

  if (preferences.notificationsEnabled) {
    await reconcilePrayerNotifications({
      days,
      city,
      locale: preferences.locale,
      enabledPrayers: preferences.enabledPrayers,
    }).catch(() => undefined);
  }

  return payload;
}

if (!TaskManager.isTaskDefined(BACKGROUND_SYNC_TASK)) {
  TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
    try {
      const payload = await syncPrayerScheduleInBackground();
      return payload
        ? BackgroundTask.BackgroundTaskResult.Success
        : BackgroundTask.BackgroundTaskResult.Failed;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function registerPrayerBackgroundSync(): Promise<void> {
  try {
    const taskManagerAvailable = await TaskManager.isAvailableAsync();
    if (!taskManagerAvailable) return;

    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;

    const alreadyRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK);
    if (alreadyRegistered) return;

    await BackgroundTask.registerTaskAsync(BACKGROUND_SYNC_TASK, {
      minimumInterval: BACKGROUND_SYNC_INTERVAL_MINUTES,
    });
  } catch {
    // Background tasks are unavailable in Expo Go or restricted OS modes;
    // multi-month local caching still keeps the app and widgets working offline.
  }
}
