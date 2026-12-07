/**
 * Recently explored destinations, kept on this device only.
 *
 * This is a browsing convenience, not trip data: it never leaves the browser
 * and is never synced to Firestore. Keeping it separate from the trip draft
 * means signing out does not erase what you were reading.
 */
import { readStore, writeStore } from "./storage";

const KEY = "recentDestinations";
const LIMIT = 8;

export function rememberDestination(slug) {
  if (!slug) return [];
  const current = readStore(KEY, []);
  const next = [slug, ...current.filter((item) => item !== slug)].slice(0, LIMIT);
  writeStore(KEY, next);
  return next;
}

export function readRecentDestinations() {
  const stored = readStore(KEY, []);
  return Array.isArray(stored) ? stored.filter((slug) => typeof slug === "string") : [];
}

export function clearRecentDestinations() {
  writeStore(KEY, []);
}
