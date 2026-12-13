import { cpSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/**
 * The GitHub Pages project site serves the app under /<repo>/, so every asset URL and the
 * router's basepath must carry that prefix. Update it here if the repository is renamed.
 */
const BASE_PATH = "/Darksoul-3-questie";

export default defineConfig({
  base: `${BASE_PATH}/`,
  plugins: [
    tanstackRouter({
      // Test files inside src/routes are not routes.
      routeFileIgnorePattern: "\\.test\\.",
    }),
    tailwindcss(),
    react(),
    {
      name: "github-pages-support",
      closeBundle() {
        const dist = fileURLToPath(new URL("./dist", import.meta.url));
        // GitHub Pages serves 404.html for any unknown URL: a copy of the SPA shell lets the
        // router take over deep links such as /Darksoul-3-questie/questlines/siegward-of-catarina.
        cpSync(`${dist}/index.html`, `${dist}/404.html`);
        // Pages' Jekyll processing is pointless for a Vite bundle and can mangle files.
        writeFileSync(`${dist}/.nojekyll`, "");
      },
    },
  ],
});
