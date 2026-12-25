import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { localizedNumber, type AdhkarEntry } from "@pray-times/core";
import { FootnotedText, Footnotes } from "../../../components/Footnotes";
import { CheckIcon } from "../../../components/icons";
import { useLocale } from "../../../i18n/useLocale";

/** A paragraph of the book: its Arabic, the translation for English readers, and its footnotes. */
export function Entry({ entry }: { entry: AdhkarEntry }) {
  const { t } = useTranslation("adhkar");
  const locale = useLocale();
  const id = useId();

  return (
    <section className="border-t border-nur/10 py-7">
      {entry.number ? (
        <p className="mb-2 mt-0 text-13 text-muted">{localizedNumber(entry.number, locale)}</p>
      ) : null}
      <p className="m-0 font-quran text-22 leading-loose" lang="ar" dir="rtl">
        <FootnotedText text={entry.text.ar} id={id} />
      </p>
      {locale === "en" ? (
        <p className="mb-0 mt-4 text-15">
          <FootnotedText text={entry.text.en} id={id} />
        </p>
      ) : null}
      {entry.repeat ? <Counter total={entry.repeat} /> : null}
      <Footnotes notes={entry.notes.map((note) => note[locale])} id={id} label={t("notes")} />
    </section>
  );
}

/** Counts taps up to the book's number. Kept only while the chapter is open. */
function Counter({ total }: { total: number }) {
  const { t } = useTranslation("adhkar");
  const locale = useLocale();
  const [count, setCount] = useState(0);
  const done = count === total;

  return (
    <button
      className={`mt-5 inline-flex min-h-12 min-w-36 cursor-pointer touch-manipulation select-none items-center justify-between gap-4 rounded-13 border px-4 font-bold ${
        done ? "border-success text-success" : "border-raml/[0.42] text-raml hover:border-raml"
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
