/**
 * Provider cache.
 *
 * Entries live in the server-only `searchCache` collection (written with the
 * Admin SDK, which bypasses rules; clients are denied in firestore.rules) and
 * in a small in-process map so repeated searches do not even read Firestore.
 * Without a service account the memory map alone keeps the app working.
 *
 * TTLs respect provider terms: Google Places details are short-lived, OSM data
 * may be cached with attribution, SerpApi's own cache is hourly.
 */
import { adminDb } from "./firebase.js";
import { env } from "../env.js";
import { logUsage } from "./usage.js";
import { ProviderError } from "./http.js";

const memory = new Map();
const MAX_MEMORY_ENTRIES = 400;

const docId = (provider, key) =>
  `${provider}__${key}`.replace(/[^\w.:-]/g, "_").slice(0, 500);

function trimMemory() {
  if (memory.size <= MAX_MEMORY_ENTRIES) return;
  const drop = memory.size - MAX_MEMORY_ENTRIES;
  let i = 0;
  for (const key of memory.keys()) {
    memory.delete(key);
    if (++i >= drop) break;
  }
}

export async function cacheGet(provider, key) {
  const id = docId(provider, key);
  const local = memory.get(id);
  if (local && Number(local.expires_at) > Date.now()) return local;

  const db = adminDb();
  if (!db) return local || null;

  try {
    const snap = await db.collection("searchCache").doc(id).get();
    if (!snap.exists) return null;
    const data = snap.data();
    const row = {
      provider,
      cache_key: key,
      payload: JSON.stringify(data.payload),
      status: "ok",
      fetched_at: Number(data.fetchedAt) || 0,
      expires_at: Number(data.expiresAt) || 0,
      hits: Number(data.hits) || 0,
    };
    memory.set(id, row);
    trimMemory();
    return row;
  } catch {
    return local || null;
  }
}

export async function cachePut(provider, key, value, ttlSeconds) {
  const at = Date.now();
  const expiresAt = at + ttlSeconds * 1000;
  const id = docId(provider, key);
  memory.set(id, {
    provider,
    cache_key: key,
    payload: JSON.stringify(value),
    status: "ok",
    fetched_at: at,
    expires_at: expiresAt,
    hits: 0,
  });
  trimMemory();

  const db = adminDb();
  if (!db) return;
  db.collection("searchCache")
    .doc(id)
    .set(
      {
        provider,
        key,
        payload: value,
        fetchedAt: at,
        expiresAt,
        ttlSeconds,
        updatedAt: new Date(at).toISOString(),
      },
      { merge: true },
    )
    .catch(() => {
      /* cache writes are best effort */
    });
}

async function bumpHits(provider, key) {
  const id = docId(provider, key);
  const local = memory.get(id);
  if (local) local.hits = Number(local.hits || 0) + 1;
}

/**
 * @template T
 * @param {object} o
 * @param {string} o.provider
 * @param {string} o.key
 * @param {number} o.ttlSeconds
 * @param {() => Promise<T>} o.load
 * @param {number} [o.staleSeconds] allowed age past expiry when the provider fails
 * @returns {Promise<{value:T, cache:{hit:boolean, stale:boolean, fetchedAt:string}}>}
 */
export async function cached({
  provider,
  key,
  ttlSeconds = env.cacheTtlPlaces,
  staleSeconds = 0,
  load,
}) {
  const row = await cacheGet(provider, key);
  const at = Date.now();
  if (row) {
    const expires = Number(row.expires_at);
    if (expires > at) {
      await bumpHits(provider, key);
      logUsage({ provider, endpoint: key, status: 200, latencyMs: 0, cacheHit: true });
      return {
        value: JSON.parse(row.payload),
        cache: {
          hit: true,
          stale: false,
          fetchedAt: new Date(Number(row.fetched_at)).toISOString(),
        },
      };
    }
  }

  try {
    const value = await load();
    await cachePut(provider, key, value, ttlSeconds);
    return {
      value,
      cache: { hit: false, stale: false, fetchedAt: new Date().toISOString() },
    };
  } catch (err) {
    if (row && staleSeconds > 0 && Number(row.fetched_at) + staleSeconds * 1000 > at) {
      return {
        value: JSON.parse(row.payload),
        cache: {
          hit: true,
          stale: true,
          fetchedAt: new Date(Number(row.fetched_at)).toISOString(),
        },
      };
    }
    if (err instanceof ProviderError) throw err;
    throw new ProviderError("Provider request failed", {
      provider,
      code: "provider_error",
      detail: String(err?.message || err).slice(0, 200),
    });
  }
}
