/**
 * SerpApi Google Hotels adapter.
 *
 * Uses the free SerpApi plan (250 searches/month, 50/hour) to fetch real
 * Google Hotels results for Indian destinations.
 *
 * - Always uses gl=in, hl=en, currency=INR for Indian searches.
 * - Check-in, check-out, adults and children come from the query.
 * - Cached server-side so identical searches reuse a prior response and don't
 *   burn the monthly allowance on repeat hits.
 * - Fails gracefully: a quota or network failure is reported by name (never
 *   faked) and the rest of the hotel pipeline still works.
 */
import { env } from "../../env.js";
import { request, ProviderError } from "../../lib/http.js";
import { cached } from "../../lib/cache.js";
import { hotelPropertyType, amenityLabel } from "./shared.js";

export const id = "serpapi";
export const label = "SerpApi (Google Hotels)";

export const configured = () => Boolean(env.serpApiKey);

const SERPAPI_BASE = "https://serpapi.com/search";

const normalizePrice = (value) => {
  if (value === undefined || value === null) return null;
  if (typeof value === "number") return Math.round(value * 100);
  if (typeof value === "string") {
    const cleaned = value.replace(/[^\d.-]/g, "");
    const n = Number(cleaned);
    return Number.isFinite(n) ? Math.round(n * 100) : null;
  }
  return null;
};

const parseCurrency = (amount) => {
  if (amount === undefined || amount === null) return null;
  if (typeof amount === "number") return amount;
  if (typeof amount === "string") {
    const cleaned = amount.replace(/[^\d.]/g, "");
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

function mapProperty(property) {
  const gps = property.gps_coordinates || {};
  const lat = Number(gps.latitude ?? property.latitude ?? property.lat ?? 0);
  const lng = Number(gps.longitude ?? property.longitude ?? property.lng ?? 0);

  const typeRaw = property.type || property.property_type || "hotel";
  const propertyType = hotelPropertyType(typeRaw);

  const amenityList = Array.isArray(property.amenities)
    ? property.amenities.map((a) => (typeof a === "string" ? a : null)).filter(Boolean)
    : [];
  const amenities = amenityList.map((a) => amenityLabel(a)).filter(Boolean);

  const link = property.link || property.serpapi_property_details_link || null;

  return {
    name: property.name || "Unknown property",
    providerId: property.property_token || property.id || null,
    lat: Number.isFinite(lat) ? lat : null,
    lng: Number.isFinite(lng) ? lng : null,
    address: property.address || null,
    area: null,
    rating: property.overall_rating != null ? Number(property.overall_rating) : null,
    reviewCount: property.reviews ? Number(property.reviews) : null,
    propertyType,
    amenities,
    photos: (Array.isArray(property.images) && property.images.length
      ? property.images.map((img) => {
          if (typeof img === "string") return img;
          if (img?.original_image) return img.original_image;
          if (img?.thumbnail) return img.thumbnail;
          return null;
        }).filter(Boolean)
      : []),
    bookingUrl: link,
    source: "serpapi",
  };
}

function mapOffer(property, offer, checkIn, checkOut) {
  const nights = Math.max(
    1,
    Math.round((new Date(checkOut).getTime() - new Date(checkIn).getTime()) / 86400000),
  );

  const source = offer.source || "Google Hotels";

  const perNightMinor = normalizePrice(offer.rate_per_night?.extracted_lowest ?? offer.rate_per_night?.lowest);
  const extractedAfterTaxes = typeof offer.total_rate === "object" && offer.total_rate !== null
    ? normalizePrice(offer.total_rate.extracted_lowest ?? offer.total_rate.after_taxes_fees)
    : null;

  const afterTaxes = parseCurrency(offer.total_rate?.extracted_lowest ?? offer.total_rate?.lowest ?? offer.total_rate?.after_taxes_fees);
  const totalMinor = extractedAfterTaxes ?? (afterTaxes != null ? Math.round(afterTaxes * 100) : null);

  return {
    provider: "serpapi",
    providerOfferId: offer._id || null,
    pricePerNightMinor: perNightMinor,
    totalMinor,
    taxesMinor: null,
    feesMinor: null,
    currency: "INR",
    cancellationPolicy: offer.free_cancellation != null ? (offer.free_cancellation ? "Free cancellation" : "No free cancellation") : null,
    availability: "unknown",
    priceStatus: "live",
    deepLink: offer.link || property.bookingUrl || null,
    roomType: null,
    fetchedAt: new Date().toISOString(),
    sourceLabel: source,
    logo: offer.logo || null,
  };
}

async function fetchHotels(params) {
  if (!configured()) {
    throw new ProviderError("SerpApi key is not configured", {
      provider: id,
      code: "not_configured",
    });
  }

  const query = new URLSearchParams({
    engine: "google_hotels",
    api_key: env.serpApiKey,
    q: params.destination || params.q || "India",
    gl: "in",
    hl: "en",
    currency: "INR",
    check_in_date: params.checkIn,
    check_out_date: params.checkOut,
    adults: String(params.adults ?? 2),
    children: String(params.children ?? 0),
    sort_by: params.sortBy || "3",
  });

  const data = await request(`${SERPAPI_BASE}?${query}`, {
    provider: id,
    endpoint: "google_hotels",
    ratePerMinute: 50,
    retries: 2,
    expect: "json",
  });

  if (!data || typeof data !== "object") {
    throw new ProviderError("SerpApi returned an empty response", {
      provider: id,
      code: "invalid_response",
    });
  }

  if (data.error) {
    const msg = typeof data.error === "string" ? data.error : JSON.stringify(data.error);
    if (msg.includes("quota") || msg.includes("limit") || msg.includes("plan") || msg.includes("monthly")) {
      throw new ProviderError(`SerpApi quota limit reached: ${msg}`, {
        provider: id,
        code: "quota_exceeded",
        retryable: false,
      });
    }
    if (msg.includes("invalid api key") || msg.includes("api_key")) {
      throw new ProviderError("SerpApi key is invalid", {
        provider: id,
        code: "auth_failed",
        retryable: false,
      });
    }
    throw new ProviderError(`SerpApi error: ${msg}`, {
      provider: id,
      code: "upstream_error",
      retryable: true,
    });
  }

  const properties = Array.isArray(data.properties) ? data.properties : [];
  const ads = Array.isArray(data.ads) ? data.ads : [];

  return { properties, ads, searchInformation: data.search_information, brands: data.brands };
}

/**
 * Build a cache key from the search parameters so identical searches reuse the
 * prior result.
 */
function cacheKey(params) {
  return `serpapi:google_hotels:${params.destination || params.q}:${params.checkIn}:${params.checkOut}:${params.adults}:${params.children}:${params.sortBy || "3"}`;
}

/**
 * SerpApi's own cache is valid for 1 hour and cached searches are free (they
 * don't count against the monthly 250). Our server-side cache is shorter (30
 * min) so we still call SerpApi occasionally to refresh, but repeat identical
 * searches during a session are free.
 */
const SERPAPI_CACHE_TTL_SECONDS = 30 * 60;

/**
 * @param {object} params
 * @param {string} [params.destination] destination name (e.g. "Jaipur")
 * @param {string} [params.q] explicit search query
 * @param {string} params.checkIn check-in date YYYY-MM-DD
 * @param {string} params.checkOut check-out date YYYY-MM-DD
 * @param {number} [params.adults=2]
 * @param {number} [params.children=0]
 * @param {number} [params.rooms=1]
 * @param {string} [params.sortBy] "3" lowest price, "8" highest rating, "13" most reviewed
 * @returns {Promise<{hotels: object[], errors: object[], providersUsed: string[], unconfigured: object[], attribution: string}>}
 */
export async function search(params) {
  const destination = params.destination || params.q || "India";
  const key = cacheKey(params);
  const effectiveParams = { ...params, destination, q: destination };

  const { value, cache } = await cached({
    provider: id,
    key,
    ttlSeconds: SERPAPI_CACHE_TTL_SECONDS,
    staleSeconds: 0,
    load: () => fetchHotels(effectiveParams),
  });

  const { properties, ads } = value;

  const hotels = [];
  const seen = new Set();

  for (const property of [...properties, ...ads]) {
    const token = property.property_token || property.id;
    if (!token || seen.has(token)) continue;
    seen.add(token);

    const mapped = mapProperty(property);
    if (!mapped.name || !Number.isFinite(mapped.lat)) continue;

    const offers = [];
    const ratePerNight = property.rate_per_night || null;
    const totalRate = property.total_rate || null;

    if (ratePerNight || totalRate) {
      const offerSource = property.prices?.[0]?.source || "Google Hotels";
      const offer = mapOffer(mapped, {
        rate_per_night: ratePerNight,
        total_rate: totalRate,
        source: offerSource,
        link: property.serpapi_property_details_link || property.link,
        free_cancellation: property.free_cancellation,
        _id: property.property_token,
      }, params.checkIn, params.checkOut);
      offers.push(offer);
    }

    hotels.push({ property: mapped, offers, source: "serpapi", attribution: "Rates via SerpApi (Google Hotels)" });
  }

  return {
    hotels,
    errors: [],
    providersUsed: hotels.length ? [id] : [],
    unconfigured: [],
    attribution: "Rates via SerpApi (Google Hotels)",
  };
}
