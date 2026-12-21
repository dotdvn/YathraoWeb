import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import express from "express";
import { env } from "./env.js";
import { createApi, apiErrorHandler } from "./api.js";
import { SITE_URL, getSitemap } from "./seo/sitemap.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");

const ROBOTS_PATH = join(root, "public", "robots.txt");

/** Every path the app renders. Anything else is a real 404 with the app's page. */
const APP_ROUTES = [
  /^\/$/,
  /^\/explore(\/[\w-]+)?$/,
  /^\/(stays|start|eat|budget|profile|plan|command|dashboard|variants|playback|alerts|calendar|checklist|nearby|share|cover|offline|trips|journal|login|signup|about|legal|travel-planner|travel-itinerary-planner|kerala-trip-planner|india-trip-planner|travel-planning-guide)$/,
  /^\/plan\/print$/,
  /^\/s\/[\w-]+$/,
];

/**
 * Build the Express app. The Node server (server/index.js) and the Vercel
 * function (api/[[...path]].js) share this so both serve the same routes.
 * On Vercel, static files and SPA rewrites are handled by vercel.json, so the
 * `dist/` block below is skipped there (the build output is not in the bundle).
 */
export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  if (env.nodeEnv === "production") app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));

  app.use("/api", createApi());
  app.use("/api", apiErrorHandler);

  const dist = join(root, "dist");

  /**
   * SEO endpoints. The sitemap is generated from the public route list, so it
   * cannot drift away from the pages that exist. /robots.txt lives in public/.
   */
  app.get("/sitemap.xml", (req, res) => {
    res
      .type("application/xml")
      .set("Cache-Control", "public, max-age=3600")
      .send(getSitemap());
  });

  app.get("/robots.txt", (req, res) => {
    // The file lives in public/ so the build and the static host serve the same
    // copy. Fall back to a minimal file only if that one is missing.
    try {
      const body = readFileSync(ROBOTS_PATH, "utf8");
      res
        .type("text/plain; charset=utf-8")
        .set("Cache-Control", "public, max-age=3600")
        .send(body);
    } catch {
      res.type("text/plain; charset=utf-8").set("Cache-Control", "public, max-age=3600").send(
        [
          "User-agent: *",
          "Allow: /",
          "",
          `Sitemap: ${SITE_URL}/sitemap.xml`,
          "",
        ].join("\n"),
      );
    }
  });

  if (existsSync(dist)) {
    app.use(express.static(dist, { maxAge: "1h", index: false }));
    app.get(/.*/, (req, res, next) => {
      if (req.path.startsWith("/api/")) return next();
      const path = req.path.replace(/\/+$/, "") || "/";
      const known = APP_ROUTES.some((rule) => rule.test(path));
      // A 404 must not look like a page that exists. The body names the missing
      // path so the response is not a soft 404.
      if (!known) {
        res.status(404).type("application/json").send({
          error: "not_found",
          message: `Nothing at ${path}`,
          path,
        });
        return;
      }
      res.status(200).sendFile(join(dist, "index.html"));
    });
  }

  app.use((req, res) => {
    res.status(404).json({ error: "not_found", message: `Nothing at ${req.path}` });
  });

  return app;
}
