/**
 * Nominatim (OpenStreetMap) geocoding.
 * Usage policy: max 1 request/second, identifying User-Agent, attribution.
 * Requests are serialised across the process and responses cached for a week,
 * so normal browsing never bursts this endpoint.
 */
import { env } from "../env.js";
import { request } from "../lib/http.js";
import { cached } from "../lib/cache.js";

const ATTRIBUTION = "Geocoding © OpenStreetMap contributors (ODbL)";

let chain = Promise.resolve();
let lastCall = 0;

function serialised(fn) {
  const run = chain.then(async () => {
    const wait = Math.max(0, 1100 - (Date.now() - lastCall));
    if (wait) await new Promise((r) => setTimeout(r, wait));
    lastCall = Date.now();
    return fn();
  });
  chain = run.catch(() => {});
  return run;
}

function normalise(item) {
  const a = item.address || {};
  const state = a.state || a.region || a.state_district;
  const locality = a.city || a.town || a.village || a.municipality || a.county;
  return {
    id: `osm:${item.osm_type}/${item.osm_id}`,
    name: item.name || item.display_name?.split(",")[0] || "Unnamed place",
    displayName: item.display_name,
    category: item.category,
    type: item.type,
    placeRank: item.place_rank,
    importance: item.importance,
    lat: Number(item.lat),
    lng: Number(item.lon),
    address: item.display_name,
    state,
    country: a.country || "India",
    countryCode: a.country_code || "in",
    area: a.suburb || a.neighbourhood || a.city_district || a.county,
    bbox: item.boundingbox?.map(Number) || null,
    source: "osm",
    sourceId: `osm:${item.osm_type}/${item.osm_id}`,
    attribution: ATTRIBUTION,
  };
}

/** Search any Indian place: city, town, village, neighbourhood, landmark. */
export async function search(query, { limit = 8, country = "in", viewbox } = {}) {
  const q = String(query || "").trim();
  if (q.length < 2) return { results: [], cache: null, attribution: ATTRIBUTION };

  const key = `search:${country}:${q.toLowerCase()}:${limit}:${viewbox || ""}`;
  const { value, cache } = await cached({
    provider: "nominatim",
    key,
    ttlSeconds: env.cacheTtlGeocode,
    staleSeconds: 60 * 60 * 24 * 30,
    load: async () => {
      const params = new URLSearchParams({
        q,
        format: "jsonv2",
        addressdetails: "1",
        namedetails: "1",
        extratags: "1",
        limit: String(limit),
        countrycodes: country,
        "accept-language": "en",
      });
      if (viewbox) {
        params.set("viewbox", viewbox);
        params.set("bounded", "0");
      }
      const data = await serialised(() =>
        request(`${env.nominatimUrl}/search?${params}`, {
          provider: "nominatim",
          endpoint: "search",
          ratePerMinute: 55,
          retries: 2,
        }),
      );
      if (!Array.isArray(data)) return { results: [] };
      return { results: data.map(normalise).filter((p) => Number.isFinite(p.lat)) };
    },
  });
  return { ...value, cache };
}

export async function reverse(lat, lng) {
  const key = `reverse:${lat.toFixed(4)},${lng.toFixed(4)}`;
  const { value, cache } = await cached({
    provider: "nominatim",
    key,
    ttlSeconds: env.cacheTtlGeocode,
    staleSeconds: 60 * 60 * 24 * 30,
    load: async () => {
      const params = new URLSearchParams({
        lat: String(lat),
        lon: String(lng),
        format: "jsonv2",
        addressdetails: "1",
        zoom: "16",
        "accept-language": "en",
      });
      const data = await serialised(() =>
        request(`${env.nominatimUrl}/reverse?${params}`, {
          provider: "nominatim",
          endpoint: "reverse",
          ratePerMinute: 55,
        }),
      );
      const a = data.address || {};
      return {
        name: data.name || data.display_name?.split(",")[0],
        displayName: data.display_name,
        area: a.suburb || a.neighbourhood || a.city_district,
        city: a.city || a.town || a.village,
        state: a.state,
        postcode: a.postcode,
        country: a.country,
        attribution: ATTRIBUTION,
      };
    },
  });
  return { ...value, cache };
}

export { ATTRIBUTION as NOMINATIM_ATTRIBUTION };
