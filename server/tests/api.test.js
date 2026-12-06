/**
 * Integration tests for the provider gateway.
 *
 * The API is started as a real process. Provider mirrors point at a closed
 * port, so any provider failure must surface as a named error instead of a
 * fabricated success. User data is client-side Firestore now, so these tests
 * cover the three things the server owns: auth verification, input validation,
 * and honest pricing.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";

const PORT = 8799;
const BASE = `http://127.0.0.1:${PORT}/api`;
let child;

async function waitForHealth(timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/health`);
      if (res.ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

before(async () => {
  child = spawn("node", ["--env-file-if-exists=.env", "server/index.js"], {
    env: {
      ...process.env,
      PORT: String(PORT),
      NODE_ENV: "test",
      AUTH_MODE: "firebase",
      FIREBASE_CLIENT_EMAIL: "",
      FIREBASE_PRIVATE_KEY: "",
      FIREBASE_SERVICE_ACCOUNT_FILE: "",
      SERPAPI_API_KEY: "",
      PLACES_PROVIDER: "osm",
      OVERPASS_URLS: "http://127.0.0.1:9/none",
      OSM_API_URL: "http://127.0.0.1:9/none",
      PROVIDER_TIMEOUT_MS: "1500",
    },
    stdio: "ignore",
  });
  const ok = await waitForHealth();
  assert.ok(ok, "API did not start");
});

after(async () => {
  if (child && !child.killed) {
    child.kill("SIGTERM");
    await once(child, "exit").catch(() => {});
  }
});

const json = async (res) => ({ status: res.status, body: await res.json() });

test("health reports Firebase as the backend", async () => {
  const { status, body } = await json(await fetch(`${BASE}/health`));
  assert.equal(status, 200);
  assert.equal(body.ok, true);
  assert.equal(body.backend, "firebase");
  assert.equal(body.auth, "firebase");
  assert.ok(["admin-connected", "admin-not-configured"].includes(body.firestore));
  assert.ok(body.providers.places);
});

test("config exposes categories but no secrets", async () => {
  const { status, body } = await json(await fetch(`${BASE}/config`));
  assert.equal(status, 200);
  assert.ok(body.categories.some((c) => c.slug === "restaurant"));
  assert.equal(body.googlePlacesKey, undefined);
  assert.equal(body.serpapiKey, undefined);
  assert.equal(JSON.stringify(body).includes("API_KEY"), false);
  assert.equal(body.backend, "firebase-firestore");
});

test("auth config names Firebase, not Supabase", async () => {
  const { status, body } = await json(await fetch(`${BASE}/auth/config`));
  assert.equal(status, 200);
  assert.equal(body.mode, "firebase");
  assert.equal(body.adminConfigured, false);
  assert.equal(body.supabaseUrl, undefined);
});

test("the demo session route is closed in Firebase mode", async () => {
  const { status, body } = await json(
    await fetch(`${BASE}/auth/session`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "someone@example.com" }),
    }),
  );
  assert.equal(status, 400);
  assert.equal(body.error, "use_firebase_auth");
});

test("protected routes reject a missing or forged bearer token", async () => {
  const anonymous = await fetch(`${BASE}/auth/me`);
  assert.equal(anonymous.status, 401);

  const usage = await fetch(`${BASE}/admin/usage`);
  assert.equal(usage.status, 401);

  // With no Admin credentials the token cannot be verified, so it must fail
  // closed rather than be trusted.
  const forged = await fetch(`${BASE}/admin/usage`, {
    headers: { authorization: "Bearer not-a-real-token" },
  });
  assert.equal(forged.status, 401);
});

test("stay search rejects impossible dates", async () => {
  const { status, body } = await json(
    await fetch(
      `${BASE}/accommodations/search?destination=Fort%20Kochi&checkIn=2026-12-23&checkOut=2026-12-20`,
    ),
  );
  assert.equal(status, 400);
  assert.match(body.details.join(" "), /Check-out must be after check-in/);
});

test("nearby search requires coordinates", async () => {
  const res = await fetch(`${BASE}/places/nearby`);
  assert.equal(res.status, 400);
});

test("curated rates are labelled estimated, never live", async () => {
  const { body } = await json(
    await fetch(
      `${BASE}/accommodations/search?lat=9.9658&lng=76.2422&checkIn=2026-12-20&checkOut=2026-12-23&adults=2`,
    ),
  );
  const curated = body.accommodations.filter((a) => a.isCurated);
  assert.ok(curated.length >= 1, "expected curated sample stays for Fort Kochi");
  for (const stay of curated) {
    assert.equal(stay.price.status, "estimated");
    assert.ok(stay.priceNote && /not a live rate/i.test(stay.priceNote));
    assert.equal(stay.offers.filter((o) => o.priceStatus === "live").length, 0);
  }
  const live = body.accommodations.flatMap((a) => a.offers).filter((o) => o.priceStatus === "live");
  assert.equal(live.length, 0, "no provider is configured, so no offer may claim to be live");
});

test("places search fails cleanly when the provider is unreachable", async () => {
  const started = Date.now();
  const res = await fetch(`${BASE}/places/nearby?lat=9.9658&lng=76.2422&radius=500`);
  const body = await res.json();
  if (res.status === 200) {
    assert.ok(Array.isArray(body.places));
    assert.ok(body.meta.attribution, "OSM attribution is required");
  } else {
    assert.equal(res.status, 502);
    assert.ok(body.provider, "the failing provider must be named");
    assert.ok(
      ["provider_error", "network_error", "timeout", "upstream_error"].includes(body.error),
    );
  }
  assert.ok(Date.now() - started < 20000);
});

test("unknown API routes return JSON 404", async () => {
  const { status, body } = await json(await fetch(`${BASE}/trips`));
  assert.equal(status, 404);
  assert.equal(body.error, "not_found");
});
