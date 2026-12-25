/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require("@pray-times/tailwind-preset")],
  content: [
    "./index.html",
    "./today/index.html",
    "./ramadan/index.html",
    "./adhkar/index.html",
    "./src/**/*.{ts,tsx}",
  ],
  plugins: [],
};
