/**
 * Shared SEO metadata for Yathrao.
 *
 * The app is a React SPA, so the browser builds each page. React Router
 * re-renders on navigation and this hook updates the document head at the same
 * time: title, description, canonical, Open Graph, Twitter card, robots
 * directives and JSON-LD. Search engines that do not run JavaScript still see
 * the static values in index.html, which describe the site rather than a private
 * page.
 *
 * Every page passes its own copy. Nothing here is generated from user data, so
 * a signed-in trip can never leak into a description or a canonical URL.
 */
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const SITE = {
  name: "Yathrao",
  titleTemplate: "Yathrao – %s",
  titleDefault: "Every Journey, Made Easier",
  description:
    "Discover destinations, explore stays and plan your next journey with Yathrao.",
  url: "https://yathrao.com",
  locale: "en_IN",
  language: "en-IN",
  ogImage: "https://yathrao.com/og.jpg",
  logo: "https://yathrao.com/logo-512.png",
  twitterSite: "@yathrao",
};

/** Drop a trailing slash and ignore the hash, so /explore/ and /explore agree. */
export function canonicalPath(pathname) {
  const path = (pathname || "/").replace(/[?#].*$/, "").replace(/\/+$/, "");
  return `${SITE.url}${path === "" ? "/" : path}`;
}

export function absoluteUrl(path) {
  if (!path) return SITE.url;
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;
}

/** Title without the site suffix, so a page heading never becomes "Yathrao – Yathrao". */
export function composeTitle(title) {
  const clean = String(title || SITE.titleDefault)
    .replace(/^(Yathrao\s*[–-]\s*)/i, "")
    .trim();
  return clean ? `${SITE.name} – ${clean}` : `${SITE.name} – ${SITE.titleDefault}`;
}

function setMeta(name, content, attribute = "name") {
  let element = document.head.querySelector(`meta[${attribute}="${name}"]`);
  if (!element) {
    element = document.createElement("meta");
    element.setAttribute(attribute, name);
    document.head.appendChild(element);
  }
  element.setAttribute("content", content == null ? "" : content);
}

function setLink(rel, href) {
  let element = document.head.querySelector(`link[rel="${rel}"]`);
  if (!element) {
    element = document.createElement("link");
    element.setAttribute("rel", rel);
    document.head.appendChild(element);
  }
  element.setAttribute("href", href);
}

function removeMeta(name, attribute = "name") {
  document.head
    .querySelectorAll(`meta[${attribute}="${name}"]`)
    .forEach((element) => element.remove());
}

function setJsonLd(id, data) {
  const previous = document.head.querySelector(`script[data-jsonld="${id}"]`);
  if (previous) previous.remove();
  if (!data) return;
  const script = document.createElement("script");
  script.type = "application/ld+json";
  script.setAttribute("data-jsonld", id);
  script.textContent = JSON.stringify(data);
  document.head.appendChild(script);
}

export const BRAND_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${SITE.url}/#organization`,
  name: SITE.name,
  url: `${SITE.url}/`,
  logo: SITE.logo,
  description: SITE.description,
};

export const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE.url}/#website`,
  name: SITE.name,
  url: `${SITE.url}/`,
  description: SITE.description,
  inLanguage: SITE.language,
  publisher: { "@id": `${SITE.url}/#organization` },
};

export function breadcrumbJsonLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** A WebPage node tied to the site, its breadcrumb and an optional main entity. */
export function webPageJsonLd({ path, name, description, type = "WebPage", about, mainEntity }) {
  const url = absoluteUrl(path);
  return {
    "@context": "https://schema.org",
    "@type": type,
    "@id": `${url}#webpage`,
    url,
    name,
    description,
    inLanguage: SITE.language,
    isPartOf: { "@id": `${SITE.url}/#website` },
    breadcrumb: { "@id": `${url}#breadcrumb` },
    ...(about ? { about: { "@id": about } } : {}),
    ...(mainEntity ? { mainEntity: { "@id": mainEntity } } : {}),
  };
}

/** FAQPage built from the same questions that are visible on the page. */
export function faqJsonLd(items) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

/**
 * Accept one node, a list of nodes, or nothing. A list becomes a single @graph
 * script, so a page never ends up with two JSON-LD blocks that contradict each
 * other.
 */
function normalisePageJsonLd(jsonLd) {
  if (!jsonLd) return null;
  if (!Array.isArray(jsonLd)) return jsonLd;
  if (!jsonLd.length) return null;
  if (jsonLd.length === 1) return jsonLd[0];
  return { "@context": "https://schema.org", "@graph": jsonLd };
}

/**
 * Write metadata into the document head. Pure apart from the DOM, so it can be
 * checked directly.
 */
export function applySeoMetadata({
  title,
  description = SITE.description,
  path,
  image,
  robots,
  jsonLd,
  type: pageType = "website",
  private: privatePage = false,
}) {
  const publicPath = canonicalPath(path);
  const pageTitle = composeTitle(title);
  const pageDescription = description || SITE.description;
  const pageImage = image || SITE.ogImage;
  const directives = privatePage ? robots || "noindex,follow" : robots || "index,follow,max-image-preview:large,max-snippet:-1";

  document.title = pageTitle;
  setMeta("description", pageDescription);
  setMeta("robots", directives);
  setMeta("og:title", pageTitle, "property");
  setMeta("og:description", pageDescription, "property");
  setMeta("og:url", publicPath, "property");
  setMeta("og:type", pageType, "property");
  setMeta("og:site_name", SITE.name, "property");
  setMeta("og:locale", SITE.locale, "property");
  setMeta("og:image", pageImage, "property");
  setMeta("og:image:width", "1200", "property");
  setMeta("og:image:height", "630", "property");
  setMeta("og:image:alt", pageTitle, "property");
  setMeta("twitter:card", "summary_large_image");
  setMeta("twitter:title", pageTitle);
  setMeta("twitter:description", pageDescription);
  setMeta("twitter:image", pageImage);
  setMeta("twitter:site", SITE.twitterSite, "name");

  setLink("canonical", publicPath);
  setJsonLd("brand", BRAND_JSON_LD);
  setJsonLd("website", WEBSITE_JSON_LD);
  setJsonLd("page", privatePage ? null : normalisePageJsonLd(jsonLd));
}

export function useSeo({
  title,
  description,
  path,
  image,
  robots,
  jsonLd,
  type = "website",
  private: privatePage = false,
}) {
  // `private` is for any screen that shows one person's trip, sign-in or a
  // shared link. It writes noindex and drops the page-level JSON-LD, while the
  // brand and WebSite nodes stay so the head still describes Yathrao.
  const location = useLocation();

  useEffect(() => {
    applySeoMetadata({
      title,
      description,
      path: path || location.pathname,
      image,
      robots,
      jsonLd,
      type,
      private: privatePage,
    });
  }, [location.pathname, location.search, title, description, path, image, robots, jsonLd, type, privatePage]);

  return { canonical: canonicalPath(path || location.pathname) };
}

export { setMeta, setLink, setJsonLd, removeMeta };
