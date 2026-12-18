/**
 * Optional Google Analytics 4 support.
 *
 * Loads only when VITE_GA_MEASUREMENT_ID is set at build time. Page paths are
 * sent without query strings, and shared-trip tokens are replaced with a
 * placeholder so a private link never reaches analytics.
 */
const rawId = import.meta.env.VITE_GA_MEASUREMENT_ID;
export const GA_MEASUREMENT_ID = typeof rawId === "string" ? rawId.trim() : "";

let started = false;

function start() {
  if (started || !GA_MEASUREMENT_ID || typeof document === "undefined") return;
  started = true;
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_MEASUREMENT_ID)}`;
  document.head.appendChild(script);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_MEASUREMENT_ID, { send_page_view: false });
}

/** Keep private path parameters out of analytics. */
export function safeAnalyticsPath(pathname) {
  const path = String(pathname || "/").replace(/\/+$/, "") || "/";
  if (path.startsWith("/s/")) return "/s/:token";
  if (path.startsWith("/plan/print/")) return "/plan/print/:tripId";
  return path;
}

export function trackPageView(pathname) {
  if (!GA_MEASUREMENT_ID) return;
  start();
  if (typeof window.gtag === "function") {
    window.gtag("event", "page_view", {
      page_path: safeAnalyticsPath(pathname),
      page_location: `${window.location.origin}${safeAnalyticsPath(pathname)}`,
    });
  }
}

export function trackEvent(name, params = {}) {
  if (!GA_MEASUREMENT_ID || !name) return;
  start();
  if (typeof window.gtag === "function") window.gtag("event", name, params);
}
