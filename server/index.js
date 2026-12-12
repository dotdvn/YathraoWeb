import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import express from "express";
import { env, providerStatus } from "./env.js";
import { createApi, apiErrorHandler } from "./api.js";
import { adminDb, firebaseStatus } from "./lib/firebase.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..");
const app = express();

app.disable("x-powered-by");
if (env.nodeEnv === "production") app.set("trust proxy", 1);
app.use(express.json({ limit: "1mb" }));

app.use("/api", createApi());
app.use("/api", apiErrorHandler);

const dist = join(root, "dist");

/** Every path the app renders. Anything else is a real 404 with the app's page. */
const APP_ROUTES = [
  /^\/$/,
  /^\/explore(\/[\w-]+)?$/,
  /^\/(stays|start|eat|budget|profile|plan|command|dashboard|variants|playback|alerts|calendar|checklist|nearby|share|cover|offline|trips|journal|login|signup|about|legal)$/,
  /^\/plan\/print(\/[\w-]+)?$/,
  /^\/s\/[\w-]+$/,
];

if (existsSync(dist)) {
  app.use(express.static(dist, { maxAge: "1h", index: false }));
  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    // The page is served either way so the app can draw its own not-found
    // screen, but a crawler needs the true status code.
    const path = req.path.replace(/\/+$/, "") || "/";
    const known = APP_ROUTES.some((rule) => rule.test(path));
    res.status(known ? 200 : 404).sendFile(join(dist, "index.html"));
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
