import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { adhkarTextParts, arabicNumerals, type AdhkarEntry } from "@pray-times/core";
import { CheckIcon } from "../../../components/icons";
import { useLocale } from "../../../i18n/useLocale";

/** A paragraph of the book: its Arabic, the translation for English readers, and its footnotes. */
export function Entry({ entry }: { entry: AdhkarEntry }) {
  const { t } = useTranslation("adhkar");
  const locale = useLocale();
  const id = useId();
  const digits = (value: number) => (locale === "ar" ? arabicNumerals(value) : String(value));

  const marked = (text: string) =>
    adhkarTextParts(text).map((part, index) =>
      part.kind === "text" ? (
        part.text
      ) : (
        <sup key={index} className="font-body text-11 text-raml">
          <a className="px-0.5" href={`#${id}-${part.number}`}>
            {digits(part.number)}
          </a>
        </sup>
      )
    );

  return (
    <section className="border-t border-nur/10 py-7">
      {entry.number ? <p className="mb-2 mt-0 text-13 text-muted">{digits(entry.number)}</p> : null}
      <p className="m-0 font-quran text-22 leading-loose" lang="ar" dir="rtl">
        {marked(entry.text.ar)}
      </p>
      {locale === "en" ? <p className="mb-0 mt-4 text-15">{marked(entry.text.en)}</p> : null}
      {entry.repeat ? <Counter total={entry.repeat} digits={digits} /> : null}
      {entry.notes.length > 0 ? (
        <ol
          className="mb-0 mt-5 grid list-none gap-2 p-0 text-13 text-muted"
          aria-label={t("notes")}
        >
          {entry.notes.map((note, index) => (
            <li key={index} id={`${id}-${index + 1}`} className="flex scroll-mt-6 gap-2">
              <span className="shrink-0 text-raml">{digits(index + 1)}</span>
              <span className="min-w-0 break-words">{note[locale]}</span>
            </li>
          ))}
        </ol>
      ) : null}
    </section>
  );
}

/** Counts taps up to the book's number. Kept only while the chapter is open. */
function Counter({ total, digits }: { total: number; digits: (value: number) => string }) {
  const { t } = useTranslation("adhkar");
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
        value: digits(count),
        total: digits(total),
      })}
    >
      <span className="inline-flex items-center gap-2">
        {done ? <CheckIcon className="size-4 stroke-2" /> : null}
        {t(done ? "counted" : "count")}
      </span>
      <span>
        {digits(count)} / {digits(total)}
      </span>
    </button>
  );
}
