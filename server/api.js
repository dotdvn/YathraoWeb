/**
 * HTTP API — the provider gateway.
 *
 * User data (profiles, trips, itineraries, expenses, saved places) is handled by
 * the browser's Firestore SDK and secured by firestore.rules, so this process
 * never touches it. What stays here is everything that needs a secret:
 * SerpApi Google Hotels, Google Places, Nominatim/Overpass, geocoding and the
 * provider cache. Every route is same-origin for the SPA and no key is ever
 * serialised into a response.
 */
import express from "express";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { statfsSync } from "node:fs";
import os from "node:os";
import { env, publicConfig, providerStatus } from "./env.js";
import { CATEGORIES } from "./providers/categories.js";
import { googleConfigured, photoUrl } from "./providers/google.js";
import { hotelProviderStatus } from "./providers/hotels/index.js";
import * as places from "./services/places.js";
import * as accommodations from "./services/accommodations.js";
import * as location from "./services/location.js";
import {
  authConfig,
  clearSessionCookie,
  createLocalSession,
  currentUser,
  setSessionCookie,
} from "./auth.js";
import { firebaseStatus } from "./lib/firebase.js";
import { ProviderError } from "./lib/http.js";
import { recentUsage } from "./lib/usage.js";

const h = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const num = (v, fallback) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const list = (v) =>
  Array.isArray(v)
    ? v
    : String(v || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

const limits = new Map();
function rateLimit(req, res, next) {
  const key = req.ip || "local";
  const windowStart = Date.now() - 60_000;
  const hits = (limits.get(key) || []).filter((t) => t > windowStart);
  if (hits.length >= env.rateLimitPerMinute * 4) {
    return res.status(429).json({
      error: "rate_limited",
      message: "Too many requests from this address. Try again in a minute.",
    });
  }
  hits.push(Date.now());
  limits.set(key, hits);
  next();
}

const publicUser = (user) => ({
  id: user.id,
  name: user.display_name,
  email: user.email,
  since: user.since || null,
});

export function createApi() {
  const r = express.Router();
  r.use(rateLimit);

  r.use(
    h(async (req, _res, next) => {
      req.user = await currentUser(req).catch(() => null);
      next();
    }),
  );

  const requireUser = (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: "unauthorized",
        message: "Sign in to use this endpoint.",
      });
    }
    next();
  };

  r.get("/health", (_req, res) => {
    res.json({
      ok: true,
      backend: "firebase",
      firestore: firebaseStatus().configured ? "admin-connected" : "admin-not-configured",
      auth: authConfig().mode,
      providers: providerStatus(),
      time: new Date().toISOString(),
    });
  });

  r.get("/config", (_req, res) => {
    res.json({
      ...publicConfig(),
      categories: CATEGORIES,
      hotelProviders: hotelProviderStatus(),
    });
  });

  r.get("/auth/config", (_req, res) => res.json(authConfig()));

  /**
   * Local demo session. Firebase is the real auth path; this endpoint only
   * exists so the app still works with no Firebase project configured.
   */
  r.post(
    "/auth/session",
    h(async (req, res) => {
      if (env.authMode !== "local") {
        return res.status(400).json({
          error: "use_firebase_auth",
          message: "This deployment signs in with Firebase Authentication.",
        });
      }
      const { user } = await createLocalSession({
        email: req.body?.email,
        name: req.body?.name,
      });
      setSessionCookie(res, user.id);
      res.json({ user, mode: "local" });
    }),
  );

  r.delete("/auth/session", (_req, res) => {
    clearSessionCookie(res);
    res.json({ ok: true });
  });

  r.get("/auth/me", (req, res) => {
    if (!req.user) return res.status(401).json({ error: "unauthorized" });
    res.json({ user: publicUser(req.user), mode: authConfig().mode });
  });

  // --- discovery -----------------------------------------------------------

  r.get(
    "/destinations/search",
    h(async (req, res) => {
      const q = String(req.query.q || "").trim();
      if (q.length < 2) return res.json({ suggestions: [] });
      const out = await places.searchDestinations(q, { limit: num(req.query.limit, 8) });
      res.json(out);
    }),
  );

  r.get(
    "/places/autocomplete",
    h(async (req, res) => {
      const q = String(req.query.q || "").trim();
      if (q.length < 2) return res.json({ suggestions: [] });
      res.json(await places.autocomplete(q, { limit: num(req.query.limit, 8) }));
    }),
  );

  r.get(
    "/places/search",
    h(async (req, res) => {
      const out = await places.searchPlaces({
        q: req.query.q ? String(req.query.q) : undefined,
        lat: req.query.lat === undefined ? undefined : num(req.query.lat, undefined),
        lng: req.query.lng === undefined ? undefined : num(req.query.lng, undefined),
        radius: Math.min(Math.max(num(req.query.radius, 2500), 100), 30000),
        categories: list(req.query.categories),
        limit: Math.min(Math.max(num(req.query.limit, 80), 1), 200),
      });
      res.json(out);
    }),
  );

  r.get(
    "/places/nearby",
    h(async (req, res) => {
      const lat = num(req.query.lat, undefined);
      const lng = num(req.query.lng, undefined);
      if (lat === undefined || lng === undefined) {
        return res.status(400).json({ error: "bad_request", message: "lat and lng are required." });
      }
      const out = await places.searchPlaces({
        lat,
        lng,
        radius: Math.min(Math.max(num(req.query.radius, 2000), 100), 30000),
        categories: list(req.query.categories),
        limit: Math.min(Math.max(num(req.query.limit, 80), 1), 200),
      });
      res.json(out);
    }),
  );

  r.get(
    "/places/photo",
    h(async (req, res) => {
      if (!googleConfigured()) {
        return res
          .status(503)
          .json({ error: "not_configured", message: "Google Places is not configured." });
      }
      const ref = String(req.query.ref || "");
      if (!ref) return res.status(400).json({ error: "bad_request", message: "ref is required." });
      const upstream = await fetch(photoUrl(ref, num(req.query.width, 900)));
      if (!upstream.ok) {
        return res.status(upstream.status).json({ error: "photo_unavailable" });
      }
      res.setHeader("content-type", upstream.headers.get("content-type") || "image/jpeg");
      res.setHeader("cache-control", "private, max-age=3600");
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.send(buf);
    }),
  );

  r.get(
    "/places/:id/around",
    h(async (req, res) => {
      const place = await places.placeDetails(req.params.id);
      if (!place) return res.status(404).json({ error: "not_found", message: "Place not found." });
      const around = await places.aroundPoint({
        lat: place.lat,
        lng: place.lng,
        radius: Math.min(Math.max(num(req.query.radius, 2000), 200), 10000),
        excludeId: place.id,
      });
      res.json({ place, ...around });
    }),
  );

  r.get(
    "/places/:id",
    h(async (req, res) => {
      const place = await places.placeDetails(req.params.id);
      if (!place) return res.status(404).json({ error: "not_found", message: "Place not found." });
      res.json({ place });
    }),
  );

  // --- accommodation -------------------------------------------------------

  r.get(
    "/accommodations/search",
    h(async (req, res) => {
      const out = await accommodations.searchAccommodations({
        destination: req.query.destination ? String(req.query.destination) : undefined,
        lat: req.query.lat === undefined ? undefined : num(req.query.lat, undefined),
        lng: req.query.lng === undefined ? undefined : num(req.query.lng, undefined),
        checkIn: req.query.checkIn ? String(req.query.checkIn) : undefined,
        checkOut: req.query.checkOut ? String(req.query.checkOut) : undefined,
        adults: num(req.query.adults, 2),
        children: num(req.query.children, 0),
        rooms: num(req.query.rooms, 1),
        maxPrice: req.query.maxPrice ? num(req.query.maxPrice, undefined) : undefined,
        maxTotal: req.query.maxTotal ? num(req.query.maxTotal, undefined) : undefined,
        amenities: list(req.query.amenities),
        propertyType: req.query.propertyType ? String(req.query.propertyType) : undefined,
        minRating: req.query.minRating ? num(req.query.minRating, undefined) : undefined,
        maxDistanceKm: req.query.maxDistanceKm
          ? num(req.query.maxDistanceKm, undefined)
          : undefined,
        radiusKm: num(req.query.radiusKm, 10),
        sort: req.query.sort ? String(req.query.sort) : "price",
      });
      res.json(out);
    }),
  );

  r.get(
    "/accommodations/:id/around",
    h(async (req, res) => {
      const out = await location.hotelIntelligence(req.params.id);
      if (!out) return res.status(404).json({ error: "not_found", message: "Stay not found." });
      res.json(out);
    }),
  );

  r.get(
    "/accommodations/:id",
    h(async (req, res) => {
      const out = await accommodations.getAccommodation(req.params.id, {
        destination: req.query.destination ? String(req.query.destination) : undefined,
        checkIn: req.query.checkIn ? String(req.query.checkIn) : undefined,
        checkOut: req.query.checkOut ? String(req.query.checkOut) : undefined,
        adults: num(req.query.adults, 2),
        children: num(req.query.children, 0),
        rooms: num(req.query.rooms, 1),
      });
      if (!out) return res.status(404).json({ error: "not_found", message: "Stay not found." });
      res.json({ accommodation: out });
    }),
  );

  r.post(
    "/locations/compare",
    h(async (req, res) => {
      const body = req.body || {};
      const out = await location.compareAreas({
        destination: body.destination,
        areas: Array.isArray(body.areas) ? body.areas.slice(0, 6) : list(body.areas),
        checkIn: body.checkIn,
        checkOut: body.checkOut,
        adults: num(body.adults, 2),
      });
      res.json(out);
    }),
  );

  // --- diagnostics ---------------------------------------------------------

  r.get(
    "/admin/usage",
    requireUser,
    h(async (_req, res) => res.json({ usage: await recentUsage(50) })),
  );

  r.get(
    "/admin/vps",
    requireUser,
    h(async (req, res) => {
      const allowed = (env.ownerEmails || []).map((e) => e.toLowerCase());
      if (allowed.length && !allowed.includes(String(req.user?.email || "").toLowerCase())) {
        return res.status(403).json({
          error: "forbidden",
          message: "This endpoint is restricted to the site owner.",
        });
      }
      // server runs from the project root in production (pm2 cwd).
      const projectRoot = process.cwd().endsWith("server")
        ? resolve(process.cwd(), "..")
        : process.cwd();

      const safe = (fn, fallback) => {
        try {
          return fn();
        } catch {
          return fallback;
        }
      };

      const git = (args) =>
        safe(() => execFileSync("git", args, { cwd: projectRoot, encoding: "utf8", timeout: 5000 }).trim(), null);

      const commit = git(["rev-parse", "HEAD"]);
      const commitMsg = git(["log", "-1", "--format=%s"]);
      const commitDate = git(["log", "-1", "--format=%cI"]);
      const branch = git(["rev-parse", "--abbrev-ref", "HEAD"]);

      let pm2 = null;
      safe(() => {
        const raw = execFileSync("pm2", ["jlist"], { encoding: "utf8", timeout: 5000 });
        const list = JSON.parse(raw);
        const app = Array.isArray(list)
          ? list.find((p) => p && p.name === "yathrao")
          : null;
        if (app) {
          pm2 = {
            status: app.pm2_env?.status || app.status || "unknown",
            pid: app.pid,
            uptimeMs: app.pm2_env?.pm_uptime ? Date.now() - app.pm2_env.pm_uptime : null,
            restarts: app.pm2_env?.restart_time ?? null,
            memoryBytes: app.monit?.memory ?? null,
            cpu: app.monit?.cpu ?? null,
            execMode: app.pm2_env?.exec_mode || null,
          };
        }
        return true;
      }, null);

      let disk = null;
      safe(() => {
        const st = statfsSync("/");
        const total = st.blocks * st.bsize;
        const free = st.bfree * st.bsize;
        disk = { totalBytes: total, freeBytes: free, usedBytes: total - free };
        return true;
      }, null);

      res.json({
        host: {
          hostname: os.hostname(),
          platform: `${os.type()} ${os.release()}`,
          arch: os.arch(),
          nodeVersion: process.version,
          uptimeSeconds: Math.floor(os.uptime()),
        },
        cpu: {
          model: (os.cpus()[0] && os.cpus()[0].model) || "unknown",
          cores: os.cpus().length,
          load1: os.loadavg()[0],
          load5: os.loadavg()[1],
          load15: os.loadavg()[2],
        },
        memory: {
          totalBytes: os.totalmem(),
          freeBytes: os.freemem(),
          usedBytes: os.totalmem() - os.freemem(),
        },
        disk,
        process: {
          pid: process.pid,
          uptimeSeconds: Math.floor(process.uptime()),
          rssBytes: process.memoryUsage().rss,
          heapUsedBytes: process.memoryUsage().heapUsed,
          heapTotalBytes: process.memoryUsage().heapTotal,
        },
        deploy: {
          commit,
          commitMessage: commitMsg,
          commitDate,
          branch,
        },
        pm2,
        usage: await recentUsage(20),
        time: new Date().toISOString(),
      });
    }),
  );

  r.use((req, res) => {
    res.status(404).json({ error: "not_found", message: `No API route for ${req.method} ${req.path}` });
  });

  return r;
}

export function apiErrorHandler(err, _req, res, _next) {
  const status = err.status || (err instanceof ProviderError ? 502 : 500);
  const body = {
    error: err.code || "server_error",
    message: err.message || "Something went wrong.",
  };
  if (err.details) body.details = err.details;
  if (err instanceof ProviderError) {
    body.provider = err.provider;
    body.retryable = Boolean(err.retryable);
  }
  if (err.code === "not_configured") {
    body.setup = "See SETUP.md for the credentials this provider needs.";
  }
  if (status >= 500 && env.nodeEnv !== "test") console.error("[api]", err);
  res.status(status).json(body);
}
