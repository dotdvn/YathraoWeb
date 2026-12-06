/**
 * Booking.com Demand API adapter (partner access required).
 *
 * Booking.com grants credentials per affiliate after approval; there is no
 * public self-service key. This module implements the documented
 * search -> offer shape so enabling it is a matter of filling env vars, and it
 * refuses to run (rather than guessing prices) when credentials are absent.
 *
 * We never scrape Booking.com or any other OTA.
 */
import { env } from "../../env.js";
import { request, ProviderError } from "../../lib/http.js";

export const id = "booking";
export const label = "Booking.com";
export const configured = () =>
  Boolean(env.bookingApiKey && env.bookingApiSecret && env.bookingAffiliateId);

const BASE = "https://demandapi.booking.com/3.1";

let token = null;
let tokenExpiry = 0;

async function accessToken() {
  if (token && Date.now() < tokenExpiry - 60_000) return token;
  const basic = Buffer.from(`${env.bookingApiKey}:${env.bookingApiSecret}`).toString("base64");
  const data = await request(`${BASE}/oauth2/token`, {
    provider: "booking",
    endpoint: "oauth2",
    method: "POST",
    headers: {
      authorization: `Basic ${basic}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
    retries: 1,
  });
  token = data.access_token;
  tokenExpiry = Date.now() + (Number(data.expires_in) || 3600) * 1000;
  return token;
}

const minor = (v) => (v === undefined || v === null ? null : Math.round(Number(v) * 100));

export async function searchHotels({
  lat,
  lng,
  radius = 10,
  checkIn,
  checkOut,
  adults = 2,
  children = 0,
  rooms = 1,
  currency = "INR",
}) {
  if (!configured()) {
    throw new ProviderError("Booking.com partner credentials are not configured", {
      provider: "booking",
      code: "not_configured",
    });
  }
  const auth = {
    authorization: `Bearer ${await accessToken()}`,
    "x-affiliate-id": env.bookingAffiliateId,
  };

  const body = {
    booker: { country: "in", platform: "desktop", travel_purpose: "leisure" },
    checkin: checkIn,
    checkout: checkOut,
    city: null,
    coordinates: { latitude: lat, longitude: lng, radius },
    guests: { number_of_adults: adults, number_of_rooms: rooms, children_ages: [] },
    currency,
    extras: ["extra_charges"],
    rows: 30,
  };
  if (children > 0) body.guests.children_ages = Array(children).fill(8);

  const data = await request(`${BASE}/accommodations/search`, {
    provider: "booking",
    endpoint: "accommodations-search",
    method: "POST",
    headers: { ...auth, "content-type": "application/json" },
    body: JSON.stringify(body),
  });

  return {
    hotels: (data.data || [])
      .map((item) => {
        const p = item.property || {};
        const price = item.price || {};
        return {
          property: {
            providerId: p.id,
            name: p.name,
            lat: Number(p.location?.coordinates?.latitude),
            lng: Number(p.location?.coordinates?.longitude),
            address: p.location?.address || null,
            rating: p.review_score ? Number(p.review_score) : null,
            reviewCount: p.review_count || null,
            images: (p.photos || []).map((ph) => ph.url).slice(0, 6),
            amenities: (p.amenities || []).map((a) => a.id),
          },
          offers: [
            {
              provider: "booking",
              providerOfferId: item.id,
              pricePerNightMinor: minor(price.amount_per_night),
              totalMinor: minor(price.amount),
              taxesMinor: minor(price.taxes_and_fees),
              feesMinor: minor(price.extra_charges),
              currency: price.currency || currency,
              cancellationPolicy: item.cancellation?.description || null,
              availability: item.available === false ? "unavailable" : "available",
              priceStatus: "live",
              deepLink: item.deeplink || null,
              roomType: item.room?.name || null,
              fetchedAt: new Date().toISOString(),
            },
          ],
        };
      })
      .filter((h) => h.property.name && Number.isFinite(h.property.lat)),
    attribution: "Rates via Booking.com",
  };
}

export const search = searchHotels;
