/** Destination + place discovery, provider agnostic, Firestore-backed. */
import { env } from "../env.js";
import * as nominatim from "../providers/nominatim.js";
import * as overpass from "../providers/overpass.js";
import * as google from "../providers/google.js";
import { ProviderError } from "../lib/http.js";
import { CATEGORIES } from "../providers/categories.js";
import { adminDb } from "../lib/firebase.js";
import { encodeGeohash } from "../lib/geohash.js";

/** Recently seen places, so a detail request does not repeat a provider call. */
const placeIndex = new Map();
const MAX_INDEX = 4000;
const recentlyPersisted = new Map();
const PERSIST_INTERVAL_MS = 10 * 60 * 1000;

export const sanitizeId = (value) =>
  String(value || "")
    .replace(/[^\w.:-]/g, "_")
    .slice(0, 400);

export const placeIdFor = (place) =>
  sanitizeId(place?.id || `${place?.source || "osm"}:${place?.sourceId || ""}`);

function remember(place) {
  const id = placeIdFor(place);
  if (!id) return;
  placeIndex.set(id, place);
  if (place.id) placeIndex.set(String(place.id), place);
  if (placeIndex.size > MAX_INDEX) {
    const drop = placeIndex.size - MAX_INDEX;
    let i = 0;
    for (const key of placeIndex.keys()) {
      placeIndex.delete(key);
      if (++i >= drop) break;
    }
  }
}

export const haversine = (aLat, aLng, bLat, bLng) => {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(bLat - aLat);
  const dLng = toRad(bLng - aLng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(aLat)) * Math.cos(toRad(bLat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(s))));
};

/** Destination catalog lookup (public collection, seeded with scripts/seed-firebase.mjs). */
async function catalogDestinations(term, limit) {
  const db = adminDb();
  if (!db) return [];
  const q = String(term || "").trim().toLowerCase();
  if (q.length < 2) return [];
  try {
    const snap = await db
      .collection("destinations")
      .where("nameLower", ">=", q)
      .where("nameLower", "<=", `${q}\uffff`)
      .limit(Math.min(limit * 2, 20))
      .get();
    return snap.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  } catch {
    return [];
  }
}

/**
 * Destination lookup for the search box and the discovery page. Catalog
 * entries come first (no provider quota), then OpenStreetMap (or Google Places
 * when explicitly configured). Every entry carries lat/lng.
 */
export async function searchDestinations(query, { limit = 8 } = {}) {
  const q = String(query || "").trim();
  if (q.length < 2) return { suggestions: [], provider: env.placesProvider };

  if (env.placesProvider === "google" && google.googleConfigured()) {
    const { places } = await google.textSearch({ q, limit: Math.min(Math.max(limit, 1), 20) });
    return {
      suggestions: places.slice(0, limit).map((p) => ({
        name: p.name,
        secondary: p.address || "",
        lat: p.lat,
        lng: p.lng,
        provider: "google",
        placeId: String(p.sourceId).replace(/^google:/, ""),
        sourceId: p.sourceId,
        type: p.category,
      })),
      provider: "google",
      attribution: "Powered by Google",
    };
  }

  const [catalog, providers] = await Promise.all([
    catalogDestinations(q, limit),
    autocomplete(q, { limit }).catch(() => ({ suggestions: [] })),
  ]);

  const seen = new Set();
  const suggestions = [];
  for (const item of [
    ...catalog.map((d) => ({
      name: d.name,
      secondary: [d.state, d.country].filter(Boolean).join(", "),
      lat: d.lat,
      lng: d.lng,
      type: d.category || "destination",
      provider: "catalog",
      sourceId: d.sourceId || d.id,
      id: d.id,
    })),
    ...(providers.suggestions || []),
  ]) {
    const key = `${String(item.name).toLowerCase()}|${Math.round(item.lat * 100)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    suggestions.push(item);
    if (suggestions.length >= limit) break;
  }

  return {
    suggestions,
    provider: suggestions.some((s) => s.provider !== "catalog") ? "osm" : "catalog",
    attribution: providers.attribution || nominatim.NOMINATIM_ATTRIBUTION,
  };
}

const normaliseName = (s) =>
  String(s || "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Collapse duplicate OSM nodes/ways for the same physical place. */
export function dedupePlaces(places) {
  const out = [];
  const byName = new Map();
  for (const p of places) {
    const key = normaliseName(p.name);
    const prev = byName.get(key);
    if (prev && haversine(prev.lat, prev.lng, p.lat, p.lng) < 120) continue;
    if (prev === undefined || !key) {
      byName.set(key, p);
      out.push(p);
    } else {
      byName.set(key, p);
      const i = out.findIndex((x) => x === prev);
      if (i >= 0) out[i] = p;
      else out.push(p);
    }
  }
  return out;
}

/**
 * Persist places to the public catalog. Best effort and throttled: provider
 * terms are respected (OSM with attribution) and a failing write never breaks a
 * search response.
 */
export async function persistPlaces(places) {
  const db = adminDb();
  if (!db || !places.length) return;
  const at = Date.now();
  const writes = [];
  for (const place of places) {
    if (!place?.name || !Number.isFinite(Number(place.lat)) || !Number.isFinite(Number(place.lng))) {
      continue;
    }
    const id = placeIdFor(place);
    if (recentlyPersisted.get(id) && at - recentlyPersisted.get(id) < PERSIST_INTERVAL_MS) continue;
    recentlyPersisted.set(id, at);
    writes.push(
      db
        .collection("places")
        .doc(id)
        .set(
          {
            name: String(place.name).slice(0, 200),
            nameLower: String(place.name).toLowerCase().slice(0, 200),
            category: place.category || null,
            area: place.area || null,
            lat: Number(place.lat),
            lng: Number(place.lng),
            geohash: encodeGeohash(Number(place.lat), Number(place.lng), 9),
            address: place.address || null,
            rating: place.rating ?? null,
            ratingCount: place.ratingCount ?? null,
            priceLevel: place.priceLevel ?? null,
            website: place.website || null,
            phone: place.phone || null,
            photos: place.photos || [],
            source: place.source || "osm",
            sourceId: place.sourceId || null,
            attribution: place.attribution || overpass.OVERPASS_ATTRIBUTION,
            fetchedAt: new Date(at).toISOString(),
            updatedAt: new Date(at).toISOString(),
          },
          { merge: true },
        ),
    );
  }
  await Promise.allSettled(writes);
}

/** Destination rows no longer need a database; keep the same return shape. */
export async function upsertDestination(d) {
  const id = sanitizeId(`${d.source || "osm"}:${d.sourceId || d.name}`);
  const shaped = {
    ...d,
    id,
    name: d.name,
    state: d.state || null,
    country: d.country || "India",
    lat: d.lat,
    lng: d.lng,
    source: d.source || "osm",
    sourceId: d.sourceId || id,
  };

  const db = adminDb();
  if (db) {
    db.collection("destinations")
      .doc(id)
      .set(
        {
          name: shaped.name,
          nameLower: String(shaped.name).toLowerCase(),
          state: shaped.state,
          country: shaped.country,
          lat: Number(shaped.lat),
          lng: Number(shaped.lng),
          geohash: encodeGeohash(Number(shaped.lat), Number(shaped.lng), 9),
          category: shaped.type || shaped.category || "destination",
          source: shaped.source,
          sourceId: shaped.sourceId,
          attribution: shaped.attribution || nominatim.NOMINATIM_ATTRIBUTION,
          updatedAt: new Date().toISOString(),
        },
        { merge: true },
      )
      .catch(() => {});
  }
  return shaped;
}

/** Resolve free text to a destination (city, town, village, neighbourhood, landmark). */
export async function resolveDestination(query, { limit = 6 } = {}) {
  const q = String(query || "").trim();
  if (!q) return { destination: null, alternatives: [], cache: null };
  const { results, cache } = await nominatim.search(q, { limit: Math.max(limit, 6) });
  if (!results.length) return { destination: null, alternatives: [], cache };
  const scored = [...results].sort((a, b) => {
    const rank = (p) =>
      (/city|town|village|administrative|suburb|neighbourhood|municipality/.test(p.type) ? 0 : 1) +
      (p.countryCode === "in" ? 0 : 2);
    return rank(a) - rank(b) || (b.importance || 0) - (a.importance || 0);
  });
  const chosen = scored[0];
  const destination = await upsertDestination(chosen);
  return {
    destination: { ...chosen, id: destination.id },
    alternatives: scored.slice(1, limit),
    cache,
  };
}

export async function autocomplete(query, { limit = 8 } = {}) {
  const q = String(query || "").trim();
  if (q.length < 2) return { suggestions: [], provider: "osm" };
  if (env.placesProvider === "google" && google.googleConfigured()) {
    const { suggestions } = await google.autocomplete(q, { limit });
    return {
      suggestions: suggestions.map((s) => ({
        name: s.name,
        secondary: s.secondary,
        provider: "google",
        placeId: s.placeId,
      })),
      provider: "google",
      attribution: "Powered by Google",
    };
  }
  const { results } = await nominatim.search(q, { limit });
  return {
    suggestions: results.map((r) => ({
      name: r.name,
      secondary: [r.area, r.state, r.country].filter(Boolean).join(", "),
      lat: r.lat,
      lng: r.lng,
      type: r.type,
      provider: "osm",
      sourceId: r.sourceId,
    })),
    provider: "osm",
    attribution: nominatim.NOMINATIM_ATTRIBUTION,
  };
}

/** Places near a point, optionally filtered by a text query. */
export async function searchPlaces({ q, lat, lng, radius = 2500, categories = [], limit = 80 }) {
  const useGoogle = env.placesProvider === "google";
  if (useGoogle) {
    if (!google.googleConfigured()) {
      throw new ProviderError(
        "PLACES_PROVIDER=google but GOOGLE_PLACES_API_KEY is missing. Set the key or use PLACES_PROVIDER=osm.",
        { provider: "google-places", code: "not_configured" },
      );
    }
    const res = q
      ? await google.textSearch({ q, lat, lng, radius: Math.max(radius, 5000), limit: 20 })
      : await google.nearbyPlaces({ lat, lng, radius, categories, limit: 20 });
    res.places.forEach(remember);
    await persistPlaces(res.places);
    return {
      places: res.places,
      meta: {
        provider: "google",
        attribution: res.attribution,
        cache: res.cache,
        count: res.places.length,
        centre: { lat, lng },
        radius,
        categories: CATEGORIES,
      },
    };
  }

  let centre = { lat, lng };
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    if (!q) {
      throw new ProviderError("Provide a location or a search term", {
        provider: "api",
        code: "bad_request",
      });
    }
    const resolved = await resolveDestination(q);
    if (!resolved.destination) {
      return {
        places: [],
        meta: {
          provider: "osm",
          count: 0,
          centre: null,
          radius,
          attribution: overpass.OVERPASS_ATTRIBUTION,
        },
      };
    }
    centre = { lat: resolved.destination.lat, lng: resolved.destination.lng };
  }

  const res = q
    ? await overpass.nameSearch({
        q,
        lat: centre.lat,
        lng: centre.lng,
        radius: Math.max(radius, 3000),
        limit,
      })
    : await overpass.nearby({ lat: centre.lat, lng: centre.lng, radius, categories, limit });

  const places = dedupePlaces(res.places).map((p) => ({
    ...p,
    distanceM: haversine(centre.lat, centre.lng, p.lat, p.lng),
  }));
  places.forEach(remember);
  await persistPlaces(places);
  return {
    places,
    meta: {
      provider: "osm",
      attribution: overpass.OVERPASS_ATTRIBUTION,
      cache: res.cache,
      count: places.length,
      centre,
      radius,
      degraded: Boolean(res.degraded),
      notice: res.notice || null,
      categories: CATEGORIES,
    },
  };
}

async function catalogPlace(id) {
  const db = adminDb();
  if (!db) return null;
  try {
    const snap = await db.collection("places").doc(sanitizeId(id)).get();
    return snap.exists ? { id: snap.id, ...snap.data() } : null;
  } catch {
    return null;
  }
}

export async function placeDetails(id) {
  const key = String(id || "");
  const cached = placeIndex.get(key) || placeIndex.get(sanitizeId(key));
  if (cached) {
    if (cached.source === "google" && env.placesProvider === "google" && google.googleConfigured()) {
      const { place } = await google.placeDetails(cached.sourceId);
      return place;
    }
    return cached;
  }

  const doc = await catalogPlace(key);
  if (!doc) return null;
  return {
    id: doc.id,
    name: doc.name,
    category: doc.category,
    area: doc.area,
    lat: doc.lat,
    lng: doc.lng,
    address: doc.address,
    rating: doc.rating,
    ratingCount: doc.ratingCount,
    priceLevel: doc.priceLevel,
    openingHours: doc.openingHours || null,
    website: doc.website,
    phone: doc.phone,
    photos: doc.photos || [],
    source: doc.source,
    sourceId: doc.sourceId,
    attribution: doc.attribution,
    updatedAt: doc.updatedAt,
  };
}

/** Rich "what surrounds this point" payload used by the hotel intelligence panel. */
export async function aroundPoint({ lat, lng, radius = 5000, excludeId }) {
  const res = await overpass.nearby({
    lat,
    lng,
    radius,
    categories: [
      "attraction",
      "museum",
      "historic",
      "restaurant",
      "cafe",
      "station",
      "bus_station",
      "airport",
      "metro",
      "beach",
      "park",
    ],
    limit: 300,
  });
  const places = dedupePlaces(res.places)
    .map((p) => ({ ...p, distanceM: haversine(lat, lng, p.lat, p.lng) }))
    .filter((p) => p.id !== excludeId)
    .sort((a, b) => a.distanceM - b.distanceM);

  const within = (m, list) => list.filter((p) => p.distanceM <= m);
  const attractions = places.filter((p) =>
    [
      "attraction",
      "museum",
      "historic",
      "beach",
      "park",
      "viewpoint",
      "temple",
      "church",
      "mosque",
    ].includes(p.category),
  );
  const restaurants = places.filter((p) => ["restaurant", "cafe"].includes(p.category));
  const transport = places.filter((p) =>
    ["station", "bus_station", "airport", "metro"].includes(p.category),
  );

  return {
    centre: { lat, lng },
    radius,
    counts: {
      attractions1km: within(1000, attractions).length,
      attractions3km: within(3000, attractions).length,
      attractions5km: within(5000, attractions).length,
      restaurants1km: within(1000, restaurants).length,
      transport1km: within(1000, transport).length,
      transport3km: within(3000, transport).length,
    },
    nearest: {
      attraction: attractions[0] || null,
      restaurant: restaurants[0] || null,
      transport: transport[0] || null,
    },
    topAttractions: attractions.slice(0, 8),
    restaurants: restaurants.slice(0, 8),
    transport: transport.slice(0, 6),
    places,
    attribution: overpass.OVERPASS_ATTRIBUTION,
    cache: res.cache,
  };
}
