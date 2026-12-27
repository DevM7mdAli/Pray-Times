import type { ReactNode } from "react";

/** A line of a dashboard panel's list: what it is, and when. */
export function DetailRow({
  label,
  note,
  value,
}: {
  label: string;
  note?: string;
  value: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-5 border-t border-line py-3.5">
      <dt>
        <strong className="block">{label}</strong>
        {note ? <span className="block text-13 leading-normal text-ink">{note}</span> : null}
      </dt>
      <dd className="m-0 shrink-0 text-end text-ink">{value}</dd>
    </div>
  );
}
