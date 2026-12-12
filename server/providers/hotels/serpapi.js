/**
 * SerpApi Google Hotels adapter.
 *
 * Two endpoints:
 *  - search:  engine=google_hotels with a destination query (list of hotels)
 *  - details: engine=google_hotels with a property_token (one hotel, all
 *             booking sources Google Hotels returned for the requested dates)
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
export const supportsDetails = true;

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

/** Keep the provider's own label when it is not one we translate. */
const labelFor = (raw) => {
  if (!raw) return null;
  const known = amenityLabel(raw);
  if (known) return known;
  const text = String(raw).trim();
  if (!text) return null;
  return text.charAt(0).toUpperCase() + text.slice(1);
};

/**
 * The API returns either a Google click URL (with the real provider URL in
 * `pcurl`) or a direct provider URL. Prefer the provider URL so the traveller
 * lands on the site that sells the room, dates included.
 */
function bookingUrlFrom(raw, fallback) {
  const value = raw || fallback || null;
  if (!value) return null;
  try {
    const url = new URL(value);
    const inner = url.searchParams.get("pcurl");
    if (inner && /^https?:\/\//i.test(inner)) return inner;
    return value;
  } catch {
    return value;
  }
}

function mapProperty(property) {
  const gps = property.gps_coordinates || {};
  const lat = Number(gps.latitude ?? property.latitude ?? property.lat ?? 0);
  const lng = Number(gps.longitude ?? property.longitude ?? property.lng ?? 0);

  const typeRaw = property.type || property.property_type || "hotel";
  const propertyType = hotelPropertyType(typeRaw);

  const amenityList = Array.isArray(property.amenities)
    ? property.amenities.map((a) => (typeof a === "string" ? a : null)).filter(Boolean)
    : [];
  const amenities = amenityList.map(labelFor).filter(Boolean);

  const rawLink = property.link || property.serpapi_property_details_link || null;
  // Google Hotels results point at SerpApi's own JSON endpoint, which is not a
  // page for a traveller. Only keep links that leave this service.
  const link = rawLink && !/^https?:\/\/(www\.)?serpapi\.com\//i.test(rawLink) ? rawLink : null;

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
    category: property.hotel_class || null,
    hotelClass: property.extracted_hotel_class ?? null,
    amenities,
    photos: (Array.isArray(property.images) && property.images.length
      ? property.images.map((img) => {
          if (typeof img === "string") return img;
          if (img?.original_image) return img.original_image;
          if (img?.thumbnail) return img.thumbnail;
          return null;
        }).filter(Boolean)
      : []),
    freeCancellation: property.free_cancellation ?? null,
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
    freeCancellation: offer.free_cancellation ?? null,
    availability: "unknown",
    priceStatus: "live",
    deepLink: bookingUrlFrom(offer.link, property.bookingUrl),
    roomType: null,
    fetchedAt: new Date().toISOString(),
    sourceLabel: source,
    logo: offer.logo || null,
    nights,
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

  raiseIfError(data);

  const properties = Array.isArray(data.properties) ? data.properties : [];
  const ads = Array.isArray(data.ads) ? data.ads : [];

  return { properties, ads, searchInformation: data.search_information, brands: data.brands };
}

/** Turn a SerpApi error payload into a named ProviderError. */
function raiseIfError(data) {
  if (!data?.error) return;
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
/** If the provider fails, a search up to 6 hours old may still be shown as stale. */
const SERPAPI_STALE_SECONDS = 6 * 60 * 60;
/** Property details are cached separately; prices are the volatile part. */
const DETAILS_TTL_SECONDS = 45 * 60;
const DETAILS_STALE_SECONDS = 7 * 24 * 60 * 60;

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
 * @returns {Promise<{hotels: object[], errors: object[], providersUsed: string[], unconfigured: object[], attribution: string, cache: object}>}
 */
export async function search(params) {
  const destination = params.destination || params.q || "India";
  const key = cacheKey(params);
  const effectiveParams = { ...params, destination, q: destination };

  const { value, cache } = await cached({
    provider: id,
    key,
    ttlSeconds: SERPAPI_CACHE_TTL_SECONDS,
    staleSeconds: SERPAPI_STALE_SECONDS,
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
    const priceEntries = Array.isArray(property.prices) ? property.prices : [];

    if (priceEntries.length) {
      for (const entry of priceEntries) {
        if (!entry) continue;
        offers.push(
          mapOffer(mapped, { ...entry, _id: `${token}:${entry.source || "offer"}` }, params.checkIn, params.checkOut),
        );
      }
    } else if (ratePerNight || totalRate) {
      const offerSource = property.prices?.[0]?.source || "Google Hotels";
      offers.push(mapOffer(mapped, {
        rate_per_night: ratePerNight,
        total_rate: totalRate,
        source: offerSource,
        link: property.serpapi_property_details_link || property.link,
        free_cancellation: property.free_cancellation,
        _id: property.property_token,
      }, params.checkIn, params.checkOut));
    }

    hotels.push({ property: mapped, offers, source: "serpapi", attribution: "Rates via SerpApi (Google Hotels)" });
  }

  return {
    hotels,
    errors: [],
    providersUsed: hotels.length ? [id] : [],
    unconfigured: [],
    attribution: "Rates via SerpApi (Google Hotels)",
    cache,
  };
}

function mapDetailsImages(images) {
  if (!Array.isArray(images)) return [];
  return images
    .map((img) => {
      if (typeof img === "string") return { url: img, thumb: img };
      const url = img?.original_image || img?.thumbnail || null;
      if (!url) return null;
      return { url, thumb: img.thumbnail || url };
    })
    .filter(Boolean)
    .slice(0, 20);
}

function mapNearby(nearby) {
  if (!Array.isArray(nearby)) return [];
  return nearby
    .map((place) => {
      if (!place?.name) return null;
      const transportations = Array.isArray(place.transportations)
        ? place.transportations
            .map((t) => ({ type: t?.type || null, duration: t?.duration || null }))
            .filter((t) => t.type || t.duration)
        : [];
      return {
        name: String(place.name),
        transportations,
        thumbnail: place.thumbnail || null,
      };
    })
    .filter(Boolean)
    .slice(0, 12);
}

async function fetchDetails(params) {
  if (!configured()) {
    throw new ProviderError("SerpApi key is not configured", {
      provider: id,
      code: "not_configured",
    });
  }
  if (!params.propertyToken) {
    throw new ProviderError("A property token is required for hotel details", {
      provider: id,
      code: "missing_property_token",
    });
  }

  const query = new URLSearchParams({
    engine: "google_hotels",
    api_key: env.serpApiKey,
    q: params.q || params.destination || "India",
    gl: "in",
    hl: "en",
    currency: params.currency || "INR",
    check_in_date: params.checkIn,
    check_out_date: params.checkOut,
    adults: String(params.adults ?? 2),
    children: String(params.children ?? 0),
    property_token: params.propertyToken,
  });

  const data = await request(`${SERPAPI_BASE}?${query}`, {
    provider: id,
    endpoint: "google_hotels_details",
    ratePerMinute: 50,
    retries: 1,
    expect: "json",
  });
  if (!data || typeof data !== "object") {
    throw new ProviderError("SerpApi returned an empty hotel details response", {
      provider: id,
      code: "invalid_response",
    });
  }
  raiseIfError(data);

  const fetchedAt = new Date().toISOString();
  const nights = Math.max(
    1,
    Math.round((new Date(params.checkOut).getTime() - new Date(params.checkIn).getTime()) / 86400000),
  );
  const currency = data.search_parameters?.currency || params.currency || "INR";

  // SerpApi's own JSON endpoint is not a page a traveller should open, so it
  // never becomes a booking link.
  const providerLink = (() => {
    const url = bookingUrlFrom(data.link, null);
    return url && !/^https?:\/\/(www\.)?serpapi\.com\//i.test(url) ? url : null;
  })();

  const prices = Array.isArray(data.prices) ? data.prices : [];
  const seen = new Set();
  const offers = [];
  for (const price of prices) {
    if (!price?.source) continue;
    const totalMinor = normalizePrice(price.total_rate?.extracted_lowest ?? price.total_rate?.lowest);
    const perNightMinor = normalizePrice(price.rate_per_night?.extracted_lowest ?? price.rate_per_night?.lowest);
    if (totalMinor == null && perNightMinor == null) continue;
    const key = `${price.source}|${totalMinor}|${perNightMinor}`;
    if (seen.has(key)) continue;
    seen.add(key);

    const until = [price.free_cancellation_until_date, price.free_cancellation_until_time]
      .filter(Boolean)
      .join(", ");

    offers.push({
      provider: id,
      sourceLabel: price.source,
      logo: price.logo || null,
      currency,
      pricePerNightMinor: perNightMinor,
      totalMinor,
      taxesMinor: null,
      feesMinor: null,
      freeCancellation: price.free_cancellation ?? null,
      freeCancellationUntil: until || null,
      cancellationPolicy:
        price.free_cancellation === true
          ? until
            ? `Free cancellation until ${until}`
            : "Free cancellation"
          : price.free_cancellation === false
            ? "Non-refundable"
            : null,
      numGuests: price.num_guests ?? null,
      roomType: null,
      breakfast: null,
      availability: "unknown",
      priceStatus: "live",
      deepLink: bookingUrlFrom(price.link, providerLink),
      fetchedAt,
      nights,
    });
  }

  const gps = data.gps_coordinates || {};
  const images = mapDetailsImages(data.images);

  return {
    propertyToken: params.propertyToken,
    name: data.name || null,
    description: data.description || null,
    address: data.address || null,
    lat: Number.isFinite(Number(gps.latitude)) ? Number(gps.latitude) : null,
    lng: Number.isFinite(Number(gps.longitude)) ? Number(gps.longitude) : null,
    hotelClass: data.extracted_hotel_class ?? null,
    category: data.hotel_class || null,
    checkInTime: data.check_in_time || null,
    checkOutTime: data.check_out_time || null,
    amenities: Array.isArray(data.amenities)
      ? data.amenities.map(labelFor).filter(Boolean).slice(0, 40)
      : [],
    images,
    nearby: mapNearby(data.nearby_places),
    typicalPriceRange: Array.isArray(data.typical_price_range) ? data.typical_price_range : null,
    locationRating: data.location_rating != null ? Number(data.location_rating) : null,
    offers,
    bookingUrl: providerLink,
    fetchedAt,
  };
}

/**
 * All booking sources Google Hotels returned for one property and one stay.
 * Cached separately from the search list so opening a card does not repeat a
 * search request. A stale copy (up to 7 days) is served when the provider
 * fails, and the caller labels it.
 */
export async function details(params) {
  const key = [
    "serpapi:hotel_details",
    params.propertyToken,
    params.q || params.destination || "",
    params.checkIn,
    params.checkOut,
    params.adults ?? 2,
    params.children ?? 0,
    params.currency || "INR",
  ].join(":");

  const { value, cache } = await cached({
    provider: id,
    key,
    ttlSeconds: DETAILS_TTL_SECONDS,
    staleSeconds: DETAILS_STALE_SECONDS,
    load: () => fetchDetails(params),
  });

  return { ...value, cache: { ...cache, ttlSeconds: DETAILS_TTL_SECONDS } };
}
