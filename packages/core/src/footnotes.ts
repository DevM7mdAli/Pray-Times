export type FootnotedPart = { kind: "text"; text: string } | { kind: "note"; number: number };

/** Splits a text at its `[^1]` footnote marks, so each app can draw them its own way. */
export function footnotedParts(text: string): FootnotedPart[] {
  return text.split(/(\[\^\d+\])/).flatMap((part): FootnotedPart[] => {
    const number = /^\[\^(\d+)\]$/.exec(part)?.[1];
    if (number) return [{ kind: "note", number: Number(number) }];
    return part ? [{ kind: "text", text: part }] : [];
  });
}
