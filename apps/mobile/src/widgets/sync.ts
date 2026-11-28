import { useEffect } from "react";
import { Platform } from "react-native";
import { ExtensionStorage } from "@bacons/apple-targets";
import type { City, IqamahSettingsByCity, PrayerDay, SupportedLocale } from "@pray-times/core";
import { appStorage } from "@/lib/storage";
import { buildWidgetPayload, type WidgetPayload } from "./payload";
import { pushAndroidWidgetUpdate } from "./push-update";

/** Must match `ios.entitlements["com.apple.security.application-groups"]` in app.json. */
const IOS_APP_GROUP = "group.com.devm7mdali.praytimes";
const IOS_PAYLOAD_KEY = "payload";

export const WIDGET_PAYLOAD_STORAGE_KEY = "pray-times:widget-payload:v1";

let lastWrittenFingerprint: string | undefined;

function payloadFingerprint(payload: WidgetPayload): string {
  const { updatedAt: _ignored, ...stable } = payload;
  void _ignored;
  return JSON.stringify(stable);
}

/** Persists a multi-day widget payload and nudges native widgets to refresh. */
export async function writeWidgetPayload(
  payload: WidgetPayload,
  options: { force?: boolean } = {}
): Promise<void> {
  const fingerprint = payloadFingerprint(payload);
  if (!options.force && fingerprint === lastWrittenFingerprint) return;

  const serialized = JSON.stringify(payload);
  if (Platform.OS === "ios") {
    const storage = new ExtensionStorage(IOS_APP_GROUP);
    storage.set(IOS_PAYLOAD_KEY, serialized);
    ExtensionStorage.reloadWidget();
    lastWrittenFingerprint = fingerprint;
  } else if (Platform.OS === "android") {
    await appStorage.setItem(WIDGET_PAYLOAD_STORAGE_KEY, serialized);
    lastWrittenFingerprint = fingerprint;
    await pushAndroidWidgetUpdate(payload);
  }
}

export function useSyncWidgets(options: {
  days: readonly PrayerDay[];
  city: City;
  locale: SupportedLocale;
  isRtl: boolean;
  iqamahByCity: IqamahSettingsByCity;
}) {
  const { days, city, locale, isRtl, iqamahByCity } = options;

  useEffect(() => {
    if (days.length === 0) return;
    const payload = buildWidgetPayload({ days, city, locale, isRtl, iqamahByCity });
    void writeWidgetPayload(payload).catch(() => {
      // Widget syncing is best-effort; never disrupt foreground prayer rendering.
    });
  }, [days, city, locale, isRtl, iqamahByCity]);
}
