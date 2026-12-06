/**
 * OpenStreetMap API 0.6 fallback.
 *
 * Overpass mirrors are frequently saturated. The OSM map endpoint returns the
 * raw elements for a small bounding box, which is enough for nearby discovery.
 * Requests are small (a 1–3 km box), identified with a User-Agent, and cached;
 * this is not a bulk downloader.
 */
import { env } from "../env.js";
import { request } from "../lib/http.js";
import { cached } from "../lib/cache.js";
import { osmCategory } from "./categories.js";

const BASE = env.osmApiUrl;
export const OSM_API_ATTRIBUTION =
  'Places © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors (ODbL)';

const attr = (s, name) => {
  const m = new RegExp(`${name}="([^"]*)"`).exec(s);
  return m ? m[1] : null;
};

function tagsFrom(body) {
  const tags = {};
  const re = /<tag\s+k="([^"]*)"\s+v="([^"]*)"\s*\/>/g;
  let m;
  while ((m = re.exec(body))) tags[m[1]] = m[2];
  return tags;
}

/** Minimal XML reader for the handful of elements we need. */
export function parseOsmXml(xml) {
  const nodes = new Map();
  const elements = [];

  const nodeRe = /<node\b([^>]*?)(?:\/>|>([\s\S]*?)<\/node>)/g;
  let m;
  while ((m = nodeRe.exec(xml))) {
    const head = m[1];
    const body = m[2] || "";
    const id = attr(head, "id");
    if (!id) continue;
    const lat = Number(attr(head, "lat"));
    const lon = Number(attr(head, "lon"));
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const tags = tagsFrom(body);
    nodes.set(id, { lat, lon });
    if (Object.keys(tags).length) {
      elements.push({ type: "node", id: Number(id), lat, lon, tags });
    }
  }

  const wayRe = /<way\b([^>]*?)>([\s\S]*?)<\/way>/g;
  while ((m = wayRe.exec(xml))) {
    const id = attr(m[1], "id");
    const body = m[2] || "";
    const tags = tagsFrom(body);
    if (!id || !Object.keys(tags).length) continue;
    const refs = [...body.matchAll(/<nd\s+ref="(\d+)"/g)].map((x) => x[1]);
    const points = refs.map((r) => nodes.get(r)).filter(Boolean);
    if (!points.length) continue;
    const lat = points.reduce((s, p) => s + p.lat, 0) / points.length;
    const lng = points.reduce((s, p) => s + p.lon, 0) / points.length;
    elements.push({ type: "way", id: Number(id), center: { lat, lon: lng }, tags });
  }

  return elements;
}

/**
 * Elements inside a box around a point. Way centroids are approximated from
 * their member nodes, which is accurate enough for "what is around here".
 */
export async function nearby({ lat, lng, radius = 1500, categories = [] }) {
  const r = Math.min(Math.max(radius, 300), 2000);
  const dLat = r / 111320;
  const dLng = r / (111320 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const bbox = [
    (lng - dLng).toFixed(6),
    (lat - dLat).toFixed(6),
    (lng + dLng).toFixed(6),
    (lat + dLat).toFixed(6),
  ].join(",");

  const key = `bbox:${bbox}:${[...categories].sort().join("|")}`;
  const { value, cache } = await cached({
    provider: "osm-api",
    key,
    ttlSeconds: Math.max(env.cacheTtlPlaces, 3600),
    staleSeconds: 60 * 60 * 24 * 14,
    load: async () => {
      const xml = await request(`${BASE}?bbox=${bbox}`, {
        provider: "osm-api",
        endpoint: "map-bbox",
        expect: "text",
        timeoutMs: 30000,
        retries: 1,
      });
      const elements = parseOsmXml(xml);
      return { elements, bbox };
    },
  });

  const wanted = new Set(categories || []);
  const places = [];
  for (const el of value.elements) {
    const category = osmCategory(el.tags);
    if (!category) continue;
    if (wanted.size && !wanted.has(category)) continue;
    const p = el.center || el;
    const name = el.tags["name:en"] || el.tags.name;
    if (!name) continue;
    places.push({
      id: `osm:${el.type}/${el.id}`,
      name,
      category,
      lat: p.lat,
      lng: p.lon ?? p.lng,
      address: null,
      area: el.tags["addr:suburb"] || null,
      phone: el.tags.phone || null,
      website: el.tags.website || null,
      openingHours: el.tags.opening_hours || null,
      photos: [],
      rating: null,
      ratingCount: null,
      priceLevel: null,
      source: "osm",
      sourceId: `osm:${el.type}/${el.id}`,
      attribution: OSM_API_ATTRIBUTION,
      tags: el.tags,
    });
  }
  return { places, cache, attribution: OSM_API_ATTRIBUTION, elements: value.elements.length };
}
