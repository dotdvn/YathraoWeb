/**
 * Hotel location intelligence and area comparison.
 *
 * Every number here is measured (haversine distances over real OSM features or
 * actual offers). The score is a fixed, published weighting so a traveller can
 * see why one area ranks higher. No safety, "vibe" or quality claims are
 * inferred.
 */
import * as nominatim from "../providers/nominatim.js";
import * as overpass from "../providers/overpass.js";
import { haversine, resolveDestination, aroundPoint, dedupePlaces } from "./places.js";
import { getHotelRow, ratesNear } from "./accommodations.js";
import { ProviderError } from "../lib/http.js";

export const SCORE_WEIGHTS = [
  { key: "attractions1km", label: "Attractions within 1 km", max: 35, cap: 8 },
  { key: "restaurants1km", label: "Restaurants and cafés within 1 km", max: 20, cap: 12 },
  { key: "transport1km", label: "Rail, metro or bus stops within 1 km", max: 20, cap: 4 },
  { key: "stays2km", label: "Bookable stays within 2 km", max: 15, cap: 15 },
  { key: "centrality", label: "Distance from the destination centre", max: 10, cap: 3000 },
];

const ATTRACTION_CATEGORIES = new Set([
  "attraction",
  "museum",
  "historic",
  "beach",
  "park",
  "viewpoint",
  "temple",
  "church",
  "mosque",
]);

export function convenienceScore({ counts, distanceToCentreM }) {
  const ratio = (value, cap) => Math.min(Math.max(Number(value) || 0, 0) / cap, 1);
  const breakdown = [
    {
      ...SCORE_WEIGHTS[0],
      measured: counts.attractions1km ?? 0,
      points: Math.round(ratio(counts.attractions1km, 8) * 35),
    },
    {
      ...SCORE_WEIGHTS[1],
      measured: counts.restaurants1km ?? 0,
      points: Math.round(ratio(counts.restaurants1km, 12) * 20),
    },
    {
      ...SCORE_WEIGHTS[2],
      measured: counts.transport1km ?? 0,
      points: Math.round(ratio(counts.transport1km, 4) * 20),
    },
    {
      ...SCORE_WEIGHTS[3],
      measured: counts.stays2km ?? 0,
      points: Math.round(ratio(counts.stays2km, 15) * 15),
    },
    {
      ...SCORE_WEIGHTS[4],
      measured: Math.round(distanceToCentreM ?? 0),
      points: Math.round(Math.max(0, 1 - (distanceToCentreM ?? 0) / 3000) * 10),
    },
  ];
  return {
    score: breakdown.reduce((sum, b) => sum + b.points, 0),
    breakdown,
    method:
      "Score out of 100: attractions within 1 km (35), restaurants/cafés within 1 km (20), rail/metro/bus stops within 1 km (20), bookable stays within 2 km (15), and closeness to the destination centre (10). Measured from OpenStreetMap features and published rates; it says nothing about safety, noise or how much you will enjoy an area.",
  };
}

async function stayCountNear(lat, lng, radiusM) {
  try {
    const res = await overpass.accommodationsNear({ lat, lng, radius: radiusM, limit: 120 });
    return res.accommodations.length;
  } catch {
    return null;
  }
}

async function areaSnapshot({ name, lat, lng, centre, state }) {
  const distanceToCentreM = haversine(centre.lat, centre.lng, lat, lng);
  const res = await overpass.nearby({
    lat,
    lng,
    radius: 3000,
    categories: [
      "attraction",
      "museum",
      "historic",
      "beach",
      "park",
      "viewpoint",
      "temple",
      "church",
      "mosque",
      "restaurant",
      "cafe",
      "station",
      "bus_station",
      "metro",
    ],
    limit: 300,
  });
  const places = dedupePlaces(res.places)
    .map((p) => ({ ...p, distanceM: haversine(lat, lng, p.lat, p.lng) }))
    .sort((a, b) => a.distanceM - b.distanceM);

  const attractions = places.filter((p) => ATTRACTION_CATEGORIES.has(p.category));
  const restaurants = places.filter((p) => ["restaurant", "cafe"].includes(p.category));
  const transport = places.filter((p) =>
    ["station", "bus_station", "metro", "airport"].includes(p.category),
  );
  const within = (list, m) => list.filter((p) => p.distanceM <= m).length;
  const stays2km = await stayCountNear(lat, lng, 2000);

  const counts = {
    attractions1km: within(attractions, 1000),
    attractions3km: within(attractions, 3000),
    restaurants1km: within(restaurants, 1000),
    transport1km: within(transport, 1000),
    stays2km,
  };
  const score = convenienceScore({ counts, distanceToCentreM });

  return {
    name,
    lat,
    lng,
    state: state || null,
    distanceToCentreKm: Math.round(distanceToCentreM / 100) / 10,
    counts,
    score: score.score,
    breakdown: score.breakdown,
    nearest: {
      attraction: attractions[0] ? { name: attractions[0].name, distanceM: attractions[0].distanceM } : null,
      restaurant: restaurants[0] ? { name: restaurants[0].name, distanceM: restaurants[0].distanceM } : null,
      transport: transport[0] ? { name: transport[0].name, distanceM: transport[0].distanceM } : null,
    },
    topAttractions: attractions.slice(0, 5).map((p) => ({
      name: p.name,
      category: p.category,
      distanceM: p.distanceM,
    })),
    attribution: overpass.OVERPASS_ATTRIBUTION,
    cache: res.cache,
  };
}

async function averageRateNear(lat, lng, radiusM, nights) {
  const rows = await ratesNear(lat, lng, radiusM);
  const known = rows
    .filter((r) => r.rate != null && haversine(lat, lng, r.lat, r.lng) <= radiusM)
    .map((r) => Number(r.rate));
  if (known.length < 3) {
    return {
      averagePerNightMinor: null,
      sampleSize: known.length,
      note:
        known.length === 0
          ? "No published rates for this area in the current data."
          : `Only ${known.length} published ${known.length === 1 ? "rate" : "rates"} nearby — too few to quote an average.`,
    };
  }
  const avg = known.reduce((a, b) => a + b, 0) / known.length;
  return {
    averagePerNightMinor: Math.round(avg),
    averagePerNight: Math.round(avg) / 100,
    sampleSize: known.length,
    nights,
    note: `Average of ${known.length} published rates within ${Math.round(radiusM / 1000)} km (live offers where available, curated estimates otherwise).`,
  };
}

export async function compareAreas({ destination, areas, checkIn, checkOut, adults = 2 }) {
  if (!destination) {
    const err = new ProviderError("A destination is required for an area comparison", {
      provider: "api",
      code: "bad_request",
    });
    err.status = 400;
    throw err;
  }
  const resolved = await resolveDestination(destination);
  if (!resolved.destination) {
    return { areas: [], meta: { destination: null, note: "Destination not found." } };
  }
  const centre = { lat: resolved.destination.lat, lng: resolved.destination.lng };
  const nights =
    checkIn && checkOut
      ? Math.max(0, Math.round((new Date(checkOut) - new Date(checkIn)) / 86400000))
      : 0;

  // Areas are measured concurrently: each one is an independent geocode plus
  // POI sweep, and doing them one after another made the page wait minutes.
  const measureArea = async (rawName) => {
    const name = String(rawName || "").trim();
    if (!name) return null;
    let lat = null;
    let lng = null;
    let state = null;
    try {
      const q = `${name}, ${resolved.destination.state || ""} India`.replace(/\s+,/g, ",");
      const found = await nominatim.search(q, { limit: 3 });
      const candidate =
        found.results.find((r) => haversine(centre.lat, centre.lng, r.lat, r.lng) <= 20000) ||
        null;
      if (!candidate) {
        return {
          name,
          error: "not_found",
          note: "We could not locate this area near the destination.",
        };
      }
      lat = candidate.lat;
      lng = candidate.lng;
      state = candidate.state;
    } catch (err) {
      return { name, error: err.code || "provider_error", note: err.message };
    }

    try {
      const snapshot = await areaSnapshot({ name, lat, lng, centre, state });
      const rate = await averageRateNear(lat, lng, 2500, nights);
      return {
        ...snapshot,
        rate,
        costPerPersonPerNightMinor:
          rate.averagePerNightMinor != null && adults
            ? Math.round(rate.averagePerNightMinor / Math.max(1, adults))
            : null,
      };
    } catch (err) {
      return { name, error: err.code || "provider_error", note: err.message };
    }
  };

  const results = (await Promise.all(areas.map(measureArea))).filter(Boolean);
  const valid = results.filter((r) => !r.error);
  const ranked = [...valid].sort((a, b) => b.score - a.score);
  const cheapest = [...valid]
    .filter((r) => r.rate?.averagePerNightMinor != null)
    .sort((a, b) => a.rate.averagePerNightMinor - b.rate.averagePerNightMinor)[0];

  let recommendation = null;
  if (ranked.length >= 2) {
    const best = ranked[0];
    const price = cheapest && cheapest !== best ? cheapest : null;
    const diff =
      price && best.rate?.averagePerNightMinor != null
        ? Math.round((best.rate.averagePerNightMinor - price.rate.averagePerNightMinor) / 100)
        : null;
    const nearestBest = best.nearest.attraction;
    const extraWalk =
      price && nearestBest && price.nearest.attraction
        ? Math.max(0, price.nearest.attraction.distanceM - nearestBest.distanceM)
        : null;

    recommendation = {
      area: best.name,
      score: best.score,
      cheapestArea: price?.name || null,
      priceDifferencePerNight: diff,
      extraDistanceToNearestAttractionM: extraWalk,
      text:
        price && diff != null && diff > 0
          ? `${best.name} scores highest on measured convenience (${best.score}/100 vs ${price.score}/100), and its nearest attraction is ${formatM(best.nearest.attraction?.distanceM)} away. ${price.name} has the lowest published average (₹${Math.round(price.rate.averagePerNightMinor / 100)}/night, about ₹${diff} less), with its nearest attraction ${formatM(price.nearest.attraction?.distanceM)} away${extraWalk ? ` — roughly ${formatM(extraWalk)} further` : ""}.`
          : `${best.name} scores highest on measured convenience (${best.score}/100). Its nearest attraction is ${formatM(best.nearest.attraction?.distanceM)} and its nearest transport stop is ${formatM(best.nearest.transport?.distanceM)}.`,
    };
  }

  return {
    destination: {
      name: resolved.destination.name,
      state: resolved.destination.state,
      lat: centre.lat,
      lng: centre.lng,
    },
    areas: results,
    ranked: ranked.map((r) => ({ name: r.name, score: r.score })),
    cheapest: cheapest?.name || null,
    recommendation,
    method: SCORE_WEIGHTS,
    methodNote:
      "All counts and distances are measured from OpenStreetMap features around each area's centre point. Accommodation averages use only published rates; areas with fewer than three are shown without an average. Nothing here measures safety, cleanliness or how a neighbourhood feels.",
    attribution: overpass.OVERPASS_ATTRIBUTION,
    checkIn: checkIn || null,
    checkOut: checkOut || null,
  };
}

function formatM(m) {
  if (m == null) return "an unknown distance";
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
}

/** Everything a hotel detail panel needs: nearby places + convenience score. */
export async function hotelIntelligence(accommodationId) {
  const row = await getHotelRow(accommodationId);
  if (!row) return null;
  const around = await aroundPoint({ lat: row.lat, lng: row.lng, radius: 5000 });
  const stays2km = await stayCountNear(row.lat, row.lng, 2000);
  const distanceToCentreM = 0;
  const score = convenienceScore({
    counts: { ...around.counts, stays2km },
    distanceToCentreM,
  });
  return {
    accommodationId,
    name: row.name,
    lat: row.lat,
    lng: row.lng,
    score: score.score,
    breakdown: score.breakdown,
    method: score.method,
    counts: { ...around.counts, stays2km },
    nearest: around.nearest,
    topAttractions: around.topAttractions,
    restaurants: around.restaurants,
    transport: around.transport,
    places: around.places.slice(0, 60),
    attribution: around.attribution,
    cache: around.cache,
  };
}
