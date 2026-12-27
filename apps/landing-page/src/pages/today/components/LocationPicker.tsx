import { useEffect, useId, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { CITIES, cityFromCoordinates, cityName, type PlaceSuggestion } from "@pray-times/core";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useLocale } from "../../../i18n/useLocale";
import { withPlaceName } from "../../../lib/place-names";
import { MIN_SEARCH_LENGTH, placesQuery } from "../../../queries/places";
import { usePreferences } from "../../../stores/preferences";

type DetectState = "idle" | "detecting" | "denied" | "failed" | "unsupported";

export function LocationPicker({
  shownCityId,
  onPick,
}: {
  /**
   * The city on screen when it is not the reader's own, as from a shared link.
   * Empty when none is chosen yet, so that any option counts as a choice.
   */
  shownCityId?: string;
  /** Called after the reader picks a place, even the one they already had. */
  onPick?: () => void;
} = {}) {
  const cityId = usePreferences((state) => state.cityId);
  const savedCities = usePreferences((state) => state.savedCities);
  const selectCity = usePreferences((state) => state.selectCity);
  const onSave = usePreferences((state) => state.savePlace);
  const { t } = useTranslation(["location", "common"]);
  const locale = useLocale();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [detectState, setDetectState] = useState<DetectState>("idle");

  const trimmed = query.trim();
  const term = useDebouncedValue(trimmed, 300);
  const search = useQuery(placesQuery(term));
  const long = trimmed.length >= MIN_SEARCH_LENGTH;
  const results = long && term === trimmed ? (search.data ?? []) : [];
  // Says "searching" from the keystroke rather than from when the debounce
  // elapses, so the field never looks unresponsive.
  const searching = long && (term !== trimmed || search.isFetching);
  const failed = long && !searching && search.isError;

  // A position can arrive after the reader has left. The place is still theirs,
  // but the page that asked is gone and must not be told to navigate.
  const mounted = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const onSelect = (id: string) => {
    selectCity(id);
    if (mounted.current) onPick?.();
  };

  const detect = () => {
    if (!("geolocation" in navigator)) {
      setDetectState("unsupported");
      return;
    }
    setDetectState("detecting");
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const detected = cityFromCoordinates({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            // The device's own zone is the anchor; the provider must agree with
            // it or the response is rejected like any other.
            timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          });
          const place = await withPlaceName(detected);
          onSave(place);
          onSelect(place.id);
          setDetectState("idle");
        } catch {
          setDetectState("failed");
        }
      },
      (error) => {
        setDetectState(error.code === error.PERMISSION_DENIED ? "denied" : "failed");
      },
      { timeout: 10_000, maximumAge: 5 * 60_000 }
    );
  };

  // Clearing the term empties the list on its own, because the query is
  // disabled below the minimum length.
  const choose = (suggestion: PlaceSuggestion) => {
    onSave(suggestion.city);
    onSelect(suggestion.city.id);
    setQuery("");
  };

  return (
    <div className="grid w-80 gap-1 max-mobile:w-full">
      <label>
        <span className="sr-only">{t("common:city")}</span>
        <select
          className="min-h-12 w-full rounded-15 border border-line-strong bg-white px-[17px] font-body text-15 font-bold text-layl"
          value={shownCityId ?? cityId}
          onChange={(event) => onSelect(event.target.value)}
          aria-label={t("selectCity")}
        >
          {shownCityId === "" ? (
            <option value="" disabled>
              {t("selectCity")}
            </option>
          ) : null}
          <optgroup label={t("presets")}>
            {CITIES.map((option) => (
              <option key={option.id} value={option.id}>
                {cityName(option, locale)}
              </option>
            ))}
          </optgroup>
          {savedCities.length > 0 ? (
            <optgroup label={t("saved")}>
              {savedCities.map((option) => (
                <option key={option.id} value={option.id}>
                  {cityName(option, locale)}
                </option>
              ))}
            </optgroup>
          ) : null}
        </select>
      </label>

      <details open={shownCityId === "" || undefined}>
        <summary className="w-fit cursor-pointer py-2.5 text-13 font-bold text-layl">
          {t("otherPlace")}
        </summary>
        <div className="relative grid gap-[7px]">
          <label className="text-13 text-ink" htmlFor={`${listId}-input`}>
            {t("searchLabel")}
          </label>
          <input
            id={`${listId}-input`}
            className="min-h-[46px] rounded-13 border border-line-strong bg-white px-[15px] text-layl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sama"
            type="search"
            value={query}
            placeholder={t("searchPlaceholder")}
            autoComplete="off"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={listId}
            onChange={(event) => setQuery(event.target.value)}
          />
          {searching ? (
            <p className="m-0 text-13 text-ink" role="status">
              {t("searching")}
            </p>
          ) : null}
          {failed ? (
            <p className="m-0 text-13 text-ink" role="status">
              {t("failed")}
            </p>
          ) : null}
          {long && !searching && !failed && results.length === 0 ? (
            <p className="m-0 text-13 text-ink" role="status">
              {t("noResults")}
            </p>
          ) : null}
          {results.length > 0 ? (
            <ul
              className="absolute inset-x-0 top-full z-[5] mt-1.5 max-h-[17rem] list-none overflow-y-auto rounded-15 border border-line bg-white p-1.5 shadow-lg"
              id={listId}
              role="listbox"
              aria-label={t("searchLabel")}
            >
              {results.map((suggestion) => (
                <li key={suggestion.city.id}>
                  <button
                    className="grid w-full cursor-pointer gap-0.5 rounded-10 border-0 bg-transparent px-3 py-2.5 text-start text-inherit hover:bg-surface-panel hover:outline-none focus-visible:bg-surface-panel focus-visible:outline-none"
                    type="button"
                    role="option"
                    aria-selected="false"
                    onClick={() => choose(suggestion)}
                  >
                    <strong>{cityName(suggestion.city, locale)}</strong>
                    <span className="text-13 text-ink">
                      {locale === "ar" ? suggestion.contextAr : suggestion.contextEn}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="mt-3 grid justify-items-start gap-[7px]">
          <button
            className="min-h-10 cursor-pointer rounded-xl border border-line-strong bg-transparent px-[15px] text-13 font-bold text-layl disabled:cursor-progress disabled:opacity-60 [&:hover:not(:disabled)]:bg-surface-panel"
            type="button"
            onClick={detect}
            disabled={detectState === "detecting"}
          >
            {detectState === "detecting" ? t("detecting") : t("detect")}
          </button>
          {detectState === "denied" ? (
            <p className="m-0 text-13 text-ink" role="status">
              {t("detectDenied")}
            </p>
          ) : null}
          {detectState === "failed" ? (
            <p className="m-0 text-13 text-ink" role="status">
              {t("detectFailed")}
            </p>
          ) : null}
          {detectState === "unsupported" ? (
            <p className="m-0 text-13 text-ink" role="status">
              {t("detectUnsupported")}
            </p>
          ) : null}
          <p className="m-0 text-13 text-ink">{t("detectNote")}</p>
          <p className="m-0 text-13 text-ink">{t("attribution")}</p>
        </div>
      </details>
    </div>
  );
}
