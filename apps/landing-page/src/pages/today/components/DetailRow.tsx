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
    <div className="flex items-center justify-between gap-5 border-t border-nur/10 py-3.5">
      <dt>
        <strong className="block">{label}</strong>
        {note ? <span className="block text-11 leading-normal text-muted">{note}</span> : null}
      </dt>
      <dd className="m-0 shrink-0 text-end text-muted">{value}</dd>
    </div>
  );
}
