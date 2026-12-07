/**
 * Neighbourhood zones used by the itinerary engine.
 *
 * Zones are curated geographic groups, not arbitrary circles. Every zone is
 * labelled `unverified` because the boundaries are planning aids drawn by
 * hand around the attractions, not official administrative limits.
 */

export const zones = [
  {
    id: "fort-kochi",
    name: "Fort Kochi",
    destination: "Fort Kochi",
    lat: 9.9668,
    lng: 76.2422,
    blurb:
      "Colonial streets, the Chinese fishing nets and Princess Street — small enough to walk end to end.",
    verification: "unverified",
  },
  {
    id: "mattancherry",
    name: "Mattancherry",
    destination: "Fort Kochi",
    lat: 9.9581,
    lng: 76.2576,
    blurb:
      "Jew Town, the Dutch Palace and the spice warehouses across the harbour. A short auto or ferry hop from Fort Kochi.",
    verification: "unverified",
  },
];

/** Attraction / food id -> zone id. Kept explicit so a place never drifts zones silently. */
export const zoneAssignments = {
  // Fort Kochi
  "kochi-nets": "fort-kochi",
  "kochi-st-francis": "fort-kochi",
  "kochi-princess": "fort-kochi",
  "kochi-beach": "fort-kochi",
  "kochi-kathakali": "fort-kochi",
  "kochi-fort": "fort-kochi",
  "sikh-temple": "fort-kochi",
  "cafe-princess": "fort-kochi",
  "cafe-swagat": "fort-kochi",
  "cafe-nath": "fort-kochi",
  "bakery-fort": "fort-kochi",
  "street-food": "fort-kochi",
  // Mattancherry
  "kochi-jew-town": "mattancherry",
  "kochi-mattancherry": "mattancherry",
  "indian-naval-museum": "mattancherry",
  "folklore-museum": "mattancherry",
  "jain-temple": "mattancherry",
};

/** Order zones are visited for a destination. Day 1 Fort Kochi, Day 2 Mattancherry. */
export const destinationZoneOrder = {
  "Fort Kochi": ["fort-kochi", "mattancherry"],
};

export function zoneById(id) {
  return zones.find((z) => z.id === id) || null;
}

/** Explicit assignment first, then nearest zone centre as a fallback. */
export function zoneForPlace(place) {
  if (!place) return null;
  if (zoneAssignments[place.id]) return zoneById(zoneAssignments[place.id]);
  if (place.lat == null || place.lng == null) return null;
  // A place from another destination must never fall into a local zone just
  // because it happens to be the nearest curated centre on the map.
  if (place.destination) {
    const ownDestination = zones.some((zone) => zone.destination === place.destination);
    if (!ownDestination) return null;
  }
  let best = null;
  let bestKm = Infinity;
  for (const zone of zones) {
    const d = Math.hypot(place.lat - zone.lat, place.lng - zone.lng);
    if (d < bestKm) {
      bestKm = d;
      best = zone;
    }
  }
  return best;
}
