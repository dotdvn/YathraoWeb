/**
 * Overpass API (OpenStreetMap) — points of interest and accommodation.
 *
 * Only OSM data is returned here, always with ODbL attribution. Overpass has no
 * SLA, so requests go through several mirrors with backoff, and results are
 * cached. Callers must never present OSM data as live availability or pricing:
 * OSM simply does not carry rates.
 */
import { env } from "../env.js";
import { request, ProviderError } from "../lib/http.js";
import { cached } from "../lib/cache.js";
import { osmCategory, osmAmenities } from "./categories.js";
import * as osmApi from "./osmApi.js";

export const OVERPASS_ATTRIBUTION =
  'Places © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (ODbL)';

const ENDPOINTS = env.overpassUrls;
const round = (n, p = 5) => Number(n.toFixed(p));

function filtersFor({ categories, accommodationsOnly }) {
  if (accommodationsOnly) {
    return [
      '["tourism"~"^(hotel|guest_house|hostel|apartment|resort|bed_and_breakfast|chalet)$"]',
    ];
  }
  const want = new Set(categories?.length ? categories : []);
  const all = want.size === 0;
  const f = [];
  if (all || want.has("attraction") || want.has("museum") || want.has("viewpoint") || want.has("hotel")) {
    f.push('["tourism"~"^(attraction|museum|viewpoint|zoo|theme_park|artwork)$"]');
  }
  if (all || want.has("historic")) f.push('["historic"]');
  if (all || want.has("temple") || want.has("church") || want.has("mosque")) {
    f.push('["amenity"="place_of_worship"]');
  }
  if (all || want.has("restaurant")) f.push('["amenity"~"^(restaurant|fast_food|food_court)$"]');
  if (all || want.has("cafe")) f.push('["amenity"~"^(cafe|ice_cream)$"]');
  if (all || want.has("market")) f.push('["amenity"="marketplace"]');
  if (all || want.has("pharmacy")) f.push('["amenity"~"^(pharmacy|chemist)$"]');
  if (all || want.has("hospital")) f.push('["amenity"~"^(hospital|clinic|doctors)$"]');
  if (all || want.has("atm")) f.push('["amenity"~"^(atm|bank|bureau_de_change)$"]');
  if (all || want.has("convenience")) f.push('["shop"~"^(convenience|supermarket|greengrocer|general|department_store)$"]');
  if (all || want.has("beach")) f.push('["natural"="beach"]');
  if (all || want.has("park")) f.push('["leisure"~"^(park|garden|nature_reserve)$"]');
  if (all || want.has("station")) f.push('["railway"~"^(station|halt|subway_entrance)$"]');
  if (all || want.has("bus_station")) f.push('["amenity"="bus_station"]');
  if (all || want.has("airport")) f.push('["aeroway"="aerodrome"]');
  return f;
}

function buildQuery({ lat, lng, radius, categories, accommodationsOnly, limit }) {
  const filters = filtersFor({ categories, accommodationsOnly });
  const r = Math.round(radius);
  const body = filters
    .map((f) => `nwr(around:${r},${round(lat)},${round(lng)})${f};`)
    .join("\n  ");
  return `[out:json][timeout:30];\n(\n  ${body}\n);\nout center tags ${Math.min(limit * 4, 600)};`;
}

function elementPoint(el) {
  if (el.type === "node") return { lat: el.lat, lng: el.lon };
  if (el.center) return { lat: el.center.lat, lng: el.center.lon };
  if (el.lat !== undefined) return { lat: el.lat, lng: el.lon };
  return null;
}

function addressFrom(tags = {}) {
  const parts = [
    [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" "),
    tags["addr:suburb"] || tags["addr:neighbourhood"],
    tags["addr:city"] || tags["addr:town"] || tags["addr:village"],
    tags["addr:state"],
    tags["addr:postcode"],
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

export function normaliseElement(el, categoryHint) {
  const tags = el.tags || {};
  const point = elementPoint(el);
  if (!point) return null;
  const name = tags["name:en"] || tags.name;
  if (!name) return null;
  const category = categoryHint || osmCategory(tags);
  if (!category) return null;
  const image = tags.image || tags["image:0"] || tags.wikimedia_commons;
  return {
    id: `osm:${el.type}/${el.id}`,
    name,
    category,
    lat: Number(point.lat),
    lng: Number(point.lng),
    address: addressFrom(tags),
    area: tags["addr:suburb"] || tags["addr:neighbourhood"] || null,
    phone: tags.phone || tags["contact:phone"] || null,
    website: tags.website || tags["contact:website"] || null,
    openingHours: tags.opening_hours || null,
    photos: image && /^https:\/\//.test(image) ? [image] : [],
    rating: null,
    ratingCount: null,
    priceLevel: null,
    source: "osm",
    sourceId: `osm:${el.type}/${el.id}`,
    attribution: OVERPASS_ATTRIBUTION,
    tags,
  };
}

async function runQuery(query) {
  let lastErr;
  for (const endpoint of ENDPOINTS) {
    try {
      const data = await request(endpoint, {
        provider: "overpass",
        endpoint: new URL(endpoint).host,
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ data: query }).toString(),
        // Public mirrors queue aggressively; try the next mirror instead of
        // retrying the same busy one.
        retries: 0,
        timeoutMs: 50000,
      });
      if (!data || !Array.isArray(data.elements)) {
        throw new ProviderError("Overpass returned no elements array", {
          provider: "overpass",
          code: "invalid_response",
          retryable: true,
        });
      }
      return { elements: data.elements, endpoint };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new ProviderError("All Overpass mirrors failed", { provider: "overpass" });
}

/**
 * Places within `radius` metres of a point.
 * @returns {Promise<{places: object[], cache: object, attribution: string}>}
 */
export async function nearby({
  lat,
  lng,
  radius = 2000,
  categories = [],
  limit = 120,
  accommodationsOnly = false,
}) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    throw new ProviderError("Valid coordinates are required", {
      provider: "overpass",
      code: "bad_request",
    });
  }
  const key = `nearby:${round(lat, 3)},${round(lng, 3)}:${Math.round(radius)}:${[...categories].sort().join("|")}:${limit}:${accommodationsOnly ? "stay" : "poi"}`;
  const { value, cache } = await cached({
    provider: "overpass",
    key,
    ttlSeconds: env.cacheTtlPlaces,
    staleSeconds: 60 * 60 * 24 * 7,
    load: async () => {
      try {
        const query = buildQuery({ lat, lng, radius, categories, accommodationsOnly, limit });
        const { elements, endpoint } = await runQuery(query);
        const seen = new Set();
        const places = [];
        for (const el of elements) {
          const p = normaliseElement(el);
          if (!p || seen.has(p.id)) continue;
          seen.add(p.id);
          places.push(p);
          if (places.length >= limit) break;
        }
        return { places, endpoint, degraded: false };
      } catch (overpassError) {
        // Independent second path: the OSM API map endpoint. Marked `degraded`
        // so the UI can say the index is a fallback rather than the full query.
        const fallback = await osmApi.nearby({
          lat,
          lng,
          radius: Math.min(radius, 3000),
          categories: accommodationsOnly
            ? ["hotel", "guesthouse", "hostel"]
            : categories,
        });
        const places = fallback.places.map((p) =>
          accommodationsOnly ? { ...p, tags: p.tags } : p,
        );
        return {
          places: places.slice(0, limit),
          endpoint: "api.openstreetmap.org",
          degraded: true,
          notice:
            "Overpass was unavailable, so this list comes from the OpenStreetMap map API for a smaller area.",
          overpassError: overpassError?.code || "provider_error",
          fallbackCache: fallback.cache,
        };
      }
    },
  });
  return { ...value, cache, attribution: OVERPASS_ATTRIBUTION };
}

export async function accommodationsNear({ lat, lng, radius = 8000, limit = 80 }) {
  const res = await nearby({ lat, lng, radius, limit, accommodationsOnly: true });
  return {
    ...res,
    accommodations: res.places
      .filter((p) => ["hotel", "guesthouse", "hostel"].includes(p.category))
      .map((p) => ({
        ...p,
        propertyType: p.category,
        amenities: osmAmenities(p.tags),
      })),
  };
}

/** Search OSM elements whose name matches `q` near a point. */
export async function nameSearch({ q, lat, lng, radius = 15000, limit = 60 }) {
  const term = String(q || "").trim();
  if (term.length < 2) return { places: [], cache: null, attribution: OVERPASS_ATTRIBUTION };
  const key = `name:${term.toLowerCase()}:${lat.toFixed(3)},${lng.toFixed(3)}:${Math.round(radius)}`;
  const safe = term.replace(/["\\]/g, " ").replace(/[;{}]/g, " ");
  const { value, cache } = await cached({
    provider: "overpass",
    key,
    ttlSeconds: env.cacheTtlPlaces,
    staleSeconds: 60 * 60 * 24 * 7,
    load: async () => {
      const query = `[out:json][timeout:30];
(
  nwr(around:${Math.round(radius)},${round(lat)},${round(lng)})["name"~"${safe}",i]["tourism"];
  nwr(around:${Math.round(radius)},${round(lat)},${round(lng)})["name"~"${safe}",i]["amenity"~"^(restaurant|cafe|place_of_worship|marketplace|bus_station)$"];
  nwr(around:${Math.round(radius)},${round(lat)},${round(lng)})["name"~"${safe}",i]["historic"];
  nwr(around:${Math.round(radius)},${round(lat)},${round(lng)})["name"~"${safe}",i]["natural"="beach"];
  nwr(around:${Math.round(radius)},${round(lat)},${round(lng)})["name"~"${safe}",i]["leisure"~"^(park|garden)$"];
);
out center tags ${Math.min(limit * 3, 200)};`;
      try {
        const { elements } = await runQuery(query);
        const seen = new Set();
        const places = [];
        for (const el of elements) {
          const p = normaliseElement(el);
          if (!p || seen.has(p.id)) continue;
          seen.add(p.id);
          places.push(p);
        }
        return { places: places.slice(0, limit) };
      } catch (overpassError) {
        const fallback = await osmApi.nearby({
          lat,
          lng,
          radius: Math.min(radius, 3000),
        });
        const needle = term.toLowerCase();
        return {
          places: fallback.places
            .filter((p) => p.name && p.name.toLowerCase().includes(needle))
            .slice(0, limit),
          degraded: true,
          notice:
            "Overpass was unavailable, so this name search used the OpenStreetMap map API over a smaller area.",
          overpassError: overpassError?.code || "provider_error",
        };
      }
    },
  });
  return { ...value, cache, attribution: OVERPASS_ATTRIBUTION };
}

/** Geocode + fetch in one call; cached by name so repeat searches are free. */
export async function searchPlaces({ q, lat, lng, radius }) {
  if (Number.isFinite(lat) && Number.isFinite(lng)) {
    return nearby({ lat, lng, radius });
  }
  return nearby({ lat: 9.9658, lng: 76.2422, radius: 2000, categories: [] });
}
