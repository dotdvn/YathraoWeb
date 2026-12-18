import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import express from "express";
import { env, providerStatus } from "./env.js";
import { createApi, apiErrorHandler } from "./api.js";
import { adminDb, firebaseStatus } from "./lib/firebase.js";
import { SITE_URL, getSitemap } from "./seo/sitemap.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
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

const ROBOTS_PATH = join(root, "public", "robots.txt");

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

/** Every path the app renders. Anything else is a real 404 with the app's page. */
const APP_ROUTES = [
  /^\/$/,
  /^\/explore(\/[\w-]+)?$/,
  /^\/(stays|start|eat|budget|profile|plan|command|dashboard|variants|playback|alerts|calendar|checklist|nearby|share|cover|offline|trips|journal|login|signup|about|legal|travel-planner|travel-itinerary-planner|kerala-trip-planner|india-trip-planner|travel-planning-guide)$/,
  /^\/plan\/print$/,
  /^\/s\/[\w-]+$/,
];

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

const server = app.listen(env.port, env.host, () => {
  const s = providerStatus();
  const firebase = firebaseStatus();
  console.log(
    `Yathrao API on http://127.0.0.1:${env.port} (backend: firestore, auth: ${s.auth}, places: ${s.places})`,
  );
  if (!firebase.configured) {
    console.log(
      "Note: no Firebase Admin credentials — ID tokens cannot be verified and provider " +
        "results will only be cached in memory. Add FIREBASE_* service-account vars (Spark plan is fine).",
    );
  } else if (!adminDb()) {
    console.log("Note: Firestore admin client unavailable.");
  }
});

const shutdown = () => {
  server.close(() => process.exit(0));
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
