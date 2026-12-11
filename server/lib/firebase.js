/**
 * Firebase Admin SDK.
 *
 * Used for three jobs only:
 *   1. verifying Firebase ID tokens on protected API routes,
 *   2. writing provider results (hotels, offers, places, destinations and the
 *      search cache) that the browser must not be able to forge,
 *   3. reading the public catalog for geospatial hotel lookups.
 *
 * User data (profiles, trips, itineraries, expenses, saved places) is read and
 * written by the browser SDK and enforced by firestore.rules, so it never
 * depends on this process holding a service account.
 *
 * A service account works on the Spark (free) plan: no Cloud Functions, no
 * Blaze upgrade, no automatic billing.
 */
import { readFileSync } from "node:fs";
// firebase-admin 14 has no `admin.credential` or `admin.apps` shim. Use the
// modular entry points so a service-account file actually initialises.
import { initializeApp, getApps, getApp, cert } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { getStorage } from "firebase-admin/storage";
import { env } from "../env.js";

let state;

function readServiceAccount() {
  if (env.firebaseServiceAccountFile) {
    try {
      const raw = readFileSync(env.firebaseServiceAccountFile, "utf8");
      return JSON.parse(raw);
    } catch (err) {
      console.error(`[firebase] could not read ${env.firebaseServiceAccountFile}: ${err.message}`);
      return null;
    }
  }
  if (env.firebaseProjectId && env.firebaseClientEmail && env.firebasePrivateKey) {
    return {
      project_id: env.firebaseProjectId,
      client_email: env.firebaseClientEmail,
      private_key: env.firebasePrivateKey,
    };
  }
  return null;
}

export function firebaseAdmin() {
  if (state !== undefined) return state;
  const account = readServiceAccount();
  if (!account) {
    state = null;
    return state;
  }
  try {
    const app = getApps().length
      ? getApp()
      : initializeApp({
          credential: cert(account),
          projectId: account.project_id || env.firebaseProjectId || undefined,
          storageBucket: env.firebaseStorageBucket || undefined,
        });
    const db = getFirestore(app);
    try {
      db.settings({ ignoreUndefinedProperties: true });
    } catch {
      /* settings can only be applied once per instance */
    }
    state = { app, db, auth: getAuth(app), storage: getStorage(app) };
    console.log(`[firebase] admin ready for project ${account.project_id || env.firebaseProjectId}`);
  } catch (err) {
    console.error(`[firebase] admin init failed: ${err.message}`);
    state = null;
  }
  return state;
}

export const adminDb = () => firebaseAdmin()?.db || null;
export const adminAuth = () => firebaseAdmin()?.auth || null;

export const firebaseStatus = () => ({
  configured: Boolean(firebaseAdmin()),
  projectId: env.firebaseProjectId || null,
  storageBucket: env.firebaseStorageBucket || null,
});

/** Verify a Firebase ID token (checks revocation). Null when unconfigured/invalid. */
export async function verifyIdToken(token) {
  const auth = adminAuth();
  if (!auth) return null;
  try {
    return await auth.verifyIdToken(token, true);
  } catch {
    return null;
  }
}
