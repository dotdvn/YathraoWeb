# Yathrao SEO verification report

Run against the production build served by `npm start` (Node + Express), after
`npm run build`. URLs below were checked on a local production server
(`http://127.0.0.1:8799` and `http://127.0.0.1:8801`), not the live domain;
the live domain must be checked in Search Console and with
`curl -I https://yathrao.com/sitemap.xml` after deploy.

## Build and tests

| Check | Command | Result |
| --- | --- | --- |
| Production build | `npm run build` | passes; one pre-existing chunk-size warning (not introduced here) |
| API + SEO tests | `npm run test:api` | 20 passed, 0 failed |
| Page metadata sweep | static check of `src/pages` | every routed page has metadata; private pages are `noindex` |
| Metadata helper | direct call with a stub DOM | 8 cases pass (home, explore, guide, stays, eat, print, planner, array JSON-LD) |
| Sitemap/route audit | script over `buildSitemap()` | 11 URLs, no duplicates, no private routes |

## HTTP checks (production server)

| Request | Status | Content type | Notes |
| --- | --- | --- | --- |
| `/robots.txt` | 200 | `text/plain; charset=utf-8` | `Allow: /`, 23 disallows for app screens, `Sitemap:` line |
| `/sitemap.xml` | 200 | `application/xml; charset=utf-8` | 11 `<loc>` entries, no `lastmod`; `changefreq`/`priority` are present but ignored by Google |
| `/apple-touch-icon.png` | 200 | `image/png` | 180×180 solid forest tile |
| `/og.jpg`, `/mark.svg`, `/favicon.ico`, `/apple-touch-icon.png` | 200 | `image/jpeg`, `image/svg+xml`, `image/vnd.microsoft.icon`, `image/png` | brand image and icons resolve; `/apple-touch-icon.png` is a solid forest tile because no SVG rasteriser is available here (the SVG mark is still the primary icon) |
| `/mark.svg`, `/manifest.webmanifest` | 200 | `image/svg+xml`, `application/manifest+json` | brand mark and web manifest resolve |
| `/favicon.ico` | 200 | `image/vnd.microsoft.icon` | 32×32 ICO |
| `/mark.svg` | 200 | `image/svg+xml` | brand mark |
| `/manifest.webmanifest` | 200 | `application/manifest+json` | name, icons, en-IN |
| `/this-page-does-not-exist` | 404 | `application/json` | `not_found` with the path; no app shell, so no soft 404 |
| `/plan/print/x` | 404 | `application/json` | `/plan/print` takes no page param |
| `/`, `/explore`, `/stays`, `/about`, `/legal`, `/explore/munnar` | 200 | `text/html` | SPA shell; static fallback checked: title, canonical `https://yathrao.com/`, `/og.jpg`, `/favicon.ico`, `/apple-touch-icon.png`, Twitter card, Organization+WebSite `@graph` |
| `/plan`, `/trips`, `/profile`, `/login`, `/signup`, `/plan/print` | 200 | `text/html` | app still renders; none are in the sitemap or allowed by robots |

Re-ran the matrix on a fresh production server after the last build: `/robots.txt` 200 text/plain, `/sitemap.xml` 200 application/xml, unknown path 404 application/json. Final gate after the last edits: build passes, `npm run test:api` 20/20, `dist/sitemap.xml` identical to `public/sitemap.xml`, 11 `<loc>` entries.

## Sitemap contents (11)

- `https://yathrao.com/`
- `https://yathrao.com/about`
- `https://yathrao.com/explore`
- `https://yathrao.com/explore/bengaluru`
- `https://yathrao.com/explore/fort-kochi`
- `https://yathrao.com/explore/goa`
- `https://yathrao.com/explore/munnar`
- `https://yathrao.com/explore/varkala`
- `https://yathrao.com/explore/wayanad`
- `https://yathrao.com/legal`
- `https://yathrao.com/stays`

Excluded: `/plan`, `/start`, `/eat`, `/budget`, `/trips`, `/journal`,
`/profile`, `/command`, `/dashboard`, `/variants`, `/playback`, `/alerts`,
`/calendar`, `/checklist`, `/nearby`, `/share`, `/cover`, `/offline`,
`/login`, `/signup`, `/s/...`, and all query strings.

## Metadata checks

- Titles are unique per page. Destination pages build a unique title and
  description per destination from the data file.
- Canonical is `https://yathrao.com` plus the public path, with the query
  string and trailing slash removed.
- `og:url` matches the canonical. Open Graph image is `/og.jpg` (1200×630).
- Twitter card is `summary_large_image` with the same image.
- Private screens (`/plan`, `/trips`, `/profile`, `/command`, `/start`,
  `/eat`, `/budget`, `/journal`, `/cover`, `/share`, `/calendar`,
  `/checklist`, `/alerts`, `/playback`, `/variants`, `/dashboard`, `/offline`,
  `/plan/print`, `/login`, `/signup`, `/s/:token`) get `noindex,follow` and no
  page-level JSON-LD. Brand and WebSite nodes remain.
- Public pages with a destination get one JSON-LD script (`@graph` when a page
  has two nodes) with a `TouristDestination` and a `BreadcrumbList`.

## Second pass (improvements)

- `og:type` is now `article` on destination guides, `website` elsewhere. Each guide also uses its own photo as `og:image` and `twitter:image` (1200×630 still declared for `/og.jpg`; the photo is a full-size JPEG and social cards crop it).
- `Organization` now uses a raster logo (`/logo-512.png`, rendered from `mark.svg`) because Google's logo guidelines ask for a raster image. `Organization` and `WebSite` have stable `@id`s and `WebSite.publisher` links to `Organization`.
- Destination guides add a `WebPage` node that links to the `WebSite`, the `TouristDestination` and the `BreadcrumbList`. `/explore`, `/stays`, `/about` and `/legal` now emit their own `BreadcrumbList` JSON-LD and explicit canonical paths.
- The in-app not-found screen (unknown `/explore/<slug>`) now sends `noindex,follow` and drops page JSON-LD. An unknown destination page no longer gets index directives.
- `apple-touch-icon.png` is now the brand mark on a forest tile (180×180) instead of a flat tile.

## Public vs private decisions that matter

- `/eat` and `/nearby` are behind the app gate in `App.jsx`, but they show
  curated food and map content, and their metadata is public. They are therefore
  kept indexable in principle; they are *not* in the sitemap and are disallowed
  in `robots.txt` because the task's example disallow list and the private-data
  rule point that way. If you decide they should be public and indexable, remove
  them from `server/seo/sitemap.js`, `public/sitemap.xml`, and `public/robots.txt`,
  then rebuild and re-run `npm run test:api`.
- `/plan/print/<tripId>` is a legitimate route; `/plan/print/<page>` is not and
  now returns 404.

## Files changed by this work

- `src/lib/seo.js` (new) — `useSeo`, metadata helpers, canonical, JSON-LD.
- `vite.config.js` — injects the Search Console tag from env; emits `dist/sitemap.xml`.
- `server/index.js` — `/sitemap.xml`, `/robots.txt` (reads `public/robots.txt`), strict 404 JSON.
- `server/seo/sitemap.js` (new) — public route list, sitemap generation.
- `server/tests/seo.test.js` (new) — 10 SEO contract tests; `npm run test:api` runs 20 tests in total.
- `index.html` — lang, title, description, canonical, OG/Twitter, icons, Organization+WebSite JSON-LD.
- `public/robots.txt`, `public/sitemap.xml`, `public/manifest.webmanifest`, `public/favicon.ico`, `public/apple-touch-icon.png`, `public/logo-512.png` (new).
- `src/pages/*.jsx` — `useSeo` on every routed page.
- `SETUP.md`, `SEO-SETUP.md` (new), `SEO-REPORT.md` (new), `.env.example`.

## To ship

1. The SEO files are committed on `master`. Nothing has been pushed, so no
   deployment has run.
2. Unrelated changes already in the tree stay uncommitted: `Sections.jsx`,
   `PlannerPreview.jsx`, `TripStoryboard.jsx`, `foodDetails.js`, `index.css`,
   `ad/`, `voiceover.mp3`, the cafe images and `.jury/`.
3. Push to `master` (git over ssh: `GIT_SSH_COMMAND="ssh -i ~/.ssh/id_ed25519 -o IdentitiesOnly=yes -o IdentityAgent=none"`). The self-hosted runner deploys the VPS in ~30 s–8 min.
4. After deploy, run `curl -I https://yathrao.com/sitemap.xml` and
   `/robots.txt`, then follow `SEO-SETUP.md` steps 2–5.

No push has been made; `origin/master` is at `03b0d38`, and the SEO commit is
local only.

## What I could not check here

- The live domain `yathrao.com`: no access to its DNS, hosting or Search
  Console. Verify after deploy.
- Google indexing. A page in the sitemap is not indexed because it is in the
  sitemap.
- Rendering in a real browser with JavaScript on this machine. Headless Chrome
  could not be driven here (CDP refused the connection), so the client-side
  metadata updates were checked with the real helper and a stub DOM, and by
  reading the built JS, not in a browser.
- The sitemap has no `lastmod`: the repo has no reliable per-page modification
  date, and none was invented.

