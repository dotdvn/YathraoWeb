/**
 * Central configuration. Provider keys are read on the server only and never
 * serialised to the browser (see `publicConfig`).
 *
 * Firebase web config is public by design; it is provided to the SPA through
 * VITE_FIREBASE_* at build time. Server credentials stay in the Admin SDK env
 * vars below and never leave this process.
 */
import { randomBytes } from "node:crypto";

const bool = (v, fallback = false) =>
  v === undefined ? fallback : /^(1|true|yes|on)$/i.test(String(v).trim());

const num = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const csv = (v) =>
  String(v || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  host: process.env.HOST || "0.0.0.0",
  port: num(process.env.PORT, 8787),
  appOrigin: process.env.APP_ORIGIN || "http://127.0.0.1:5173",
  sessionSecret: process.env.SESSION_SECRET || randomBytes(32).toString("hex"),

  // "firebase" is the real backend. "local" is the offline demo session used
  // only when Firebase web config is absent (or AUTH_MODE=local is explicit).
  authMode: process.env.AUTH_MODE === "local" ? "local" : "firebase",

  // ---- Firebase (web config: public) --------------------------------------
  firebaseProjectId:
    process.env.FIREBASE_PROJECT_ID || process.env.VITE_FIREBASE_PROJECT_ID || "",
  firebaseStorageBucket:
    process.env.FIREBASE_STORAGE_BUCKET ||
    process.env.VITE_FIREBASE_STORAGE_BUCKET ||
    "",

  // ---- Firebase Admin (private: never sent to the browser) ----------------
  firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL || "",
  firebasePrivateKey: String(process.env.FIREBASE_PRIVATE_KEY || "")
    .replace(/\\n/g, "\n")
    .trim(),
  firebaseServiceAccountFile: process.env.FIREBASE_SERVICE_ACCOUNT_FILE || "",

  placesProvider: (process.env.PLACES_PROVIDER || "osm").toLowerCase(),
  googlePlacesKey: process.env.GOOGLE_PLACES_API_KEY || "",
  googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY || "",

  mapProvider: (process.env.MAP_PROVIDER || "osm").toLowerCase(),
  mapTileUrl:
    process.env.MAP_TILE_URL || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",

  nominatimUrl:
    process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org",
  overpassUrls: csv(process.env.OVERPASS_URLS).length
    ? csv(process.env.OVERPASS_URLS)
    : [
        "https://overpass.kumi.systems/api/interpreter",
        "https://overpass-api.de/api/interpreter",
        "https://overpass.private.coffee/api/interpreter",
      ],
  osmApiUrl:
    process.env.OSM_API_URL || "https://api.openstreetmap.org/api/0.6/map",
  osmUserAgent:
    process.env.OSM_USER_AGENT ||
    "Yathrao/1.0 (https://dotdvn.me; support@dotdvn.me)",

  amadeusClientId: process.env.AMADEUS_CLIENT_ID || "",
  amadeusClientSecret: process.env.AMADEUS_CLIENT_SECRET || "",
  amadeusHost: process.env.AMADEUS_HOST || "https://test.api.amadeus.com",

  bookingApiKey: process.env.BOOKING_API_KEY || "",
  bookingApiSecret: process.env.BOOKING_API_SECRET || "",
  bookingAffiliateId: process.env.BOOKING_AFFILIATE_ID || "",

  expediaApiKey: process.env.EXPEDIA_API_KEY || "",
  expediaSharedSecret: process.env.EXPEDIA_SHARED_SECRET || "",

  serpApiKey: process.env.SERPAPI_API_KEY || "",
  // Reserved for the optional backup adapter; not enabled until verified.
  searchApiKey: process.env.SEARCHAPI_KEY || "",

  cacheTtlPlaces: num(process.env.CACHE_TTL_PLACES_SECONDS, 60 * 60 * 24),
  cacheTtlHotels: num(process.env.CACHE_TTL_HOTELS_SECONDS, 60 * 30),
  cacheTtlGeocode: num(process.env.CACHE_TTL_GEOCODE_SECONDS, 60 * 60 * 24 * 7),
  requestTimeoutMs: num(process.env.PROVIDER_TIMEOUT_MS, 15000),

  rateLimitPerMinute: num(process.env.RATE_LIMIT_PER_MINUTE, 60),
  debugProviders: bool(process.env.DEBUG_PROVIDERS, false),

  // Owner allowlist for admin-only endpoints (e.g. /api/admin/vps).
  // Comma-separated email addresses. Empty means "no restriction beyond sign-in".
  ownerEmails: csv(process.env.OWNER_EMAILS || process.env.ADMIN_EMAILS || ""),
};

export const providerStatus = () => ({
  backend: "firebase-firestore",
  auth: env.authMode,
  firestore: env.firebaseProjectId ? "configured" : "missing-project-id",
  places:
    env.placesProvider === "google"
      ? env.googlePlacesKey
        ? "google"
        : "google-missing-key"
      : "openstreetmap",
  geocoding: "openstreetmap-nominatim",
  map: env.mapProvider,
  hotels: {
    amadeus:
      env.amadeusClientId && env.amadeusClientSecret
        ? "configured"
        : "missing-credentials",
    booking:
      env.bookingApiKey && env.bookingAffiliateId
        ? "configured"
        : "requires-partner-approval",
    expedia:
      env.expediaApiKey && env.expediaSharedSecret
        ? "configured"
        : "requires-partner-approval",
    serpapi: env.serpApiKey ? "configured" : "missing-credentials",
    curated: "available",
  },
});

/** Safe to hand to the browser. */
export const publicConfig = () => {
  const status = providerStatus();
  return {
    backend: status.backend,
    authMode: status.auth,
    firestoreProjectId: env.firebaseProjectId || null,
    placesProvider: status.places,
    placesProviderAllowed: env.placesProvider === "osm" || !!env.googlePlacesKey,
    mapProvider: env.mapProvider,
    mapTileUrl: env.mapTileUrl,
    mapAttribution:
      env.mapProvider === "osm"
        ? '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        : "",
    hotels: status.hotels,
    googleMapsKeyPresent: !!env.googleMapsApiKey,
    cacheTtlSeconds: env.cacheTtlPlaces,
  };
};
