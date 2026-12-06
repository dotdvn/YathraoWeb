/**
 * Outbound HTTP with timeouts, Retry-After handling, exponential backoff and
 * per-host rate limiting. Every provider call must go through this module so
 * usage is observable and failures are uniform.
 */
import { env } from "../env.js";
import { logUsage } from "./usage.js";

export class ProviderError extends Error {
  constructor(message, { provider, code = "provider_error", status, retryable = false, detail } = {}) {
    super(message);
    this.name = "ProviderError";
    this.provider = provider;
    this.code = code;
    this.status = status;
    this.retryable = retryable;
    this.detail = detail;
  }
  toJSON() {
    return {
      error: "provider_error",
      provider: this.provider,
      code: this.code,
      message: this.message,
      status: this.status,
      retryable: this.retryable,
    };
  }
}

const buckets = new Map();

/** Simple sliding-window limiter, per provider host. */
function takeToken(host, perMinute) {
  const now = Date.now();
  const windowStart = now - 60_000;
  const hits = (buckets.get(host) || []).filter((t) => t > windowStart);
  if (hits.length >= perMinute) {
    const waitMs = hits[0] + 60_000 - now;
    const err = new ProviderError(`Rate limit for ${host} reached`, {
      provider: host,
      code: "rate_limited",
      status: 429,
      retryable: true,
    });
    err.retryAfterMs = Math.max(waitMs, 250);
    throw err;
  }
  hits.push(now);
  buckets.set(host, hits);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * @param {string} url
 * @param {object} opts
 * @param {string} opts.provider provider id used for logging and cache scoping
 * @param {string} [opts.endpoint] short endpoint label for logs
 * @param {number} [opts.ratePerMinute]
 * @param {number} [opts.retries]
 */
export async function request(url, opts = {}) {
  const {
    provider = new URL(url).host,
    endpoint = "",
    method = "GET",
    headers = {},
    body,
    ratePerMinute = env.rateLimitPerMinute,
    retries = 2,
    timeoutMs = env.requestTimeoutMs,
    expect = "auto",
  } = opts;

  let attempt = 0;
  let lastError;
  takeToken(provider, ratePerMinute);

  while (attempt <= retries) {
    const started = Date.now();
    try {
      const res = await fetch(url, {
        method,
        headers: {
          "user-agent": env.osmUserAgent,
          ...headers,
        },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      const latency = Date.now() - started;
      const text = await res.text();

      if (!res.ok) {
        const retryable = res.status === 429 || res.status >= 500;
        logUsage({ provider, endpoint, status: res.status, latencyMs: latency });
        if (retryable && attempt < retries) {
          const retryAfter = Number(res.headers.get("retry-after"));
          const wait = Number.isFinite(retryAfter)
            ? Math.min(retryAfter * 1000, 8000)
            : Math.min(500 * 2 ** attempt + Math.random() * 250, 8000);
          await sleep(wait);
          attempt += 1;
          continue;
        }
        throw new ProviderError(
          `${provider} responded ${res.status}`,
          {
            provider,
            status: res.status,
            code: res.status === 429 ? "rate_limited" : "upstream_error",
            retryable,
            detail: text.slice(0, 300),
          },
        );
      }

      logUsage({ provider, endpoint, status: res.status, latencyMs: latency });
      if (expect === "text") return text;
      try {
        return JSON.parse(text);
      } catch {
        throw new ProviderError(`${provider} returned invalid JSON`, {
          provider,
          code: "invalid_response",
          status: res.status,
        });
      }
    } catch (err) {
      lastError = err;
      if (err?.name === "TimeoutError" || err?.name === "AbortError") {
        logUsage({ provider, endpoint, status: 0, latencyMs: Date.now() - started, detail: "timeout" });
        if (attempt < retries) {
          await sleep(400 * 2 ** attempt);
          attempt += 1;
          continue;
        }
        throw new ProviderError(`${provider} timed out`, {
          provider,
          code: "timeout",
          retryable: true,
        });
      }
      if (err instanceof ProviderError) {
        if (err.retryable && attempt < retries) {
          await sleep(500 * 2 ** attempt + Math.random() * 200);
          attempt += 1;
          continue;
        }
        throw err;
      }
      if (attempt < retries) {
        await sleep(400 * 2 ** attempt);
        attempt += 1;
        continue;
      }
      throw new ProviderError(`${provider} request failed`, {
        provider,
        code: "network_error",
        detail: String(err?.message || err).slice(0, 200),
        retryable: true,
      });
    }
  }
  throw lastError;
}
