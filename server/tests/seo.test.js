/**
 * SEO contract tests for the production server.
 *
 * These run against the real Express app (no browser) and check what a crawler
 * receives: the sitemap is valid XML, lists only public pages, has no private
 * route, robots.txt allows the public assets and names the sitemap, and unknown
 * paths return a true 404 instead of a 200 soft 404.
 */
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildSitemap } from "../seo/sitemap.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const PORT = 8798;
const BASE = `http://127.0.0.1:${PORT}`;
let child;

async function waitForServer(timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(`${BASE}/api/health`);
      if (res.ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

before(async () => {
  child = spawn(process.execPath, ["--env-file-if-exists=.env", "server/index.js"], {
    cwd: root,
    env: { ...process.env, PORT: String(PORT), NODE_ENV: "production" },
    stdio: "ignore",
  });
  const ok = await waitForServer();
  if (!ok) throw new Error("server did not start");
});

after(() => {
  child?.kill();
});

test("sitemap lists only public pages and has no duplicates", () => {
  const xml = buildSitemap();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 6, "expected the home, explore, stays and guide pages");
  assert.equal(new Set(locs).size, locs.length, "duplicate URL in sitemap");
  for (const loc of locs) {
    assert.ok(loc.startsWith("https://yathrao.com/"), `not on the canonical domain: ${loc}`);
    assert.ok(!/\?/.test(loc), `query string in sitemap: ${loc}`);
  }
  const privatePrefixes = [
    "/plan", "/start", "/eat", "/budget", "/trips", "/journal", "/profile",
    "/command", "/dashboard", "/variants", "/playback", "/alerts", "/calendar",
    "/checklist", "/nearby", "/share", "/cover", "/offline", "/login", "/signup", "/s/",
  ];
  for (const loc of locs) {
    const path = loc.replace("https://yathrao.com", "");
    assert.ok(
      !privatePrefixes.some((prefix) => path.startsWith(prefix)),
      `private page in sitemap: ${loc}`,
    );
  }
});

test("sitemap XML is well formed and served as XML", async () => {
  const res = await fetch(`${BASE}/sitemap.xml`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /application\/xml/);
  const body = await res.text();
  assert.ok(body.startsWith('<?xml version="1.0" encoding="UTF-8"?>'));
  assert.match(body, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  assert.ok(body.includes("https://yathrao.com/"), "home URL missing");
  // Every <loc> must be inside a <url>: a cheap structure check without an XML lib.
  assert.equal((body.match(/<url>/g) || []).length, (body.match(/<\/url>/g) || []).length);
});

test("committed public sitemap matches what the server generates", () => {
  const committed = readFileSync(join(root, "public", "sitemap.xml"), "utf8");
  assert.equal(committed, buildSitemap());
});

test("robots.txt allows public assets and names the sitemap", async () => {
  const res = await fetch(`${BASE}/robots.txt`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /text\/plain/);
  const body = await res.text();
  assert.match(body, /Allow: \//);
  assert.match(body, /Disallow: \/plan/);
  assert.match(body, /Disallow: \/profile/);
  assert.match(body, /Sitemap: https:\/\/yathrao\.com\/sitemap\.xml/);
  // It must not block the stylesheet, fonts, images or the app shell.
  for (const asset of ["/assets/", "/fonts/", "/images/"]) {
    assert.ok(!body.includes(`Disallow: ${asset}`), `robots blocks ${asset}`);
  }
});

test("unknown paths return a real 404 JSON, not the app shell", async () => {
  const res = await fetch(`${BASE}/this-page-does-not-exist`);
  assert.equal(res.status, 404);
  assert.match(res.headers.get("content-type") || "", /application\/json/);
  const raw = await res.text();
  const body = JSON.parse(raw);
  assert.equal(body.error, "not_found");
  assert.match(body.message, /this-page-does-not-exist/);
  assert.ok(!raw.includes('id="root"'), "a 404 must not return the app shell");
});

test("unknown plan/print page is a 404", async () => {
  const res = await fetch(`${BASE}/plan/print/x`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.error, "not_found");
});

test("private app routes are served to browsers but not in the sitemap", async () => {
  const res = await fetch(`${BASE}/plan`);
  assert.equal(res.status, 200, "the app must still render the planner");
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  assert.ok(!sitemap.includes("/plan"), "sitemap must not list the planner");
});

test("public pages are reachable and return the app shell", async () => {
  const paths = [
    "/",
    "/explore",
    "/stays",
    "/about",
    "/legal",
    "/travel-planner",
    "/travel-itinerary-planner",
    "/kerala-trip-planner",
    "/india-trip-planner",
    "/travel-planning-guide",
  ];
  for (const path of paths) {
    const res = await fetch(`${BASE}${path}`);
    assert.equal(res.status, 200, `${path} should load`);
    const html = await res.text();
    assert.match(html, /<div id="root">/, `${path} should be the SPA shell`);
  }
});

test("a destination guide is served with its route in the shell", async () => {
  const res = await fetch(`${BASE}/explore/munnar`);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<div id="root">/);
  assert.ok(buildSitemap().includes("/explore/munnar"));
});

test("sitemap includes every public travel-planning page", () => {
  const xml = buildSitemap();
  for (const path of [
    "/travel-planner",
    "/travel-itinerary-planner",
    "/kerala-trip-planner",
    "/india-trip-planner",
    "/travel-planning-guide",
  ]) {
    assert.ok(xml.includes(`<loc>https://yathrao.com${path}</loc>`), `missing ${path}`);
  }
});

test("the sitemap has no lastmod invented from file mtimes", () => {
  const xml = buildSitemap();
  assert.equal((xml.match(/<lastmod>/g) || []).length, 0, "no unreliable dates are claimed");
});
