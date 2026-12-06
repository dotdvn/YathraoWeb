import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const API_TARGET = process.env.API_PROXY_TARGET || "http://127.0.0.1:8787";

// Firebase Auth only authorises `localhost` by default, not the bare 127.0.0.1
// origin, so the dev server answers on the localhost name (still loopback only).
const DEV_HOST = process.env.DEV_HOST || "localhost";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: DEV_HOST,
    port: 5173,
    proxy: {
      "/api": { target: API_TARGET, changeOrigin: false },
    },
  },
  build: {
    // Leaflet is ~150 kB and only needed on map screens; keep the warning honest.
    chunkSizeWarningLimit: 700,
  },
});
