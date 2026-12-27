/**
 * Widget palette, mirrored from `@pray-times/tailwind-preset`. Android widgets
 * import this directly. iOS can't import TS, so the same values are duplicated
 * once in `targets/widget/expo-target.config.js`: update both when the palette
 * changes.
 */
export const widgetColors = {
  surface: "#ffffff",
  /** Text, and the fill behind the next prayer. */
  layl: "#0b1736",
  ink: "#425171",
  line: "#d9e0ec",
  /** Gold for text on white. */
  accent: "#85611c",
  /** Text and gold on the navy fill. */
  nur: "#f5f8ff",
  raml: "#f2d6a2",
} as const;
