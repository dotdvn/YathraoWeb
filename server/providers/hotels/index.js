/**
 * Hotel provider registry. Providers are tried in order and only those with
 * credentials run. A provider that is not configured is reported by name so the
 * UI can explain exactly what is missing instead of inventing a rate.
 */
import * as amadeus from "./amadeus.js";
import * as booking from "./booking.js";
import * as expedia from "./expedia.js";
import * as serpapi from "./serpapi.js";

export const HOTEL_PROVIDERS = [serpapi, amadeus, booking, expedia];

export const hotelProviderStatus = () =>
  HOTEL_PROVIDERS.map((p) => ({
    id: p.id,
    label: p.label,
    configured: p.configured(),
  }));

/**
 * Query every configured provider. Failures are collected, never fatal: one
 * provider being down must not hide another's real offers.
 *
 * SerpApi is tried first (it returns Google Hotels results directly), then the
 * other providers in order. A provider that hits its quota or fails is reported
 * by name so the UI can explain the gap instead of inventing a rate.
 */
export async function searchAll(params) {
  const configured = HOTEL_PROVIDERS.filter((p) => p.configured());
  const results = await Promise.allSettled(configured.map((p) => p.search(params)));
  const hotels = [];
  const errors = [];
  const used = [];

  results.forEach((res, i) => {
    const provider = configured[i];
    if (res.status === "fulfilled") {
      const value = res.value;
      if (Array.isArray(value.hotels)) {
        hotels.push(...value.hotels);
      }
      if (value.hotels?.length) used.push(provider.id);
    } else {
      errors.push({
        provider: provider.id,
        code: res.reason?.code || "provider_error",
        message: res.reason?.message || "Provider failed",
        retryable: Boolean(res.reason?.retryable),
      });
    }
  });

  return {
    hotels,
    errors,
    providersUsed: [...new Set(used)],
    unconfigured: HOTEL_PROVIDERS.filter((p) => !p.configured()).map((p) => ({
      id: p.id,
      label: p.label,
    })),
  };
}

export const providerById = (id) => HOTEL_PROVIDERS.find((p) => p.id === id);
