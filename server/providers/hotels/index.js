/**
 * Hotel provider registry. Providers are tried in order and only those with
 * credentials run. A provider that is not configured is reported by name so the
 * UI can explain exactly what is missing instead of inventing a rate.
 *
 * SerpApi is the primary Google Hotels source. SearchApi is prepared as a
 * backup adapter but is not in the active list until its credentials and terms
 * are verified (see `searchapi.js`).
 */
import * as amadeus from "./amadeus.js";
import * as booking from "./booking.js";
import * as expedia from "./expedia.js";
import * as serpapi from "./serpapi.js";
import * as searchapi from "./searchapi.js";
import { ProviderError } from "../../lib/http.js";

export const HOTEL_PROVIDERS = [serpapi, amadeus, booking, expedia];

/** Adapters that exist but are not enabled yet, with the reason. */
export const PLANNED_PROVIDERS = [
  {
    id: searchapi.id,
    label: searchapi.label,
    configured: false,
    status: "not-verified",
    note: "Backup Google Hotels source. Hidden until credentials, terms and responses are verified.",
  },
];

export const hotelProviderStatus = () =>
  HOTEL_PROVIDERS.map((p) => ({
    id: p.id,
    label: p.label,
    configured: p.configured(),
    supportsDetails: Boolean(p.supportsDetails),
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
  const cache = {};

  results.forEach((res, i) => {
    const provider = configured[i];
    if (res.status === "fulfilled") {
      const value = res.value;
      if (Array.isArray(value.hotels)) {
        hotels.push(...value.hotels);
      }
      if (value.hotels?.length) used.push(provider.id);
      if (value.cache) cache[provider.id] = value.cache;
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
    planned: PLANNED_PROVIDERS,
    cache,
  };
}

export const providerById = (id) => HOTEL_PROVIDERS.find((p) => p.id === id);

/**
 * Property-level offers for one provider. Only providers that declare
 * `supportsDetails` are asked; the caller falls back to stored data otherwise.
 */
export async function detailsFor(providerId, params) {
  const provider = providerById(providerId);
  if (!provider) {
    throw new ProviderError(`Unknown hotel provider: ${providerId}`, {
      provider: providerId,
      code: "unknown_provider",
      retryable: false,
    });
  }
  if (!provider.supportsDetails || typeof provider.details !== "function") {
    throw new ProviderError(`${provider.label} does not publish property-level offers.`, {
      provider: provider.id,
      code: "details_unsupported",
      retryable: false,
    });
  }
  if (!provider.configured()) {
    throw new ProviderError(`${provider.label} is not configured.`, {
      provider: provider.id,
      code: "not_configured",
      retryable: false,
    });
  }
  return provider.details(params);
}
