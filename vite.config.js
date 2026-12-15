import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const API_TARGET = process.env.API_PROXY_TARGET || "http://127.0.0.1:8787";

// Firebase Auth only authorises `localhost` by default, not the bare 127.0.0.1
// origin, so the dev server answers on the localhost name (still loopback only).
const DEV_HOST = process.env.DEV_HOST || "localhost";

import { resolve } from "node:path";
import { buildSitemap } from "./server/seo/sitemap.js";

// Emit sitemap.xml into the build output so the deploy ships the same list the
// server generates. The server still serves the live copy at request time.

// Inject the Search Console verification tag into the built HTML. The value
// comes from the build environment, never from the repository.
function verificationPlugin() {
  const token = process.env.VITE_GOOGLE_SITE_VERIFICATION;
  if (!token) return { name: "yathrao-verification" };
  return {
    name: "yathrao-verification",
    transformIndexHtml(html) {
      const tag = `<meta name="google-site-verification" content="${token}" />`;
      return html.replace("</head>", `  ${tag}\n  </head>`);
    },
  };
}

function sitemapPlugin() {
  return {
    name: "yathrao-sitemap",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "sitemap.xml",
        source: buildSitemap(),
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: DEV_HOST,
    port: 5173,
    proxy: {
      "/api": { target: API_TARGET, changeOrigin: false },
    },
  },
  plugins: [verificationPlugin(), sitemapPlugin()],
  build: {
    // Leaflet is ~150 kB and only needed on map screens; keep the warning honest.
    chunkSizeWarningLimit: 700,
  },
});
