import { createApp } from "./app.js";
import { env, providerStatus } from "./env.js";
import { adminDb, firebaseStatus } from "./lib/firebase.js";

const app = createApp();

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
