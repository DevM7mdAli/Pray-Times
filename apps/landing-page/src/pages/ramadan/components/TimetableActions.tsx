import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cityById, ramadanTimetableUrl, type City, type RamadanStart } from "@pray-times/core";

const BUTTON = "min-h-11 cursor-pointer rounded-10 px-4 text-13 font-bold";

/** Print and share. Remount it (by key) when the link changes, so "copied" never refers to an old one. */
export function TimetableActions({
  city,
  start,
  title,
}: {
  city: City;
  start: RamadanStart;
  title: string;
}) {
  const { t } = useTranslation("ramadan");
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const url = ramadanTimetableUrl(city, start);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  };

  const share = async () => {
    if (!("share" in navigator)) return copy();
    try {
      await navigator.share({ title, url });
    } catch (error) {
      // Closing the share sheet is a choice, not a failure.
      if (error instanceof DOMException && error.name === "AbortError") return;
      await copy();
    }
  };

  return (
    <div className="print:hidden">
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          className={`${BUTTON} border-0 bg-raml text-layl hover:bg-raml-pale`}
          type="button"
          onClick={() => window.print()}
        >
          {t("print")}
        </button>
        <button
          className={`${BUTTON} border border-line bg-transparent text-layl hover:bg-surface-panel`}
          type="button"
          onClick={() => void share()}
        >
          {t("share")}
        </button>
      </div>
      <p className="mb-0 mt-2 text-13" role="status">
        {copyState === "copied" ? t("copied") : null}
        {copyState === "failed" ? (
          <>
            {t("copyFailed")}{" "}
            <bdi className="select-all break-all" dir="ltr">
              {url}
            </bdi>
          </>
        ) : null}
      </p>
      {cityById(city.id) ? null : (
        <p className="mb-0 mt-2 text-13 text-ink">{t("shareOwnPlace")}</p>
      )}
    </div>
  );
}
