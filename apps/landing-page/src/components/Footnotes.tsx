import { footnotedParts, localizedNumber } from "@pray-times/core";
import { useLocale } from "../i18n/useLocale";

/** A text whose footnote marks link to the notes that `Footnotes` lists under the same id. */
export function FootnotedText({ text, id }: { text: string; id: string }) {
  const locale = useLocale();
  return footnotedParts(text).map((part, index) =>
    part.kind === "text" ? (
      part.text
    ) : (
      <sup key={index} className="font-body text-11 text-raml-deep">
        <a className="px-0.5" href={`#${id}-${part.number}`}>
          {localizedNumber(part.number, locale)}
        </a>
      </sup>
    )
  );
}

export function Footnotes({
  notes,
  id,
  label,
}: {
  notes: readonly string[];
  id: string;
  label: string;
}) {
  const locale = useLocale();
  if (notes.length === 0) return null;
  return (
    <ol className="mb-0 mt-5 grid list-none gap-2 p-0 text-13 text-ink" aria-label={label}>
      {notes.map((note, index) => (
        <li key={index} id={`${id}-${index + 1}`} className="flex scroll-mt-6 gap-2">
          <span className="shrink-0 text-raml-deep">{localizedNumber(index + 1, locale)}</span>
          <span className="min-w-0 break-words">{note}</span>
        </li>
      ))}
    </ol>
  );
}
