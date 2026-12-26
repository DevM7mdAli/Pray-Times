import { useId } from "react";
import { useTranslation } from "react-i18next";
import { localizedNumber, type AdhkarEntry } from "@pray-times/core";
import { FootnotedText, Footnotes } from "../../../components/Footnotes";
import { useLocale } from "../../../i18n/useLocale";
import { Counter } from "./Counter";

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
