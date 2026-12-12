/**
 * Accommodation search across live providers, OpenStreetMap inventory and the
 * curated sample set.
 *
 * Storage: hotels are written to the public `hotels/{id}` collection with a
 * geohash and their latest offers under `hotels/{id}/offers`. A radius search
 * reads the geohash cells around the centre, so previously seen properties
 * reappear without another provider call. Without a service account the search
 * still works from the current provider response plus the bundled curated set.
 *
 * Price honesty rules enforced here:
 *  - a live provider offer is `live` (fresh) or `cached` (older than 15 min)
 *  - a curated row is `estimated` and is never merged into an offer list
 *  - an OSM property with no published rate is `unavailable`
 *  - prices are only ever produced here, server-side, never by the browser
 */
import { env } from "../env.js";
import * as overpass from "../providers/overpass.js";
import { osmAmenities } from "../providers/categories.js";
import { searchAll, hotelProviderStatus, detailsFor } from "../providers/hotels/index.js";
import { resolveDestination, haversine, sanitizeId } from "./places.js";
import { ProviderError } from "../lib/http.js";
import { adminDb } from "../lib/firebase.js";
import { encodeGeohash, geohashCells, precisionForRadiusKm } from "../lib/geohash.js";
import { destinations } from "../../src/data/destinations.js";
import { stays } from "../../src/data/stays.js";

const LIVE_WINDOW_MS = 15 * 60 * 1000;
/** Rows sent to the stays list. Enough to fill a city, not an unbounded page. */
const MAX_RETURNED = 200;
const rupees = (minor) => (minor === null || minor === undefined ? null : Math.round(minor) / 100);
const parseJson = (value, fallback) => {
  if (value === null || value === undefined || value === "") return fallback;
  if (typeof value === "object") return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const normalizeAmenity = (a) => String(a).toLowerCase().replace(/[^a-z0-9]+/g, "_");

/** A provider URL a traveller can open. SerpApi's own endpoint is not one. */
const publicUrl = (url) =>
  url && !/^https?:\/\/(www\.)?serpapi\.com\//i.test(url) ? url : null;

/**
 * Provider amenity names that mean the same thing to a traveller, so one
 * filter slug matches every source and every card shows one wording.
 */
const AMENITY_ALIASES = {
  free_wi_fi: "wifi",
  wi_fi: "wifi",
  private_bathroom: "attached_bathroom",
  en_suite: "attached_bathroom",
  free_breakfast: "breakfast",
  kid_friendly: "family",
  child_friendly: "family",
  pet_friendly: "pets",
  air_conditioning: "ac",
  rooms_air_conditioning: "ac",
};

const canonicalAmenity = (a) => {
  const slug = normalizeAmenity(a);
  return AMENITY_ALIASES[slug] || slug;
};

const AMENITY_SLUGS = {
  AC: "ac",
  "Attached bathroom": "attached_bathroom",
  "Wi-Fi": "wifi",
  "Family friendly": "family",
  Breakfast: "breakfast",
  Parking: "parking",
  Kitchen: "kitchen",
};

const CURATED_PRICE_NOTE =
  "Curated estimate from Yathrao's sample inventory — not a live rate.";

const hash = (value) => {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h);
};

/** Curated inventory is anchored to its real neighbourhood coordinates. */
const jitter = (value, axis) => (hash(value + axis) % 40) / 10000 - 0.002;

const CURATED = stays.map((stay) => {
  const destination = destinations.find((d) => d.slug === stay.destinationSlug);
  return {
    id: sanitizeId(`yatrao_curated_${stay.id}`),
    name: stay.name,
    property_type: stay.type,
    destination_id: destination?.slug || null,
    destination_slug: stay.destinationSlug,
    address: stay.location,
    area: stay.city,
    lat: Number.isFinite(stay.lat) ? stay.lat : (destination?.lat || 9.9658) + jitter(stay.id, "lat"),
    lng: Number.isFinite(stay.lng) ? stay.lng : (destination?.lng || 76.2422) + jitter(stay.id, "lng"),
    rating: stay.rating,
    review_count: stay.reviews,
    amenities: JSON.stringify(stay.amenities.map((a) => AMENITY_SLUGS[a]).filter(Boolean)),
    images: JSON.stringify([{ url: stay.image, alt: stay.imageAlt }]),
    source: "yatrao_curated",
    source_id: stay.id,
    is_curated: 1,
    estimated_price_per_night_minor: Math.round(stay.pricePerNight * 100),
    price_note: CURATED_PRICE_NOTE,
    notes: stay.blurb,
    website: null,
    booking_url: null,
    updated_at: null,
    offers: [],
  };
});

/** In-process copies so detail pages do not re-read provider data. */
const hotelCache = new Map();
const MAX_CACHE = 500;

function rememberHotel(row) {
  if (!row?.id) return;
  hotelCache.set(row.id, row);
  if (hotelCache.size > MAX_CACHE) {
    const drop = hotelCache.size - MAX_CACHE;
    let i = 0;
    for (const key of hotelCache.keys()) {
      hotelCache.delete(key);
      if (++i >= drop) break;
    }
  }
}

export function validateStayQuery(q) {
  const errors = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (q.checkIn) {
    const d = new Date(q.checkIn);
    if (Number.isNaN(d.getTime())) errors.push("Check-in is not a valid date.");
    else if (d < today) errors.push("Check-in cannot be in the past.");
  }
  if (q.checkOut) {
    const d = new Date(q.checkOut);
    if (Number.isNaN(d.getTime())) errors.push("Check-out is not a valid date.");
  }
  if (q.checkIn && q.checkOut) {
    const a = new Date(q.checkIn);
    const b = new Date(q.checkOut);
    if (b <= a) errors.push("Check-out must be after check-in.");
    else if ((b - a) / 86400000 > 30) errors.push("Stays longer than 30 nights are not supported.");
  }
  const adults = Number(q.adults ?? 2);
  if (!Number.isFinite(adults) || adults < 1 || adults > 12) {
    errors.push("Adults must be between 1 and 12.");
  }
  const rooms = Number(q.rooms ?? 1);
  if (!Number.isFinite(rooms) || rooms < 1 || rooms > 6) errors.push("Rooms must be between 1 and 6.");
  return errors;
}

const nightsBetween = (a, b) => {
  if (!a || !b) return 0;
  const n = Math.round((new Date(b) - new Date(a)) / 86400000);
  return Number.isFinite(n) && n > 0 ? n : 0;
};

function toOfferRow(offer, query) {
  return {
    provider: offer.provider,
    provider_offer_id: offer.providerOfferId || null,
    check_in: query.checkIn || "",
    check_out: query.checkOut || "",
    adults: Number(query.adults ?? 2),
    children: Number(query.children ?? 0),
    rooms: Number(query.rooms ?? 1),
    currency: offer.currency || "INR",
    price_per_night_minor: offer.pricePerNightMinor ?? null,
    total_minor: offer.totalMinor ?? null,
    taxes_minor: offer.taxesMinor ?? null,
    fees_minor: offer.feesMinor ?? null,
    cancellation_policy: offer.cancellationPolicy || null,
    free_cancellation: offer.freeCancellation ?? null,
    availability: offer.availability || "unknown",
    price_status: offer.priceStatus || "live",
    deep_link: offer.deepLink || null,
    room_type: offer.roomType || null,
    source_label: offer.sourceLabel || null,
    logo: offer.logo || null,
    num_guests: offer.numGuests ?? null,
    fetched_at: offer.fetchedAt || new Date().toISOString(),
    expires_at: new Date(Date.now() + LIVE_WINDOW_MS).toISOString(),
  };
}

function providerRow(hotel, query) {
  const property = hotel.property || {};
  const source = hotel.offers?.[0]?.provider || hotel.source || "provider";
  return {
    id: sanitizeId(`${source}_${property.providerId || property.name}`),
    name: property.name,
    property_type: property.propertyType || "hotel",
    destination_id: null,
    destination_slug: null,
    address: property.address || null,
    area: property.area || null,
    lat: property.lat,
    lng: property.lng,
    rating: property.rating ?? null,
    review_count: property.reviewCount ?? null,
    amenities: JSON.stringify((property.amenities || []).map(canonicalAmenity)),
    images: JSON.stringify(property.photos || property.images || []),
    source,
    source_id: `${source}:${property.providerId || property.name}`,
    provider_id: property.providerId || null,
    hotel_class: property.hotelClass ?? null,
    category: property.category || null,
    is_curated: 0,
    website: property.bookingUrl || null,
    booking_url: property.bookingUrl || null,
    updated_at: new Date().toISOString(),
    offers: (hotel.offers || []).map((offer) => toOfferRow(offer, query)),
  };
}

function osmRow(acc) {
  return {
    id: sanitizeId(`osm_${acc.sourceId}`),
    name: acc.name,
    property_type: acc.propertyType || acc.category || "hotel",
    destination_id: null,
    destination_slug: null,
    address: acc.address || null,
    area: acc.area || null,
    lat: acc.lat,
    lng: acc.lng,
    rating: null,
    review_count: null,
    amenities: JSON.stringify((acc.amenities || osmAmenities(acc.tags || {})).map(canonicalAmenity)),
    images: JSON.stringify(acc.photos || []),
    source: "osm",
    source_id: acc.sourceId,
    is_curated: 0,
    website: acc.website || null,
    booking_url: null,
    updated_at: new Date().toISOString(),
    offers: [],
  };
}

/* ------------------------------------------------------------ Firestore geo */

async function hotelsNear(lat, lng, radiusKm, { limit = 100 } = {}) {
  const db = adminDb();
  if (!db) return [];
  const precision = precisionForRadiusKm(radiusKm);
  const cells = geohashCells(lat, lng, precision);
  const seen = new Map();

  const results = await Promise.allSettled(
    cells.map((cell) =>
      db
        .collection("hotels")
        .where("geohash", ">=", cell)
        .where("geohash", "<=", `${cell}\uffff`)
        .limit(limit)
        .get(),
    ),
  );

  for (const result of results) {
    if (result.status !== "fulfilled") continue;
    for (const doc of result.value.docs) {
      const data = doc.data();
      if (seen.has(doc.id)) continue;
      if (!Number.isFinite(Number(data.lat)) || !Number.isFinite(Number(data.lng))) continue;
      if (haversine(lat, lng, data.lat, data.lng) > radiusKm * 1000) continue;
      seen.set(doc.id, { id: doc.id, ...data });
    }
  }
  return [...seen.values()].slice(0, limit);
}

async function persistHotels(rows) {
  const db = adminDb();
  if (!db) return;
  const targets = rows.filter((row) => row.source !== "yatrao_curated").slice(0, 40);
  await Promise.allSettled(
    targets.map((row) => {
      const { offers = [], geohash: _ignored, ...rest } = row;
      const ref = db.collection("hotels").doc(row.id);
      const writes = [
        ref.set(
          {
            ...rest,
            geohash: encodeGeohash(Number(row.lat), Number(row.lng), 9),
            offers: offers.slice(0, 8),
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        ),
      ];
      for (const offer of offers.slice(0, 8)) {
        const offerId = sanitizeId(
          `${offer.provider}_${offer.provider_offer_id || offer.price_per_night_minor}_${offer.check_in}_${offer.check_out}_${offer.adults}_${offer.rooms}`,
        );
        writes.push(
          ref
            .collection("offers")
            .doc(offerId)
            .set({ ...offer, hotelId: row.id, updatedAt: new Date().toISOString() }, { merge: true }),
        );
      }
      return Promise.allSettled(writes);
    }),
  );
}

function priceStatusFor(offer) {
  if (!offer) return "unavailable";
  const age = Date.now() - new Date(offer.fetched_at).getTime();
  if (offer.price_status === "estimated") return "estimated";
  if (offer.price_status === "live") return age <= LIVE_WINDOW_MS ? "live" : "cached";
  return offer.price_status || "unavailable";
}

function shapeOffer(offer) {
  const status = priceStatusFor(offer);
  return {
    provider: offer.provider,
    providerLabel:
      {
        amadeus: "Amadeus",
        booking: "Booking.com",
        expedia: "Expedia",
        serpapi: "SerpApi (Google Hotels)",
        yatrao_curated: "Yathrao curated estimate",
      }[offer.provider] || offer.provider,
    priceStatus: status,
    pricePerNightMinor: offer.price_per_night_minor,
    pricePerNight: rupees(offer.price_per_night_minor),
    totalMinor: offer.total_minor,
    total: rupees(offer.total_minor),
    taxesMinor: offer.taxes_minor,
    taxes: rupees(offer.taxes_minor),
    feesMinor: offer.fees_minor,
    fees: rupees(offer.fees_minor),
    currency: offer.currency || "INR",
    availability: offer.availability || "unknown",
    cancellationPolicy: offer.cancellation_policy,
    freeCancellation: offer.free_cancellation ?? null,
    roomType: offer.room_type || null,
    deepLink: offer.deep_link,
    logo: offer.logo || null,
    sourceLabel: offer.source_label || null,
    numGuests: offer.num_guests ?? null,
    fetchedAt: offer.fetched_at,
    ageSeconds: offer.fetched_at
      ? Math.max(0, Math.round((Date.now() - new Date(offer.fetched_at).getTime()) / 1000))
      : null,
  };
}

export async function searchAccommodations(query) {
  const errors = validateStayQuery(query);
  if (errors.length) {
    const err = new ProviderError(errors[0], { provider: "api", code: "invalid_query" });
    err.details = errors;
    err.status = 400;
    throw err;
  }

  let centre = null;
  let destination = null;
  if (Number.isFinite(query.lat) && Number.isFinite(query.lng)) {
    centre = { lat: query.lat, lng: query.lng };
  } else if (query.destination) {
    const resolved = await resolveDestination(query.destination);
    destination = resolved.destination;
    if (destination) centre = { lat: destination.lat, lng: destination.lng };
  }
  if (!centre) {
    return {
      accommodations: [],
      meta: {
        centre: null,
        destination: null,
        nights: nightsBetween(query.checkIn, query.checkOut),
        providers: hotelProviderStatus(),
        note: "No destination matched that search, so there is nothing to price.",
      },
    };
  }

  const radiusKm = Math.min(Math.max(Number(query.radiusKm) || 10, 1), 30);

  const providerResults = await searchAll({
    lat: centre.lat,
    lng: centre.lng,
    radius: radiusKm,
    destination: destination?.name || query.destination || "India",
    checkIn: query.checkIn,
    checkOut: query.checkOut,
    adults: Number(query.adults ?? 2),
    children: Number(query.children ?? 0),
    rooms: Number(query.rooms ?? 1),
    currency: "INR",
    sortBy: query.sort === "rating" ? "8" : query.sort === "distance" ? "3" : "3",
  });

  const byId = new Map();
  for (const hotel of providerResults.hotels) {
    if (!hotel.property?.name || !Number.isFinite(hotel.property.lat)) continue;
    const row = providerRow(hotel, query);
    byId.set(row.id, row);
  }

  let osmNotes = null;
  try {
    const osm = await overpass.accommodationsNear({
      lat: centre.lat,
      lng: centre.lng,
      radius: radiusKm * 1000,
      limit: 120,
    });
    for (const acc of osm.accommodations) {
      if (!acc?.name || !Number.isFinite(acc.lat)) continue;
      const row = osmRow(acc);
      if (!byId.has(row.id)) byId.set(row.id, row);
    }
    if (osm.degraded) {
      osmNotes = {
        code: "degraded",
        message:
          osm.notice ||
          "The full OpenStreetMap index was busy, so this list was built from a smaller area.",
      };
    }
  } catch (err) {
    if (env.nodeEnv !== "test") console.error("[stays] provider lookup failed", err);
    osmNotes = {
      code: err.code || "provider_error",
      message:
        "OpenStreetMap accommodation lookup is unavailable right now, so only curated properties are shown.",
      detail: String(err.message || err).slice(0, 180),
    };
  }

  // Previously stored properties near the centre (geohash cells).
  const stored = await hotelsNear(centre.lat, centre.lng, Math.max(radiusKm, 12));
  for (const doc of stored) {
    const row = { ...doc, offers: doc.offers || [] };
    if (!byId.has(row.id)) byId.set(row.id, row);
  }

  for (const row of CURATED) {
    if (!byId.has(row.id)) byId.set(row.id, row);
  }

  const fresh = [...byId.values()].filter(
    (row) => row.source !== "yatrao_curated" && Date.now() - new Date(row.updated_at || 0).getTime() < 60_000,
  );
  if (fresh.length) persistHotels(fresh).catch(() => {});

  const rows = [...byId.values()].filter(
    (row) => Number.isFinite(Number(row.lat)) && Number.isFinite(Number(row.lng)),
  );
  rows.forEach(rememberHotel);

  const near = rows
    .map((row) => ({ row, distanceM: haversine(centre.lat, centre.lng, row.lat, row.lng) }))
    .filter(({ row, distanceM }) => {
      if (row.source === "yatrao_curated") {
        return (
          distanceM <= Math.max(radiusKm, 12) * 1000 ||
          row.destination_slug === destination?.sourceId ||
          row.destination_id === destination?.sourceId
        );
      }
      return distanceM <= radiusKm * 1000;
    });

  const offerMap = new Map(near.map(({ row }) => [row.id, row.offers || []]));

  const nights = nightsBetween(query.checkIn, query.checkOut);
  const adults = Number(query.adults ?? 2);
  const children = Number(query.children ?? 0);
  const rooms = Number(query.rooms ?? 1);
  const maxPriceMinor = query.maxPrice ? Math.round(Number(query.maxPrice) * 100) : null;
  const maxTotalMinor = query.maxTotal ? Math.round(Number(query.maxTotal) * 100) : null;
  const wantedAmenities = (query.amenities || []).map(normalizeAmenity).filter(Boolean);
  const minRating = query.minRating ? Number(query.minRating) : null;
  const maxDistanceKm = query.maxDistanceKm ? Number(query.maxDistanceKm) : null;

  let hiddenForUnknownPrice = 0;

  const accommodations = near
    .map(({ row, distanceM }) => {
      const offers = (offerMap.get(row.id) || []).map(shapeOffer);
      const live = offers
        .filter((o) => (o.priceStatus === "live" || o.priceStatus === "cached") && o.total != null)
        .sort((a, b) => (a.total ?? Infinity) - (b.total ?? Infinity));
      const estimateMinor = row.estimated_price_per_night_minor ?? null;
      const estimateTotalMinor =
        estimateMinor != null && nights ? estimateMinor * nights * rooms : null;

      let price;
      if (live.length) {
        const cheapest = live[0];
        price = {
          status: cheapest.priceStatus,
          perNightMinor: cheapest.pricePerNightMinor,
          perNight: cheapest.pricePerNight,
          totalMinor: cheapest.totalMinor,
          total: cheapest.total,
          taxes: cheapest.taxes,
          fees: cheapest.fees,
          currency: cheapest.currency,
          source: cheapest.providerLabel,
          updatedAt: cheapest.fetchedAt,
        };
      } else if (estimateMinor != null) {
        price = {
          status: "estimated",
          perNightMinor: estimateMinor,
          perNight: rupees(estimateMinor),
          totalMinor: estimateTotalMinor,
          total: rupees(estimateTotalMinor),
          taxes: null,
          fees: null,
          currency: "INR",
          source: "Yathrao curated estimate",
          updatedAt: row.updated_at,
        };
      } else {
        price = {
          status: "unavailable",
          perNightMinor: null,
          perNight: null,
          totalMinor: null,
          total: null,
          taxes: null,
          fees: null,
          currency: "INR",
          source: null,
          updatedAt: null,
        };
      }

      const amenities = parseJson(row.amenities, []).map(normalizeAmenity);
      const nearbyOffers = offers.filter((o) => o.total != null);
      const spread =
        live.length > 1 ? Math.round(live[0].total) - Math.round(live[live.length - 1].total) : 0;

      return {
        id: row.id,
        name: row.name,
        type: row.property_type || "Stay",
        propertyType: row.property_type || "hotel",
        providerToken: row.provider_id || null,
        category: row.category || null,
        hotelClass: row.hotel_class ?? null,
        freeCancellation: live[0]?.freeCancellation ?? null,
        location: row.address || row.area || "",
        area: row.area,
        city: destination?.name || null,
        lat: row.lat,
        lng: row.lng,
        images: parseJson(row.images, []).map((i) =>
          typeof i === "string" ? { url: i, alt: row.name } : i,
        ),
        rating: row.rating,
        reviews: row.review_count,
        amenities,
        distanceKm: Math.round(distanceM) / 1000,
        distanceM,
        isCurated: Boolean(Number(row.is_curated)),
        priceNote: row.price_note,
        price,
        offers,
        offersKnown: nearbyOffers.length,
        offerSpreadMinor: spread,
        costPerPerson:
          price.total != null ? Math.round(price.total / Math.max(1, adults + children)) : null,
        bookingUrl: publicUrl(row.website || row.booking_url),
        rooms: null,
      };
    })
    .filter((a) => {
      if (wantedAmenities.length && !wantedAmenities.every((x) => a.amenities.includes(x))) {
        return false;
      }
      if (query.propertyType && query.propertyType !== "any" && a.propertyType !== query.propertyType) {
        return false;
      }
      if (minRating != null && (a.rating == null || a.rating < minRating)) return false;
      if (maxDistanceKm != null && a.distanceKm > maxDistanceKm) return false;
      if (maxPriceMinor != null || maxTotalMinor != null) {
        if (a.price.status === "unavailable" || a.price.perNight == null) {
          hiddenForUnknownPrice += 1;
          return false;
        }
        if (maxPriceMinor != null && a.price.perNightMinor > maxPriceMinor) return false;
        if (maxTotalMinor != null && (a.price.totalMinor ?? 0) > maxTotalMinor) return false;
      }
      return true;
    })
    .sort((a, b) => {
      if (query.sort === "rating") {
        return (b.rating ?? 0) - (a.rating ?? 0) || a.distanceM - b.distanceM;
      }
      if (query.sort === "distance") return a.distanceM - b.distanceM;
      const pa = a.price.perNightMinor;
      const pb = b.price.perNightMinor;
      if (pa == null && pb == null) return a.distanceM - b.distanceM;
      if (pa == null) return 1;
      if (pb == null) return -1;
      return pa - pb;
    });

  return {
    // Show every property the sources returned inside the radius. A low cap
    // made a city look empty when most rows had no published rate.
    accommodations: accommodations.slice(0, MAX_RETURNED),
    meta: {
      total: accommodations.length,
      returned: Math.min(accommodations.length, MAX_RETURNED),
      centre,
      destination: destination
        ? {
            id: destination.id,
            name: destination.name,
            state: destination.state,
            lat: destination.lat,
            lng: destination.lng,
          }
        : null,
      radiusKm,
      nights,
      guests: { adults, children, rooms },
      providers: hotelProviderStatus(),
      providersUsed: providerResults.providersUsed,
      providerErrors: providerResults.errors,
      plannedProviders: providerResults.planned || [],
      cache: providerResults.cache || {},
      unconfiguredProvides: providerResults.unconfigured,
      hiddenForUnknownPrice,
      osmNotice: osmNotes,
      attribution: overpass.OVERPASS_ATTRIBUTION,
      capacityFilterApplied: false,
      capacityNote:
        "OpenStreetMap does not publish room capacity, so the guest count is sent to live providers only.",
      fetchedAt: new Date().toISOString(),
    },
  };
}

async function fetchHotelRow(id) {
  const cached = hotelCache.get(id);
  if (cached) return cached;
  // Curated stays are bundled, so their detail page works before seeding.
  const curated = CURATED.find((row) => row.id === sanitizeId(id));
  if (curated) {
    rememberHotel(curated);
    return curated;
  }
  const db = adminDb();
  if (!db) return null;
  try {
    const snap = await db.collection("hotels").doc(sanitizeId(id)).get();
    if (!snap.exists) return null;
    const row = { id: snap.id, ...snap.data() };
    rememberHotel(row);
    return row;
  } catch {
    return null;
  }
}

async function offersForHotel(id, row, query) {
  let offers = row.offers || [];
  const db = adminDb();
  if (db) {
    try {
      const snap = await db.collection("hotels").doc(id).collection("offers").limit(20).get();
      if (!snap.empty) offers = snap.docs.map((doc) => doc.data());
    } catch {
      /* fall back to the snapshot on the hotel document */
    }
  }
  if (query.checkIn) {
    const match = offers.filter(
      (o) =>
        (!o.check_in || o.check_in === query.checkIn) &&
        (!o.check_out || o.check_out === query.checkOut) &&
        (!o.adults || Number(o.adults) === Number(query.adults ?? 2)),
    );
    if (match.length) offers = match;
  }
  return offers.map(shapeOffer);
}

/** Offer rows returned by a property-token details request. */
function shapeDetailOffer(offer) {
  // The provider sometimes states only the stay total. Divide by the nights
  // the offer was priced for; label it so it is not mistaken for a quoted rate.
  const derivedPerNight =
    offer.pricePerNightMinor == null && offer.totalMinor != null && offer.nights
      ? Math.round(offer.totalMinor / offer.nights)
      : null;
  const perNightMinor = offer.pricePerNightMinor ?? derivedPerNight;

  return {
    provider: "serpapi",
    providerLabel: offer.sourceLabel || "Google Hotels",
    priceStatus: offer.priceStatus || "live",
    pricePerNightMinor: perNightMinor,
    pricePerNight: rupees(perNightMinor),
    perNightDerived: offer.pricePerNightMinor == null && derivedPerNight != null,
    totalMinor: offer.totalMinor ?? null,
    total: rupees(offer.totalMinor),
    taxesMinor: null,
    taxes: null,
    feesMinor: null,
    fees: null,
    taxesIncluded: null,
    breakfast: null,
    currency: offer.currency || "INR",
    availability: "unknown",
    cancellationPolicy: offer.cancellationPolicy || null,
    freeCancellation: offer.freeCancellation ?? null,
    cancellationUntil: offer.freeCancellationUntil || null,
    roomType: null,
    numGuests: offer.numGuests ?? null,
    deepLink: offer.deepLink || null,
    logo: offer.logo || null,
    nights: offer.nights ?? null,
    fetchedAt: offer.fetchedAt || null,
    ageSeconds: offer.fetchedAt
      ? Math.max(0, Math.round((Date.now() - new Date(offer.fetchedAt).getTime()) / 1000))
      : null,
  };
}

function normalizeImages(list, name) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => {
      if (!item) return null;
      if (typeof item === "string") return { url: item, alt: name };
      const url = item.url || item.original_image || item.thumbnail || null;
      if (!url) return null;
      return { url, thumb: item.thumb || item.thumbnail || url, alt: item.alt || name };
    })
    .filter(Boolean);
}

/**
 * One property, with every booking source Google Hotels published for the
 * requested dates. Details are cached by property token + dates + occupancy, so
 * opening the same card again does not spend a provider search.
 *
 * If the details request fails the stored search offers are still returned and
 * labelled; no price is invented.
 */
export async function getAccommodation(id, query = {}) {
  const row = await fetchHotelRow(sanitizeId(id));
  if (!row) return null;

  const nights = nightsBetween(query.checkIn, query.checkOut);
  const guests = {
    adults: Number(query.adults ?? 2),
    children: Number(query.children ?? 0),
    rooms: Number(query.rooms ?? 1),
  };

  const source =
    row.source ||
    row.offers?.[0]?.provider ||
    (String(row.source_id || "").startsWith("serpapi:") ? "serpapi" : null);
  const propertyToken =
    row.provider_id ||
    (String(row.source_id || "").startsWith("serpapi:")
      ? String(row.source_id).slice("serpapi:".length)
      : null);

  let details = null;
  let detailsError = null;

  if (source === "serpapi" && propertyToken && query.checkIn && query.checkOut) {
    try {
      details = await detailsFor("serpapi", {
        propertyToken,
        q: query.destination || row.area || "India",
        checkIn: query.checkIn,
        checkOut: query.checkOut,
        adults: guests.adults,
        children: guests.children,
        currency: "INR",
      });
    } catch (err) {
      detailsError = {
        code: err.code || "provider_error",
        message: err.message || "The hotel provider did not answer.",
        retryable: Boolean(err.retryable),
      };
      if (env.nodeEnv !== "test") console.error("[stays] details failed", err.message);
    }
  }

  const storedOffers = await offersForHotel(sanitizeId(id), row, query);
  const offers = details?.offers?.length
    ? details.offers.map(shapeDetailOffer)
    : storedOffers;

  const storedImages = parseJson(row.images, []);
  const images = details?.images?.length
    ? normalizeImages(details.images, row.name)
    : normalizeImages(storedImages, row.name);

  return {
    id: row.id,
    name: details?.name || row.name,
    type: row.property_type,
    propertyType: row.property_type || "hotel",
    category: details?.category || row.category || row.hotel_class || null,
    hotelClass: details?.hotelClass ?? row.hotel_class ?? null,
    description: details?.description || null,
    address: details?.address || row.address,
    area: row.area,
    lat: Number.isFinite(Number(details?.lat)) ? Number(details.lat) : row.lat,
    lng: Number.isFinite(Number(details?.lng)) ? Number(details.lng) : row.lng,
    rating: row.rating,
    reviews: row.review_count,
    amenities: details?.amenities?.length ? details.amenities : parseJson(row.amenities, []),
    images,
    nearby: details?.nearby || [],
    checkInTime: details?.checkInTime || null,
    checkOutTime: details?.checkOutTime || null,
    typicalPriceRange: details?.typicalPriceRange || null,
    isCurated: Boolean(Number(row.is_curated)),
    priceNote: row.price_note,
    estimatedPricePerNight: rupees(row.estimated_price_per_night_minor),
    offers,
    offersStatus: details?.offers?.length
      ? "live"
      : storedOffers.length
        ? "stored"
        : "none",
    offersFetchedAt: details?.fetchedAt || null,
    detailsError,
    cache: details?.cache
      ? {
          hit: Boolean(details.cache.hit),
          stale: Boolean(details.cache.stale),
          fetchedAt: details.cache.fetchedAt,
          ageSeconds: details.cache.fetchedAt
            ? Math.max(0, Math.round((Date.now() - new Date(details.cache.fetchedAt).getTime()) / 1000))
            : null,
        }
      : null,
    dates: {
      checkIn: query.checkIn || null,
      checkOut: query.checkOut || null,
      nights,
    },
    guests,
    bookingUrl: publicUrl(details?.bookingUrl) || publicUrl(row.website) || publicUrl(row.booking_url),
  };
}

/** Row lookup for the location-intelligence panel. */
export async function getHotelRow(id) {
  return fetchHotelRow(sanitizeId(id));
}

/**
 * Published nightly rates within a radius, used for honest area averages.
 * Only live/cached offers or explicit curated estimates count.
 */
export async function ratesNear(lat, lng, radiusM) {
  const stored = await hotelsNear(lat, lng, radiusM / 1000, { limit: 200 });
  const byId = new Map();
  for (const row of [...stored, ...hotelCache.values(), ...CURATED]) {
    if (Number.isFinite(Number(row.lat)) && Number.isFinite(Number(row.lng))) byId.set(row.id, row);
  }
  const out = [];
  for (const row of byId.values()) {
    if (haversine(lat, lng, row.lat, row.lng) > radiusM) continue;
    const live = (row.offers || [])
      .filter((o) => ["live", "cached"].includes(priceStatusFor(o)) && o.price_per_night_minor != null)
      .map((o) => Number(o.price_per_night_minor));
    const rate = live.length
      ? Math.min(...live)
      : row.estimated_price_per_night_minor != null
        ? Number(row.estimated_price_per_night_minor)
        : null;
    if (rate != null) out.push({ lat: row.lat, lng: row.lng, rate });
  }
  return out;
}
