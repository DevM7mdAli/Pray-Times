import "../global.css";
import "@/lib/i18n";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator } from "react-native";
import { Amiri_400Regular } from "@expo-google-fonts/amiri/400Regular";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useTranslation } from "react-i18next";
import { useShallow } from "zustand/react/shallow";
import { isUnnamedPlace } from "@pray-times/core";
import { AppQueryProvider } from "@/lib/query-provider";
import { useCurrentTime } from "@/lib/clock";
import { useAppDirection } from "@/lib/direction";
import { reconcilePrayerNotifications } from "@/features/notifications/service";
import { usePrayerDays } from "@/features/prayer-times/queries";
import { withPlaceName } from "@/features/places/place-names";
import { registerPrayerBackgroundSync } from "@/features/sync/background-sync";
import { selectedCityForPreferences, usePreferencesStore } from "@/store/preferences-store";
import { useSyncWidgets } from "@/widgets/sync";
import { View } from "@/components/primitives";

/**
 * Keeps the multi-month calendar, rolling 12-day local notifications, home
 * screen widgets, and OS background refresh in sync regardless of which screen
 * the user is viewing.
 */
function PrayerSyncBridge() {
  const { isRtl } = useAppDirection();
  const now = useCurrentTime();
  const preferences = usePreferencesStore(
    useShallow((state) => ({
      locale: state.locale,
      cityId: state.cityId,
      savedCities: state.savedCities,
      methodOverrides: state.methodOverrides,
      iqamahByCity: state.iqamahByCity,
      enabledPrayers: state.enabledPrayers,
      notificationsEnabled: state.notificationsEnabled,
    }))
  );
  const city = useMemo(() => selectedCityForPreferences(preferences), [preferences]);
  const { upcomingDays } = usePrayerDays(city, now);

  useEffect(() => {
    void registerPrayerBackgroundSync();
  }, []);

  // Names a place that was detected before places had names.
  const unnamedPlace = preferences.savedCities.find(isUnnamedPlace);
  useEffect(() => {
    if (!unnamedPlace) return;
    void withPlaceName(unnamedPlace).then((named) => {
      const { savedCities, saveCity } = usePreferencesStore.getState();
      // The reader may have detected a new position in the meantime.
      if (named !== unnamedPlace && savedCities.includes(unnamedPlace)) saveCity(named);
    });
  }, [unnamedPlace]);

  useEffect(() => {
    if (!preferences.notificationsEnabled || upcomingDays.length === 0) return;
    void reconcilePrayerNotifications({
      days: upcomingDays,
      city,
      locale: preferences.locale,
      enabledPrayers: preferences.enabledPrayers,
    }).catch(() => {
      // Notification scheduling remains optional; verified prayer times must still render.
    });
  }, [
    city,
    preferences.enabledPrayers,
    preferences.locale,
    preferences.notificationsEnabled,
    upcomingDays,
  ]);

  useSyncWidgets({
    days: upcomingDays,
    city,
    locale: preferences.locale,
    isRtl,
    iqamahByCity: preferences.iqamahByCity,
  });

  return null;
}

function HydrationGate() {
  // For vowelled Arabic. The iPhone's own font sets a final kasra beside its letter.
  const [fontIsLoaded, fontError] = useFonts({ Amiri: Amiri_400Regular });
  const { i18n } = useTranslation();
  const { isRtl, viewStyle } = useAppDirection();
  const hasHydrated = usePreferencesStore((state) => state.hasHydrated);
  const locale = usePreferencesStore((state) => state.locale);
  const [initialLanguageIsReady, setInitialLanguageIsReady] = useState(false);

  useEffect(() => {
    if (!hasHydrated) return;
    let isActive = true;
    void i18n.changeLanguage(locale).then(() => {
      if (isActive) setInitialLanguageIsReady(true);
    });
    return () => {
      isActive = false;
    };
  }, [hasHydrated, i18n, locale]);

  if (!hasHydrated || !initialLanguageIsReady || !(fontIsLoaded || fontError)) {
    return (
      <View className="bg-layl flex-1 items-center justify-center" style={viewStyle}>
        <ActivityIndicator color="#f2d6a2" />
      </View>
    );
  }
  return (
    <>
      <PrayerSyncBridge />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen
          name="places"
          options={{ animation: isRtl ? "slide_from_left" : "slide_from_right" }}
        />
        <Stack.Screen
          name="ramadan"
          options={{ animation: isRtl ? "slide_from_left" : "slide_from_right" }}
        />
        <Stack.Screen
          name="quran/[surah]"
          options={{ animation: isRtl ? "slide_from_left" : "slide_from_right" }}
        />
        <Stack.Screen
          name="adhkar/[chapter]"
          options={{ animation: isRtl ? "slide_from_left" : "slide_from_right" }}
        />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AppQueryProvider>
      <StatusBar style="light" />
      <HydrationGate />
    </AppQueryProvider>
  );
}
