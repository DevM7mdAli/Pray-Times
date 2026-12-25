import { useSyncExternalStore } from "react";
import { localDateFor } from "@pray-times/core";

function subscribe(onChange: () => void): () => void {
  const timer = window.setInterval(onChange, 30_000);
  document.addEventListener("visibilitychange", onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

/** Today's date in a time zone. Renders again only when the date itself changes. */
export function useLocalDate(timeZone: string): string {
  return useSyncExternalStore(subscribe, () => localDateFor(timeZone));
}
