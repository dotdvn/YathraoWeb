/**
 * Expedia Rapid API adapter (partner access required).
 *
 * Rapid uses an API key plus a per-request signature derived from the shared
 * secret. Credentials are issued to approved affiliates only, so the adapter
 * stays inert until EXPEDIA_API_KEY and EXPEDIA_SHARED_SECRET exist.
 */
import { createHash } from "node:crypto";
import { env } from "../../env.js";
import { request, ProviderError } from "../../lib/http.js";

export const id = "expedia";
export const label = "Expedia";
export const configured = () => Boolean(env.expediaApiKey && env.expediaSharedSecret);

const BASE = "https://services.expediapartnercentral.com";

function authHeaders() {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = createHash("sha512")
    .update(env.expediaApiKey + env.expediaSharedSecret + timestamp)
    .digest("hex");
  return {
    authorization: `EAN APIKey=${env.expediaApiKey},Signature=${signature},timestamp=${timestamp}`,
    accept: "application/json",
  };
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
}) {
  if (!configured()) {
    throw new ProviderError("Expedia Rapid credentials are not configured", {
      provider: "expedia",
      code: "not_configured",
    });
  }
  const geo = await request(
    `https://geocoding.expediacontent.com/v1/properties?lg=en-US&lat=${lat}&lng=${lng}&radius=${radius}&type=km&maxresults=25`,
    { provider: "expedia", endpoint: "geocode", headers: authHeaders() },
  );

  const ids = (geo.nearbyProperties || []).map((p) => p.eanPropertyId).slice(0, 20);
  if (!ids.length) return { hotels: [], attribution: "Rates via Expedia" };

  const occupancy = Array.from({ length: rooms }, () => ({
    adults,
    children: children ? [8] : [],
  }));
  const params = new URLSearchParams({
    checkin: checkIn,
    checkout: checkOut,
    currency: "INR",
    language: "en-US",
    occupancy: JSON.stringify(occupancy),
    propertyId: ids.join(","),
    include: "hotelDetails,roomDetails",
    salesChannel: "website",
    partnerPointOfSale: "in",
  });

  const data = await request(`${BASE}/v3/properties/availability?${params}`, {
    provider: "expedia",
    endpoint: "availability",
    headers: authHeaders(),
  });

  return {
    hotels: (data.propertyAvailability || []).slice(0, 20).map((p) => {
      const cheapest = (p.rooms || [])
        .flatMap((r) => r.rates || [])
        .filter((r) => r.amount?.request?.amount)
        .sort((a, b) => Number(a.amount.request.amount) - Number(b.amount.request.amount))[0];
      const amount = cheapest?.amount?.request?.amount;
      return {
        property: {
          providerId: p.propertyId,
          name: p.propertyName,
          lat: Number(p.latitude),
          lng: Number(p.longitude),
          address: p.address?.line1 || null,
          rating: p.reviews?.value ? Number(p.reviews.value) : null,
          reviewCount: p.reviews?.count || null,
          images: (p.photos || []).slice(0, 4).map((ph) => ph.url),
          amenities: p.amenities || [],
        },
        offers: cheapest
          ? [
              {
                provider: "expedia",
                providerOfferId: cheapest.id,
                pricePerNightMinor: minor(amount),
                totalMinor: minor(cheapest.amount?.request?.amount),
                taxesMinor: minor(cheapest.amount?.request?.taxes?.amount),
                feesMinor: minor(cheapest.amount?.request?.fees?.amount),
                currency: "INR",
                cancellationPolicy: cheapest.refundable ? "Refundable rate" : "Non-refundable rate",
                availability: "available",
                priceStatus: "live",
                deepLink: p.detailsUrl || null,
                roomType: cheapest.roomName || null,
                fetchedAt: new Date().toISOString(),
              },
            ]
          : [],
      };
    }),
    attribution: "Rates via Expedia Rapid API",
  };
}

export const search = searchHotels;
