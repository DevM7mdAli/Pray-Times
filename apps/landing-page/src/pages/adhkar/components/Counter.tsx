import { useState } from "react";
import { useTranslation } from "react-i18next";
import { localizedNumber } from "@pray-times/core";
import { CheckIcon } from "../../../components/icons";
import { useLocale } from "../../../i18n/useLocale";

/** Counts taps up to the number the text asks for. Kept only while it is open. */
export function Counter({ total }: { total: number }) {
  const { t } = useTranslation("adhkar");
  const locale = useLocale();
  const [count, setCount] = useState(0);
  const done = count === total;

  return (
    <button
      className={`mt-5 inline-flex min-h-12 min-w-36 cursor-pointer touch-manipulation select-none items-center justify-between gap-4 rounded-13 border px-4 font-bold ${
        done ? "border-layl bg-layl text-nur" : "border-line-strong text-layl hover:border-layl"
      }`}
      type="button"
      onClick={() => setCount(done ? 0 : count + 1)}
      aria-label={t(done ? "countAgain" : "countLabel", {
        value: localizedNumber(count, locale),
        total: localizedNumber(total, locale),
      })}
    >
      <span className="inline-flex items-center gap-2">
        {done ? <CheckIcon className="size-4 stroke-2" /> : null}
        {t(done ? "counted" : "count")}
      </span>
      <span>
        {localizedNumber(count, locale)} / {localizedNumber(total, locale)}
      </span>
    </button>
  );
}
