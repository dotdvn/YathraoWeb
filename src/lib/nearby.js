/**
 * Live nearby discovery through the Yathrao API gateway.
 *
 * The gateway owns the OpenStreetMap / Overpass credentials and caching, so the
 * browser only asks for a point and radius. Requests are cached per point so
 * selecting the same attraction twice does not spend provider quota. Failures
 * are silent: curated discovery still works offline.
 */
import { haversineKm } from "./format.js";
import { apiGet } from "./api.js";
import { zoneForPlace } from "../data/zones.js";

const cache = new Map();
const MAX_CACHE = 200;

const CATEGORIES = [
  "attraction",
  "museum",
  "historic",
  "temple",
  "church",
  "viewpoint",
  "park",
  "beach",
  "market",
  "pharmacy",
  "hospital",
  "atm",
  "convenience",
  "cafe",
  "restaurant",
  "hotel",
  "guesthouse",
  "hostel",
];

function walkMinutesFor(km) {
  return Math.max(2, Math.round(km * 12 + 2));
}

/**
 * OSM names occasionally carry HTML entities (for example "Cooking &amp; Home
 * Stay"). Render them as text rather than showing the raw entity.
 */
function decodeEntities(value) {
  if (typeof value !== "string") return value;
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

/** Fetch live OSM places around a point. Never throws. */
export async function fetchLiveNearby(
  seed,
  { radius = 2000, limit = 30, signal } = {},
) {
  if (!seed || seed.lat == null || seed.lng == null) return { places: [], attribution: null };
  const key = `${Number(seed.lat).toFixed(4)},${Number(seed.lng).toFixed(4)},${radius},${limit}`;
  if (cache.has(key)) return cache.get(key);
  try {
    const res = await apiGet(
      "/places/nearby",
      {
        lat: seed.lat,
        lng: seed.lng,
        radius,
        categories: CATEGORIES.join(","),
        limit,
      },
      signal,
    );
    const out = {
      places: Array.isArray(res?.places) ? res.places : [],
      attribution: res?.meta?.attribution || null,
    };
    cache.set(key, out);
    if (cache.size > MAX_CACHE) cache.delete(cache.keys().next().value);
    return out;
  } catch {
    return { places: [], attribution: null };
  }
}

/** Turn a live OSM record into the same card shape the curated engine uses. */
export function livePlaceToCard(place, seed, zone = null) {
  if (!place || place.lat == null || place.lng == null) return null;
  const km = haversineKm(seed, place);
  const distanceM = Math.round(km * 1000);
  const walkMins = walkMinutesFor(km);
  const pZone = zoneForPlace(place);
  const zoneMatch = zone
    ? String(zone.id || "").startsWith("zone-")
      ? place.destination === zone.destination
      : pZone?.id === zone.id
    : true;
  const isFood = place.category === "restaurant" || place.category === "cafe";
  const tags = place.tags || {};
  const cuisine = tags.cuisine
    ? String(tags.cuisine)
        .split(";")
        .map((value) => value.trim())
        .filter(Boolean)
        .slice(0, 4)
    : [];
  const diet = [];
  if (tags["diet:vegetarian"] === "yes") diet.push("vegetarian");
  if (tags["diet:vegan"] === "yes") diet.push("vegan");
  if (tags["diet:non-vegetarian"] === "yes" || tags["diet:meat"] === "yes") diet.push("non-vegetarian");
  if (tags["diet:jain"] === "yes") diet.push("jain-friendly");
  return {
    ...place,
    name: decodeEntities(place.name),
    address: decodeEntities(place.address) || null,
    kind: isFood ? "food" : "live",
    tier: isFood ? "food" : "short",
    distanceM,
    walkKm: Math.round(km * 100) / 100,
    walkMins,
    visitMins: isFood ? 40 : 45,
    zoneId: pZone?.id || null,
    zoneName: pZone?.name || null,
    zoneMatch,
    score: 0,
    source: "osm",
    cuisine,
    diet,
    priceRange: null,
    foodTypes: place.category === "cafe" ? ["coffee"] : [],
    atmosphere: [],
    detailsStatus: "osm",
    mealSlots: isFood ? ["breakfast", "lunch", "snack", "dinner"] : [],
    rating: null,
    reviewCount: null,
    openStatus: place.openingHours ? "osm-hours" : "unverified",
    why: `${walkMins} min walk (${distanceM} m) from this stop · live OpenStreetMap place${
      zoneMatch ? "" : " · outside the day's zone, review before adding"
    }`,
  };
}

/** Merge curated and live cards, newest live first, without duplicates. */
export function mergeNearbyCards(curated = [], live = []) {
  const seen = new Set();
  const out = [];
  for (const card of [...live, ...curated]) {
    if (!card?.id || seen.has(card.id)) continue;
    seen.add(card.id);
    out.push(card);
  }
  return out;
}

/** Shape a live OSM accommodation row for the Stays Nearby cards. */
export function liveStayToCard(place, seed, zone = null) {
  if (!place || place.lat == null || place.lng == null) return null;
  const km = haversineKm(seed, place);
  const tags = place.tags || {};
  const amenities = [];
  if (tags.air_conditioning === "yes" || tags["rooms:air_conditioning"] === "yes") amenities.push("AC");
  if (tags["toilets:access"] === "yes") amenities.push("Attached bathroom");
  if (tags.internet_access === "yes" || tags.internet_access === "wlan") amenities.push("Wi-Fi");
  if (tags.parking === "yes") amenities.push("Parking");
  const pZone = zoneForPlace(place);
  const zoneMatch = zone
    ? String(zone.id || "").startsWith("zone-")
      ? place.destination === zone.destination
      : pZone?.id === zone.id
    : true;
  return {
    ...place,
    name: decodeEntities(place.name),
    address: decodeEntities(place.address) || null,
    kind: "stay",
    source: "osm",
    distanceM: Math.round(km * 1000),
    walkKm: Math.round(km * 100) / 100,
    walkMins: walkMinutesFor(km),
    driveMins: Math.max(2, Math.round(km * 2.5 + 4)),
    pricePerNight: null,
    priceStatus: null,
    amenities,
    ac: amenities.includes("AC"),
    attachedBathroom: amenities.includes("Attached bathroom"),
    rating: null,
    reviews: null,
    bookingUrl: place.website || null,
    photos: place.photos || [],
    zoneId: pZone?.id || null,
    zoneName: pZone?.name || null,
    zoneMatch,
    why: `${walkMinutesFor(km)} min walk (${Math.round(km * 1000)} m) from this stop · live OpenStreetMap listing · price and availability need the booking provider`,
  };
}
