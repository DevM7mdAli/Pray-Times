import clsx from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

/**
 * Raised panel used by every block on the Today dashboard. Background is left
 * to the caller so panels with a gradient wash never fight this component over
 * the same CSS property.
 */
export function Card({
  className = "",
  children,
  ...rest
}: { className?: string; children: ReactNode } & Omit<
  HTMLAttributes<HTMLElement>,
  "className" | "children"
>) {
  return (
    <section className={clsx("rounded-20 border border-line", className)} {...rest}>
      {children}
    </section>
  );
}
