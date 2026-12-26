/** Brings what is being recited into view, unless all of it already is. */
export function scrollToRecited(elementId: string, block: ScrollLogicalPosition = "start") {
  const element = document.getElementById(elementId);
  if (!element) return;
  const { top, bottom } = element.getBoundingClientRect();
  // The player covers the foot of the window.
  if (top >= 0 && bottom <= window.innerHeight * 0.85) return;
  const isStill = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: isStill ? "instant" : "smooth", block });
}
