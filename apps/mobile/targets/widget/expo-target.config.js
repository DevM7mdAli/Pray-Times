/** @type {import('@bacons/apple-targets/app.plugin').ConfigFunction} */
module.exports = (config) => ({
  type: "widget",
  name: "PrayTimesWidget",
  icon: "../../../../icon.png",
  // Palette mirrored from apps/mobile/src/widgets/theme.ts — keep both in sync.
  colors: {
    $accent: "#85611c",
    $widgetBackground: "#ffffff",
    surface: "#ffffff",
    layl: "#0b1736",
    ink: "#425171",
    line: "#d9e0ec",
    accentText: "#85611c",
    nur: "#f5f8ff",
    raml: "#f2d6a2",
  },
  entitlements: {
    "com.apple.security.application-groups":
      config.ios.entitlements["com.apple.security.application-groups"],
  },
});
