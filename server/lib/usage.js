/**
 * Provider call log. Kept in a bounded in-memory ring so the diagnostics
 * endpoint works without a database; nothing here is billing data.
 */
const MAX = 500;
const ring = [];

export function logUsage({ provider, endpoint, status, latencyMs, cacheHit = false, detail }) {
  ring.unshift({
    provider,
    endpoint: endpoint || "",
    status: status || 0,
    latency_ms: latencyMs || 0,
    cache_hit: Boolean(cacheHit),
    detail: detail || null,
    created_at: new Date().toISOString(),
  });
  if (ring.length > MAX) ring.length = MAX;
}

export async function recentUsage(limit = 50) {
  return ring.slice(0, Math.min(Math.max(Number(limit) || 50, 1), MAX));
}
