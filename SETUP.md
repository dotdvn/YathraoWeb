# Yathrao — Firebase setup and architecture

Yathrao now runs on **Firebase**: Firebase Authentication for sessions, Cloud
Firestore for data, and a small Node/Express gateway for anything that needs a
secret (SerpApi, Google Places, Nominatim/Overpass). The frontend is unchanged —
same pages, components and design.

```
Browser (React SPA)
├── Firebase Auth ............ email/password, Google, password reset
├── Firestore SDK ............ profiles, trips, days, items, expenses, saved places
│                              (authorised by firestore.rules, not by the server)
└── /api (Node gateway)
    ├── Firebase Admin ....... verifies ID tokens, writes the public catalog
    ├── SerpApi Google Hotels  server-side only, cached in searchCache
    ├── Nominatim + Overpass .. geocoding and places (no key)
    └── /places/photo ........ Google Places photo proxy (key never exposed)
```

Why the split: user data is written straight to Firestore so the app works on
the free plan with no always-on compute, and the rules are the authorisation
layer. Anything involving a paid API key stays in the Node process.

---

## 1. Quick start

```bash
npm install
# fill .env (the Firebase web config for yathrao is already there)
npm run dev:all        # API on 127.0.0.1:8787 + Vite on 127.0.0.1:5173
```

Other scripts:

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite only (proxies `/api` to 8787) |
| `npm run api` | Provider gateway only |
| `npm run build` | Production SPA into `dist/` (served by the API) |
| `npm start` | Production API + `dist/` |
| `npm run test:api` | Provider gateway + auth integration tests |
| `npm run seed:firebase` | Seed destinations, places and curated hotels |
| `npm run rules:deploy` | Deploy Firestore rules + indexes (uses `npx firebase-tools`, no global install) |
| `npm run storage:deploy` | Deploy Storage rules (only after enabling Storage on Blaze) |

---

## 2. Firebase console setup

1. **Create/choose the project** — `yathrao` (already in `.env`).
2. **Authentication → Sign-in method**
   - Enable **Email/Password**.
   - Enable **Google** (pick a support email; the OAuth client is created for you).
   - **Authentication → Settings → Authorized domains**: `localhost` is already
     there; add your deployed domain when you have one.
3. **Firestore Database** — Create database → **Production mode** → choose a
   region near your users (`asia-south1` for India). Do not use test mode.
4. **Deploy the rules** (this is what makes trips private):

   ```bash
   npx firebase-tools login
   npx firebase-tools use --add        # pick the yathrao project, alias "default"
   npm run rules:deploy
   ```

   Or paste `firestore.rules` into Firestore → Rules in the console, and
   `storage.rules` into Storage → Rules if you enable Storage.
5. **Service account for the API** — Project settings → **Service accounts** →
   *Generate new private key*. Save the JSON **outside the repo**, then either:

   ```env
   FIREBASE_SERVICE_ACCOUNT_FILE=/home/you/.config/yathrao/service-account.json
   ```

   or copy the three fields into `.env`:

   ```env
   FIREBASE_PROJECT_ID=yathrao
   FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@yathrao.iam.gserviceaccount.com
   FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
   ```

   The Admin SDK only *verifies tokens* and *writes the public catalog*. It is
   not a Cloud Function and **does not require Blaze**.
6. **Seed the public catalog** (destinations, curated places and hotels):

   ```bash
   npm run seed:firebase
   ```
7. **(Optional) Storage** — see section 8. Not needed for auth, trips or search.

If the service account is missing, the app still signs in (the browser holds the
session) and trips still save; the server just cannot verify tokens for
`/api/admin/usage` and caches provider results in memory only.

---

## 3. Environment variables

Copy `.env.example` and fill what you need. The important ones:

| Variable | Where | Purpose |
| --- | --- | --- |
| `VITE_FIREBASE_API_KEY` | browser | Firebase web config (public by design) |
| `VITE_FIREBASE_AUTH_DOMAIN` | browser | `yathrao.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | browser | `yathrao` |
| `VITE_FIREBASE_STORAGE_BUCKET` | browser | `yathrao.firebasestorage.app` |
| `VITE_FIREBASE_APP_ID` | browser | web app id |
| `FIREBASE_PROJECT_ID` | server | Admin project id |
| `FIREBASE_CLIENT_EMAIL` | server | **private** service account email |
| `FIREBASE_PRIVATE_KEY` | server | **private** service account key |
| `FIREBASE_SERVICE_ACCOUNT_FILE` | server | alternative to the two above |
| `SERPAPI_API_KEY` | server | Google Hotels; free 250 searches/month |
| `GOOGLE_PLACES_API_KEY` | server | only when `PLACES_PROVIDER=google` |
| `OSM_USER_AGENT` | server | a real contact string; required by OSM policy |
| `AUTH_MODE` | server | `firebase` (default) or `local` demo |

Never prefix a secret with `VITE_`: Vite inlines those into the browser bundle.
The web config values (API key, app id) are identifiers, not secrets — Firebase
expects them to be public; the security rules are the protection.

`VITE_*` values are baked in at build time. Restart `npm run dev` (or rebuild)
after changing them.

---

## 4. Firestore structure

```
users/{uid}
  displayName, email, photoURL, currency, preferences, createdAt, updatedAt

users/{uid}/savedPlaces/{placeId}
  name, category, lat, lng, address, source, sourceId, tripId, createdAt

trips/{tripId}
  ownerId, name, destination, startDate, endDate, travellers, budget, currency,
  status, stay { id,name,city,location,pricePerNight,priceStatus,priceSource,
  image,rating,offerId }, transport { id,operator,service,price,mode,depart,
  arrive }, dayCount, nightCount, stopCount, total, perPerson,
  createdAt, updatedAt

trips/{tripId}/itineraryDays/{d0,d1,…}
  ownerId, index, date, title, updatedAt

trips/{tripId}/itineraryItems/{d0-i0,d0-i1,…}
  ownerId, dayId, position, placeId, name, category, lat, lng, address, time,
  duration, notes, fee, source, sourceId, updatedAt

trips/{tripId}/expenses/{accommodation|train|bus|flight|other_transport|
                         local_transport|food|attractions|other}
  ownerId, category, label, amountMinor, currency, updatedAt

destinations/{id}        public, read-only from browsers
  name, nameLower, state, country, lat, lng, geohash, category, source,
  sourceId, updatedAt

places/{id}              public, read-only (Nominatim/Overpass/Google ingest)
  name, nameLower, category, area, lat, lng, geohash, address, rating,
  photos, source, sourceId, attribution, fetchedAt, updatedAt

hotels/{id}              public, read-only (provider + curated)
  name, property_type, address, area, lat, lng, geohash, rating,
  review_count, amenities, images, source, source_id, is_curated,
  estimated_price_per_night_minor, price_note, notes, website,
  offers (latest snapshot), updatedAt

hotels/{id}/offers/{offerId}
  provider, provider_offer_id, check_in, check_out, adults, children, rooms,
  currency, price_per_night_minor, total_minor, taxes_minor, fees_minor,
  cancellation_policy, availability, price_status, deep_link, fetched_at

searchCache/{id}         server-only (Admin SDK); never readable by a client
  provider, key, payload, fetchedAt, expiresAt, ttlSeconds
```

`paid` JSON strings from OSM are stored as JSON strings for `amenities` and
`images`, matching what the gateway already emits, so the UI needs no changes.

**Indexes**: `firestore.indexes.json` declares `trips(ownerId, updatedAt)`. It is
optional — the app sorts trips client-side — but keeps the documented query fast.
Single-field indexes for `geohash` and `nameLower` are automatic. No composite
index is required for the geohash cell queries.

---

## 5. Security model

`firestore.rules` is the real boundary:

- **Profiles** — only `users/{uid}` can be read or written by that uid.
- **Trips** — `ownerId` must equal `request.auth.uid` on create *and* stay
  unchanged on update. Nobody else can read, update or delete.
- **Trip children** (`itineraryDays`, `itineraryItems`, `expenses`) — each row
  carries `ownerId`; reads are a constrained `where ownerId == uid` query and
  writes must both match that owner and belong to a trip the caller owns. This
  avoids per-document `get()` calls (Firestore caps those per request, and a
  long itinerary used to need one per stop).
- **Catalog** (`destinations`, `places`, `hotels`, `hotels/*/offers`) — world
  readable, **never** client-writable. Only the Admin SDK writes them.
- **`searchCache`** — invisible to clients.
- **Validation** — names, dates, traveller counts, budget, `amountMinor` and
  itinerary positions are type/range checked in the rules before a write lands.
  A stay snapshot must carry a numeric `pricePerNight` and a `priceSource`
  string, so a crafted client cannot hide a price in a string or an object.

### Price trust boundary

- Every hotel rate and offer in the UI comes from `/api/accommodations/*`, i.e.
  from SerpApi/Amadeus/Booking/Expedia on the server, or from a clearly labelled
  curated estimate. The browser never computes a rate it can then save as one.
- A trip's `stay` block is a **planning snapshot** (`priceSource:
  "planning_estimate"`), not a live quote. The Stays page always re-fetches the
  live price from the gateway.
- Provider offers carry `priceStatus: live | cached | estimated | unavailable`
  and a `fetchedAt`; the UI already renders that distinction.

---

## 6. API integration

All routes are same-origin under `/api`. JSON in, JSON out. Provider keys never
appear in a response. Requests are rate-limited per IP; provider calls have
timeouts, retries and a shared cache.

| Route | Notes |
| --- | --- |
| `GET /api/health` | backend, auth mode, provider status |
| `GET /api/config` | public providers, categories, map tiles |
| `GET /api/auth/config` | `{ mode, projectId, adminConfigured }` |
| `POST /api/auth/session` | demo only (`AUTH_MODE=local`); 400 in Firebase mode |
| `GET /api/auth/me` | verifies `Authorization: Bearer <Firebase ID token>` |
| `GET /api/destinations/search?q=` | catalog prefix + Nominatim |
| `GET /api/places/autocomplete?q=` | Nominatim (or Google if configured) |
| `GET /api/places/search?lat&lng&radius&categories` | Overpass |
| `GET /api/places/nearby?lat&lng` | Overpass |
| `GET /api/places/:id` | memory → Firestore `places` |
| `GET /api/places/:id/around` | Overpass sweep around a place |
| `GET /api/places/photo?ref=` | Google Places photo proxy |
| `GET /api/accommodations/search?destination|lat/lng, checkIn, checkOut, adults, children, rooms, maxPrice, amenities, minRating, maxDistanceKm, sort` | SerpApi + OSM + curated |
| `GET /api/accommodations/:id?destination&checkIn&checkOut&adults&children&rooms` | hotel details + every booking source from the property_token |
| `GET /api/accommodations/:id/around` | measured convenience score |
| `POST /api/locations/compare` | area comparison `{ destination, areas[] }` |
| `GET /api/admin/usage` | signed-in only; in-memory provider call log |

### SerpApi

Set `SERPAPI_API_KEY` in `.env` (server only). Searches use `gl=in`, `hl=en`,
`currency=INR` and are cached for 30 minutes in Firestore `searchCache`, so
repeat searches do not spend the monthly 250. Quota, auth and upstream failures
are returned as named provider errors (`quota_exceeded`, `auth_failed`, …); the
UI shows curated/OSM stays instead of inventing a price.

Hotel details are a separate request (`property_token`) cached by token + dates
+ guests for 45 minutes, so opening a card does not repeat the search. A stale
copy (up to 7 days) is served when the provider fails, and labelled in the UI.
A search that fails may use a copy up to 6 hours old, shown with its fetch time.

`SEARCHAPI_KEY` is reserved for the optional `server/providers/hotels/searchapi.js`
adapter. That adapter is prepared but not enabled: its terms and response shape
are not verified, so the registry never calls it.

### OpenStreetMap

Nominatim geocoding and Overpass queries need no key but require a real
`OSM_USER_AGENT` with a contact address, and results must be attributed (the UI
already renders the attribution). Responses are cached per provider TTL
(`CACHE_TTL_*`). Overpass mirrors are tried in order, and a degraded area is
reported in `meta.osmNotice` rather than silently truncated.

### Geospatial search

Hotels and places are stored with a 9-character `geohash`. A radius query
computes the centre cell plus its eight neighbours at a precision chosen from
the radius (`server/lib/geohash.js`), runs a range query per cell, then filters
by exact haversine distance. This is the standard geohash pattern for Firestore
and needs no extra service or composite index.

### Client usage

```js
// The SPA sends the Firebase ID token automatically (src/lib/api.js)
const res = await fetch("/api/accommodations/search?destination=Jaipur&checkIn=2026-03-02&checkOut=2026-03-05", {
  headers: { authorization: `Bearer ${await auth.currentUser.getIdToken()}` },
});
```

---

## 7. Free-tier behaviour

Everything here is Spark-compatible:

- Firebase Auth (email/password, Google, reset emails).
- Firestore reads/writes from the browser and the Admin SDK.
- The Node gateway (your machine, a free host, or a VPS) with Nominatim/Overpass.
- Firestore-backed provider cache.

No Cloud Functions are deployed, so nothing can start billing you. The service
account and Admin SDK do **not** require Blaze.

Watch the Firestore daily quotas on Spark (currently ~50k document reads and
~20k writes per day; check the current limits). The planner only rewrites the
itinerary documents when days/stops/expenses actually change — header edits
(name, budget) touch one document — which keeps autosave well inside the free
tier for personal use.

SerpApi's free plan is 250 searches/month; the cache exists to protect it.

---

## 8. Cloud Storage (optional — requires Blaze)

Profile pictures and trip photo uploads are implemented
(`src/lib/firebaseStorage.js`, `storage.rules`) but **not wired into the UI**,
because **Cloud Storage for Firebase requires the Blaze plan on projects created
after 30 October 2024**. Enabling it is a deliberate, billed action; nothing in
this repo enables it automatically. Google sign-in already supplies an avatar
URL, so profiles look complete without Storage.

If you choose to enable it later:

1. Firebase console → Storage → Get started (accepts the Blaze upgrade prompt).
2. `npm run storage:deploy`.
3. Call `uploadProfilePhoto(file)` / `uploadTripImage(tripId, file)` and save
   the returned URL with `updateProfile({ photoURL })`.

Limits enforced in `storage.rules`: owner-only paths, images only, 5 MB max.

---

## 9. What changed from Supabase/SQLite

| Before | Now |
| --- | --- |
| Supabase GoTrue bearer verification | Firebase Admin `verifyIdToken` |
| `profiles` table | `users/{uid}` documents |
| `trips` + `trip_members` + join tables | `trips/{id}` + subcollections, owner-checked by rules |
| `itinerary_days` / `itinerary_items` | `trips/{id}/itineraryDays` / `itineraryItems` |
| `trip_expenses` | `trips/{id}/expenses/{category}` |
| `saved_places` | `users/{uid}/savedPlaces` |
| `destinations` / `places` tables | public `destinations` / `places` collections |
| `accommodations` / `offers` tables | `hotels/{id}` + `hotels/{id}/offers` |
| `provider_cache` table | `searchCache` collection (Admin only) |
| `api_usage_log` table | bounded in-memory log (`/api/admin/usage`) |
| `/api/trips`, `/api/saved-places` | direct Firestore SDK + `src/lib/firestore.js` |
| SQLite/Postgres driver, `pg`, `@supabase/supabase-js` | removed |

`src/lib/storage.js` still keeps an unsigned local draft so a visitor can plan
without an account; signing in imports that draft into Firestore on first load.

---

## 10. Troubleshooting

| Symptom | Fix |
| --- | --- |
| Auth dialog says "Firebase is not configured" | `VITE_FIREBASE_*` missing; restart Vite after editing `.env`. |
| `auth/unauthorized-domain` on Google | Add the domain under Authentication → Settings → Authorized domains. |
| `Missing or insufficient permissions` | Rules not deployed, or you are reading another user's trip. Run `npm run rules:deploy`. |
| Trips do not appear after sign-in | Firestore database not created, or rules block reads. Check the browser console. |
| `/api/health` shows `admin-not-configured` | Service account vars missing; token verification and persistent caching are disabled until fixed. |
| Hotel search shows only curated stays | `SERPAPI_API_KEY` empty or quota exhausted (`meta.providerErrors`). |
| Overpass "unavailable" | Mirrors busy; the API falls back to curated stays and says so. |
| `The query requires an index` | Deploy `firestore.indexes.json` or use the console link in the error. |

---

See also `SEO-SETUP.md` for the short step-by-step Google Search Console
guide (verify, submit, inspect, request indexing, monitor).

## 11. SEO and Search Console

The public pages now carry per-page titles, descriptions, canonical URLs,
Open Graph and Twitter metadata, and JSON-LD. A reusable hook applies it on
navigation. The sitemap is generated from the public route list.

| Script | What it does |
| --- | --- |
| `npm run build` | Writes `dist/sitemap.xml` and injects the Search Console verification tag when `VITE_GOOGLE_SITE_VERIFICATION` is set. |
| `npm run test:api` | Includes SEO checks: the sitemap lists only public pages, the committed copy matches the generated one, robots.txt allows assets and names the sitemap, unknown paths are 404. |

### Search Console setup

1. Add `yathrao.com` in Google Search Console (https://search.google.com/search-console).
2. Choose **DNS verification** and add the TXT record Cloudflare gives you.
   - Cloudflare: select the domain → **DNS** → **Records** → **Add record** → type
     `TXT`, name `@`, value the token Cloudflare shows. Save. Wait for the
     verification to finish (usually minutes, up to 48 hours).
3. After verification, open **Sitemaps** → add `sitemap.xml` → submit.
4. Open **URL Inspection** for `/`, `/explore`, `/stays`, `/about`, `/legal` and
   each `/explore/<slug>`. Use **Test live URL** first: it shows the rendered
   HTML, the canonical and the robots meta. Then **Request indexing** for the
   pages you want found. You can ask for a page; Google decides when and whether
   to index it.
5. Watch **Indexing → Pages** for errors, and **Page indexing** reports over the
   following weeks. A page in the sitemap is not indexed just because it is there.

Notes for this deployment:

- The server generates `/sitemap.xml` from `server/seo/sitemap.js`. `public/sitemap.xml`
  is the same list, shipped with the static files. If you add a public page, add
  it to both or to the generator.
- `/robots.txt` is served from `public/robots.txt` and also by the API. Private
  app screens (`/plan`, `/trips`, `/profile`, `/command`, …) and sign-in are
  disallowed. `/explore`, `/stays`, `/about`, `/legal` and the six guides are
  allowed.
- Unknown paths return HTTP 404 with a JSON `not_found` body and the missing
  path, so a crawler sees a real 404 and not a soft one. `/plan/print/<page>`
  was removed from the app path list because `/plan/print` takes no page
  parameter; it now gets the same 404. The in-app "This road does not go
  anywhere" screen is reached after a client-side navigation.
- Private app screens send `noindex,follow` from the client. A crawler that does
  not run JavaScript will still see the static page, which has no page-specific
  metadata; that is why the server keeps them out of the sitemap and robots.txt.
- There is no server-side rendering today. Google can render JavaScript, but
  prerendering public pages would make the guides and `/explore` visible to
  crawlers that do not. That is a separate change; this work does not add one.
- Keep Firebase service account keys out of the repository and out of the
  built assets. The web config values in `.env` are public by design; the
  Firestore rules are the protection.
