import { useEffect, useState } from "react";
import { AppState, type AppStateStatus } from "react-native";

/**
 * Live clock that ticks on a steady interval and snaps immediately to the
 * current instant whenever the app returns to the foreground (e.g. the next
 * morning after being suspended overnight).
 */
export function useCurrentTime(intervalMs = 30_000): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    const subscription = AppState.addEventListener("change", (status: AppStateStatus) => {
      if (status === "active") setNow(new Date());
    });
    return () => {
      clearInterval(timer);
      subscription.remove();
    };
  }, [intervalMs]);

  return now;
}
