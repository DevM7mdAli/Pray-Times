/**
 * Utility bundles that repeat across sections. Kept as complete literal strings
 * so Tailwind's scanner sees every class name — see docs/STYLING.md.
 */

/** Arabic letters join, so they are never tracked, and their marks need taller lines. */
export const HEADING =
  "m-0 text-balance font-display font-bold ltr:tracking-tight rtl:leading-snug";

export const BUTTON =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-13 px-[15px] py-2.5 text-13 font-bold transition-colors duration-200";

export const BUTTON_PRIMARY = `${BUTTON} bg-raml text-layl hover:bg-raml-pale`;

export const BUTTON_DARK = `${BUTTON} bg-layl text-nur hover:bg-layl-lift`;

/** A text link on a light surface. */
export const LINK =
  "inline-flex min-h-11 items-center text-15 font-bold underline decoration-fajr decoration-2 underline-offset-8 hover:decoration-current";

export const ICON_BASE = "fill-none stroke-current";
