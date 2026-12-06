/**
 * Google Places API (New) adapter.
 *
 * Costs are controlled with explicit field masks; nothing here runs unless
 * GOOGLE_PLACES_API_KEY is set and PLACES_PROVIDER=google.
 *
 * Term note: Google Places content must be displayed on a Google map (or with a
 * Google-provided attribution widget). The client therefore only renders these
 * results when MAP_PROVIDER=google; otherwise it shows a setup notice instead
 * of mixing Google content into the OpenStreetMap canvas.
 */
import { env } from "../env.js";
import { request, ProviderError } from "../lib/http.js";
import { cached } from "../lib/cache.js";

const BASE = "https://places.googleapis.com/v1";
const ATTRIBUTION = "Powered by Google";

export const googleConfigured = () => Boolean(env.googlePlacesKey);

function assertConfigured() {
  if (!googleConfigured()) {
    throw new ProviderError("Google Places API key is not configured", {
      provider: "google-places",
      code: "not_configured",
    });
  }
}

const PLACE_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.shortFormattedAddress",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.priceLevel",
  "places.regularOpeningHours",
  "places.websiteUri",
  "places.nationalPhoneNumber",
  "places.photos.name",
  "places.types",
  "places.primaryType",
  "places.googleMapsUri",
  "places.addressComponents",
].join(",");

const DETAILS_MASK = PLACE_MASK.replace(/^places\./, "").replace(/places\./g, "");

const GOOGLE_CATEGORY = {
  museum: "museum",
  art_gallery: "museum",
  historical_landmark: "historic",
  hindu_temple: "temple",
  church: "church",
  mosque: "mosque",
  synagogue: "temple",
  beach: "beach",
  park: "park",
  national_park: "park",
  garden: "park",
  tourist_attraction: "attraction",
  zoo: "attraction",
  amusement_park: "attraction",
  observation_deck: "viewpoint",
  restaurant: "restaurant",
  meal_takeaway: "restaurant",
  meal_delivery: "restaurant",
  cafe: "cafe",
  bakery: "cafe",
  shopping_mall: "market",
  market: "market",
  train_station: "station",
  transit_station: "station",
  subway_station: "metro",
  bus_station: "bus_station",
  airport: "airport",
  lodging: "hotel",
};

export function googleCategory(types = [], primaryType) {
  if (primaryType && GOOGLE_CATEGORY[primaryType]) return GOOGLE_CATEGORY[primaryType];
  for (const t of types) if (GOOGLE_CATEGORY[t]) return GOOGLE_CATEGORY[t];
  return "attraction";
}

const PRICE_LEVEL = {
  PRICE_LEVEL_FREE: 0,
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

function normalise(place) {
  const loc = place.location || {};
  return {
    id: `google:${place.id}`,
    name: place.displayName?.text || "Unnamed place",
    category: googleCategory(place.types, place.primaryType),
    lat: loc.latitude,
    lng: loc.longitude,
    address: place.formattedAddress || place.shortFormattedAddress || null,
    area:
      place.addressComponents?.find((c) =>
        ["sublocality", "sublocality_level_1", "neighborhood"].includes(c.types?.[0]),
      )?.longText || null,
    phone: place.nationalPhoneNumber || null,
    website: place.websiteUri || null,
    openingHours: place.regularOpeningHours?.weekdayDescriptions || null,
    photos: (place.photos || []).slice(0, 4).map((p) => ({
      ref: p.name,
      url: `/api/places/photo?ref=${encodeURIComponent(p.name)}&width=900`,
    })),
    rating: typeof place.rating === "number" ? place.rating : null,
    ratingCount: typeof place.userRatingCount === "number" ? place.userRatingCount : null,
    priceLevel: PRICE_LEVEL[place.priceLevel] ?? null,
    googleMapsUri: place.googleMapsUri || null,
    source: "google",
    sourceId: `google:${place.id}`,
    attribution: ATTRIBUTION,
    types: place.types || [],
  };
}

function post(path, body, fieldMask, endpoint) {
  assertConfigured();
  return request(`${BASE}${path}`, {
    provider: "google-places",
    endpoint,
    method: "POST",
    headers: {
      "content-type": "application/json",
      "X-Goog-Api-Key": env.googlePlacesKey,
      "X-Goog-FieldMask": fieldMask,
    },
    body: JSON.stringify(body),
    retries: 1,
  });
}

export async function textSearch({ q, lat, lng, radius = 20000, limit = 15, category }) {
  assertConfigured();
  const key = `text:${q}:${lat ?? ""},${lng ?? ""}:${radius}:${category || ""}:${limit}`;
  const { value, cache } = await cached({
    provider: "google-places",
    key,
    ttlSeconds: Math.min(env.cacheTtlPlaces, 60 * 60 * 24),
    staleSeconds: 60 * 60 * 24,
    load: async () => {
      const body = {
        textQuery: q,
        maxResultCount: Math.min(Math.max(limit, 1), 20),
        includedType: category || undefined,
        languageCode: "en",
        regionCode: "IN",
      };
      if (Number.isFinite(lat) && Number.isFinite(lng)) {
        body.locationBias = {
          circle: { center: { latitude: lat, longitude: lng }, radius },
        };
      }
      const data = await post("/places:searchText", body, PLACE_MASK, "searchText");
      return (data.places || []).map(normalise);
    },
  });
  return { places: value, cache, attribution: ATTRIBUTION };
}

const NEARBY_TYPES = {
  attraction: ["tourist_attraction"],
  museum: ["museum", "art_gallery"],
  historic: ["historical_landmark"],
  temple: ["hindu_temple"],
  church: ["church"],
  mosque: ["mosque"],
  beach: ["beach"],
  park: ["park", "national_park"],
  viewpoint: ["observation_deck"],
  market: ["market", "shopping_mall"],
  restaurant: ["restaurant"],
  cafe: ["cafe"],
  station: ["train_station", "transit_station"],
  bus_station: ["bus_station"],
  airport: ["airport"],
  metro: ["subway_station"],
};

export async function nearbyPlaces({ lat, lng, radius = 2000, categories = [], limit = 20 }) {
  assertConfigured();
  const includedTypes = categories.flatMap((c) => NEARBY_TYPES[c] || []).slice(0, 50);
  const key = `nearby:${lat.toFixed(3)},${lng.toFixed(3)}:${radius}:${[...categories].sort().join("|")}:${limit}`;
  const { value, cache } = await cached({
    provider: "google-places",
    key,
    ttlSeconds: Math.min(env.cacheTtlPlaces, 60 * 60 * 24),
    staleSeconds: 60 * 60 * 24,
    load: async () => {
      const body = {
        includedTypes: includedTypes.length ? includedTypes : undefined,
        maxResultCount: Math.min(Math.max(limit, 1), 20),
        rankPreference: "DISTANCE",
        locationRestriction: {
          circle: { center: { latitude: lat, longitude: lng }, radius: Math.min(radius, 50000) },
        },
        languageCode: "en",
        regionCode: "IN",
      };
      const data = await post("/places:searchNearby", body, PLACE_MASK, "searchNearby");
      return (data.places || []).map(normalise);
    },
  });
  return { places: value, cache, attribution: ATTRIBUTION };
}

export async function placeDetails(id) {
  assertConfigured();
  const placeId = String(id).replace(/^google:/, "");
  const key = `details:${placeId}`;
  const { value, cache } = await cached({
    provider: "google-places",
    key,
    ttlSeconds: Math.min(env.cacheTtlPlaces, 60 * 60 * 24),
    staleSeconds: 60 * 60 * 24,
    load: async () => {
      const data = await request(`${BASE}/places/${encodeURIComponent(placeId)}`, {
        provider: "google-places",
        endpoint: "details",
        headers: {
          "X-Goog-Api-Key": env.googlePlacesKey,
          "X-Goog-FieldMask": DETAILS_MASK,
        },
      });
      return normalise({ ...data, id: placeId });
    },
  });
  return { place: value, cache, attribution: ATTRIBUTION };
}

export async function autocomplete(q, { limit = 8, lat, lng } = {}) {
  assertConfigured();
  const key = `auto:${q}:${lat ?? ""},${lng ?? ""}:${limit}`;
  const { value, cache } = await cached({
    provider: "google-places",
    key,
    ttlSeconds: 60 * 60 * 24,
    load: async () => {
      const body = {
        input: q,
        includedRegionCodes: ["in"],
        languageCode: "en",
        ...(Number.isFinite(lat) && Number.isFinite(lng)
          ? { locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: 50000 } } }
          : {}),
      };
      const data = await post(
        "/places:autocomplete",
        body,
        "suggestions.placePrediction.placeId,suggestions.placePrediction.text,suggestions.placePrediction.types,suggestions.placePrediction.structuredFormat",
        "autocomplete",
      );
      return (data.suggestions || [])
        .map((s) => s.placePrediction)
        .filter(Boolean)
        .slice(0, limit)
        .map((p) => ({
          placeId: p.placeId,
          name: p.structuredFormat?.mainText?.text || p.text?.text,
          secondary: p.structuredFormat?.secondaryText?.text || "",
          types: p.types || [],
        }));
    },
  });
  return { suggestions: value, cache };
}

export function photoUrl(ref, width = 900) {
  assertConfigured();
  const name = ref.startsWith("places/") ? ref : decodeURIComponent(ref);
  return `${BASE}/${name}/media?maxWidthPx=${Math.min(width, 1600)}&key=${env.googlePlacesKey}`;
}

