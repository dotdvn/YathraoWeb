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
if (existsSync(dist)) {
  app.use(express.static(dist, { maxAge: "1h", index: false }));
  app.get(/.*/, (req, res, next) => {
    if (req.path.startsWith("/api/")) return next();
    res.sendFile(join(dist, "index.html"));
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
