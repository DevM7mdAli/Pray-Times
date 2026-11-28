import {
  buildPrayerSchedule,
  cityName,
  formatPrayerTime,
  prayerNameForCity,
  type City,
  type PrayerDay,
  type PrayerKey,
  type SupportedLocale,
} from "@pray-times/core";

/**
 * iOS caps pending local notifications at 64 per app and silently drops extras.
 * Capping at 60 gives 12 full days for 5-prayer methods (and 20 days for
 * 3-prayer combined methods) while leaving headroom under the OS limit.
 */
export const MAX_SCHEDULED_NOTIFICATIONS = 60;

/** Avoid scheduling a trigger that could land in the past during async handoff. */
const MIN_LEAD_TIME_MS = 1_000;

export type DesiredNotification = {
  id: string;
  scheduledTime: number;
  title: string;
  body: string;
  signature: string;
};

export type ExistingNotificationSnapshot = {
  identifier: string;
  prayerAlarmId?: string;
  prayerAlarmSignature?: string;
};

export type ReconciliationPlan = {
  desired: DesiredNotification[];
  toCancel: string[];
  toSchedule: DesiredNotification[];
  keptIds: string[];
};

export function buildDesiredNotifications(input: {
  days: readonly PrayerDay[];
  city: City;
  locale: SupportedLocale;
  enabledPrayers: Readonly<Record<PrayerKey, boolean>>;
  now?: Date;
  maxCount?: number;
}): DesiredNotification[] {
  const now = input.now ?? new Date();
  const maxCount = input.maxCount ?? MAX_SCHEDULED_NOTIFICATIONS;
  const cutoffMs = now.getTime() + MIN_LEAD_TIME_MS;
  const schedule = buildPrayerSchedule(input.days, input.enabledPrayers, now)
    .filter((entry) => entry.scheduledTime >= cutoffMs)
    .slice(0, maxCount);

  return schedule.map((entry) => {
    const prayer = prayerNameForCity(entry.key, input.city, input.locale);
    const place = cityName(input.city, input.locale);
    const time = formatPrayerTime(entry.time, input.locale);
    const title = input.locale === "ar" ? `حان وقت صلاة ${prayer}` : `It’s time for ${prayer}`;
    const body = `${place} · ${time}`;
    return {
      id: entry.id,
      scheduledTime: entry.scheduledTime,
      title,
      body,
      signature: `${entry.scheduledTime}|${title}|${body}`,
    };
  });
}

/**
 * Computes the minimal set of cancels and schedules to converge OS pending
 * notifications onto `desired` without ever leaving a zero-notification gap.
 */
export function planNotificationReconciliation(input: {
  desired: readonly DesiredNotification[];
  pending: readonly ExistingNotificationSnapshot[];
  storedIds: readonly string[];
}): ReconciliationPlan {
  const desiredById = new Map(input.desired.map((item) => [item.id, item]));
  const storedIdSet = new Set(input.storedIds);
  const kept = new Map<string, string>();
  const toCancel = new Set<string>();

  for (const existing of input.pending) {
    const isOwned =
      typeof existing.prayerAlarmId === "string" || storedIdSet.has(existing.identifier);
    if (!isOwned) continue;

    const match = desiredById.get(existing.identifier);
    if (match && existing.prayerAlarmSignature === match.signature) {
      kept.set(existing.identifier, match.signature);
    } else {
      toCancel.add(existing.identifier);
    }
  }

  for (const storedId of storedIdSet) {
    if (!kept.has(storedId) && !desiredById.has(storedId)) {
      toCancel.add(storedId);
    }
  }

  const toSchedule = input.desired.filter((item) => !kept.has(item.id));
  const keptIds = input.desired.filter((item) => kept.has(item.id)).map((item) => item.id);

  return {
    desired: [...input.desired],
    toCancel: [...toCancel],
    toSchedule,
    keptIds,
  };
}
