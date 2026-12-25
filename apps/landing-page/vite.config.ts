import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";

export default defineConfig({
  base: "/",
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
        today: fileURLToPath(new URL("./today/index.html", import.meta.url)),
        ramadan: fileURLToPath(new URL("./ramadan/index.html", import.meta.url)),
        quran: fileURLToPath(new URL("./quran/index.html", import.meta.url)),
        adhkar: fileURLToPath(new URL("./adhkar/index.html", import.meta.url)),
      },
    },
  },
});
