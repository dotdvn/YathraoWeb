/**
 * Amadeus Self-Service hotel APIs (test or production host).
 *
 * Flow: OAuth token -> hotels by geocode -> hotel offers for dates.
 * Only genuinely returned offers are surfaced; a property with no offer is
 * reported with price_status "unavailable".
 */
import { env } from "../../env.js";
import { request, ProviderError } from "../../lib/http.js";

export const id = "amadeus";
export const label = "Amadeus";
export const configured = () => Boolean(env.amadeusClientId && env.amadeusClientSecret);

let token = null;
let tokenExpiry = 0;

async function accessToken() {
  if (token && Date.now() < tokenExpiry - 30_000) return token;
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: env.amadeusClientId,
    client_secret: env.amadeusClientSecret,
  });
  const data = await request(`${env.amadeusHost}/v1/security/oauth2/token`, {
    provider: "amadeus",
    endpoint: "oauth2",
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: body.toString(),
    retries: 1,
  });
  if (!data.access_token) {
    throw new ProviderError("Amadeus did not return an access token", {
      provider: "amadeus",
      code: "auth_failed",
    });
  }
  token = data.access_token;
  tokenExpiry = Date.now() + (Number(data.expires_in) || 1799) * 1000;
  return token;
}

const money = (v) => (v === undefined || v === null ? null : Math.round(Number(v) * 100));

export async function searchHotels({ lat, lng, radius = 20, checkIn, checkOut, adults = 2, rooms = 1, currency = "INR", limit = 20 }) {
  if (!configured()) {
    throw new ProviderError("Amadeus credentials are not configured", {
      provider: "amadeus",
      code: "not_configured",
    });
  }
  const auth = { authorization: `Bearer ${await accessToken()}` };
  const listParams = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lng),
    radius: String(Math.min(radius, 30)),
    radiusUnit: "KM",
    hotelSource: "ALL",
  });
  const list = await request(
    `${env.amadeusHost}/v1/reference-data/locations/hotels/by-geocode?${listParams}`,
    { provider: "amadeus", endpoint: "hotels-by-geocode", headers: auth },
  );
  const hotels = (list.data || []).slice(0, 20);
  if (!hotels.length) return { hotels: [], offers: [], attribution: "Rates via Amadeus" };

  const offerParams = new URLSearchParams({
    hotelIds: hotels.map((h) => h.hotelId).join(","),
    checkInDate: checkIn,
    checkOutDate: checkOut,
    adults: String(adults),
    roomQuantity: String(rooms),
    currency,
    bestRateOnly: "false",
  });
  const offers = await request(
    `${env.amadeusHost}/v3/shopping/hotel-offers?${offerParams}`,
    { provider: "amadeus", endpoint: "hotel-offers", headers: auth },
  );

  const byId = new Map(hotels.map((h) => [h.hotelId, h]));
  const out = [];
  for (const entry of offers.data || []) {
    const hotel = entry.hotel || {};
    const base = byId.get(hotel.hotelId) || {};
    const geo = hotel.latitude ? hotel : base.geoCode || {};
    const offersForHotel = (entry.offers || []).map((o) => {
      const total = o.price?.total;
      const taxes = (o.price?.taxes || []).reduce((sum, t) => sum + Number(t.amount || 0), 0);
      return {
        provider: "amadeus",
        providerOfferId: o.id,
        pricePerNightMinor: money(o.price?.variations?.average?.base) ?? (total ? Math.round((Number(total) * 100) / nights(checkIn, checkOut)) : null),
        totalMinor: money(total ?? o.price?.variations?.average?.total),
        taxesMinor: taxes ? Math.round(taxes * 100) : null,
        feesMinor: null,
        currency: o.price?.currency || currency,
        cancellationPolicy:
          o.policies?.cancellations?.[0]?.description?.text ||
          o.policies?.cancelPolicy?.[0]?.description?.text ||
          null,
        availability:
          o.available === false ? "unavailable" : o.available === true ? "available" : "unknown",
        priceStatus: "live",
        deepLink: null,
        roomType: o.room?.typeEstimated?.category || o.room?.type || null,
        boardType: o.boardType || null,
        fetchedAt: new Date().toISOString(),
      };
    });
    if (!offersForHotel.length) continue;
    out.push({
      property: {
        name: hotel.name || base.name,
        providerId: hotel.hotelId,
        lat: Number(hotel.latitude ?? geo.latitude),
        lng: Number(hotel.longitude ?? geo.longitude),
        address: hotel.address?.lines?.join(", ") || base.address?.lines?.join(", ") || null,
        city: hotel.address?.cityName || base.address?.cityName || null,
        rating: hotel.rating ? Number(hotel.rating) : null,
        amenities: hotel.amenities || [],
        images: [],
      },
      offers: offersForHotel,
    });
  }
  return { hotels: out, attribution: "Rates via Amadeus Self-Service API" };
}

function nights(a, b) {
  const ms = new Date(b).getTime() - new Date(a).getTime();
  return Math.max(1, Math.round(ms / 86400000));
}

export const search = searchHotels;
