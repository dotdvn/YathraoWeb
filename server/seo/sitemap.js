export const SITE_URL = "https://yathrao.com";

/** Pages that are public and worth indexing. Private screens are absent by design. */
export const STATIC_PAGES = [
  { path: "/", priority: 1.0, changeFrequency: "weekly" },
  { path: "/explore", priority: 0.9, changeFrequency: "weekly" },
  { path: "/stays", priority: 0.9, changeFrequency: "weekly" },
  { path: "/travel-planner", priority: 0.9, changeFrequency: "monthly" },
  { path: "/travel-itinerary-planner", priority: 0.8, changeFrequency: "monthly" },
  { path: "/kerala-trip-planner", priority: 0.8, changeFrequency: "monthly" },
  { path: "/india-trip-planner", priority: 0.8, changeFrequency: "monthly" },
  { path: "/travel-planning-guide", priority: 0.7, changeFrequency: "monthly" },
  { path: "/about", priority: 0.5, changeFrequency: "yearly" },
  { path: "/legal", priority: 0.3, changeFrequency: "yearly" },
];

/**
 * The six curated guides. A slug that stops being public stays out of this list.
 * No lastmod is written: the repo has no reliable per-page modification date, and
 * a wrong date is worse than no date.
 */
export const GUIDE_SLUGS = [
  "fort-kochi",
  "munnar",
  "wayanad",
  "varkala",
  "bengaluru",
  "goa",
];

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalisePath(path) {
  const pathValue = String(path || "/").replace(/\/+$/, "");
  return pathValue === "" ? "/" : pathValue;
}

/** Build the sitemap XML from the route lists. */
export function buildSitemap({ pages = STATIC_PAGES, guides = GUIDE_SLUGS } = {}) {
  const entries = new Map();

  for (const page of pages) {
    entries.set(normalisePath(page.path), {
      path: normalisePath(page.path),
      priority: String(page.priority ?? "0.5"),
      changeFrequency: page.changeFrequency ?? "monthly",
    });
  }

  for (const slug of guides) {
    const path = `/explore/${slug}`;
    entries.set(path, { path, priority: "0.7", changeFrequency: "monthly" });
  }

  const urls = [...entries.keys()]
    .sort()
    .map((path) => {
      const entry = entries.get(path);
      return (
        `  <url>\n    <loc>${SITE_URL}${esc(path)}</loc>\n` +
        `    <changefreq>${esc(entry.changeFrequency)}</changefreq>\n` +
        `    <priority>${esc(entry.priority)}</priority>\n` +
        `  </url>`
      );
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** Module-level cache so repeated requests do not rebuild on every call. */
let cached = null;

export function getSitemap() {
  if (!cached) cached = buildSitemap();
  return cached;
}

export function resetSitemapCache() {
  cached = null;
}
