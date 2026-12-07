export function inr(value) {
  const n = Number.isFinite(value) ? Math.round(value) : 0;
  return `₹${n.toLocaleString("en-IN")}`;
}

export function inrShort(value) {
  const n = Math.round(value || 0);
  if (n >= 100000) return `₹${(n / 100000).toFixed(n % 100000 === 0 ? 0 : 1)}L`;
  if (n >= 1000) return `₹${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return `₹${n}`;
}

export function duration(mins) {
  const m = Math.max(0, Math.round(mins || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
}

export function toISO(date) {
  const d = new Date(date);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
}

export function addDays(iso, days) {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + days);
  return toISO(d);
}

export function todayISO(offset = 0) {
  return addDays(toISO(new Date()), offset);
}

export function parseISO(iso) {
  return new Date(`${iso}T12:00:00`);
}

export function nightsBetween(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const diff = parseISO(checkOut) - parseISO(checkIn);
  return Math.max(0, Math.round(diff / 86400000));
}

export function dateLabel(iso, opts = { weekday: "short", day: "numeric", month: "short" }) {
  if (!iso) return "—";
  return parseISO(iso).toLocaleDateString("en-IN", opts);
}

export function longDate(iso) {
  return dateLabel(iso, { weekday: "long", day: "numeric", month: "long" });
}

export function monthYear(iso) {
  return dateLabel(iso, { month: "short", year: "numeric" });
}

export function plural(count, singular, pluralForm) {
  return count === 1 ? singular : pluralForm || `${singular}s`;
}

export function haversineKm(a, b) {
  if (
    !a ||
    !b ||
    a.lat == null ||
    a.lng == null ||
    b.lat == null ||
    b.lng == null ||
    !Number.isFinite(Number(a.lat)) ||
    !Number.isFinite(Number(a.lng)) ||
    !Number.isFinite(Number(b.lat)) ||
    !Number.isFinite(Number(b.lng))
  ) {
    return 0;
  }
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Illustrative road-time estimate: 24 km/h average + 6 minutes for city traffic. */
export function legEstimate(a, b) {
  const km = haversineKm(a, b);
  if (!km) return null;
  return { km: Math.round(km * 10) / 10, mins: Math.round((km / 24) * 60 + 6) };
}

export function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

export function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}
