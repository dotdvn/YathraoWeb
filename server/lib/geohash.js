/**
 * Geohash helpers for Firestore geospatial queries.
 *
 * Firestore has no native geo query. Hotels and places are stored with a
 * `geohash` string; a radius search asks for the centre cell plus its eight
 * neighbours at a precision chosen from the radius, then filters the candidates
 * with an exact haversine distance. This needs no extra service and works on
 * the Spark plan.
 */
const BASE32 = "0123456789bcdefghjkmnpqrstuvwxyz";

export function encodeGeohash(lat, lng, precision = 9) {
  let latMin = -90;
  let latMax = 90;
  let lngMin = -180;
  let lngMax = 180;
  let hash = "";
  let bit = 0;
  let bits = 0;
  let even = true;

  while (hash.length < precision) {
    if (even) {
      const mid = (lngMin + lngMax) / 2;
      if (lng >= mid) {
        bit = (bit << 1) | 1;
        lngMin = mid;
      } else {
        bit <<= 1;
        lngMax = mid;
      }
    } else {
      const mid = (latMin + latMax) / 2;
      if (lat >= mid) {
        bit = (bit << 1) | 1;
        latMin = mid;
      } else {
        bit <<= 1;
        latMax = mid;
      }
    }
    even = !even;
    bits += 1;
    if (bits === 5) {
      hash += BASE32[bit];
      bits = 0;
      bit = 0;
    }
  }
  return hash;
}

export function decodeGeohash(hash) {
  let latMin = -90;
  let latMax = 90;
  let lngMin = -180;
  let lngMax = 180;
  let even = true;
  for (const char of String(hash)) {
    const value = BASE32.indexOf(char);
    if (value === -1) break;
    for (let mask = 16; mask >= 1; mask >>= 1) {
      if (even) {
        const mid = (lngMin + lngMax) / 2;
        if (value & mask) lngMin = mid;
        else lngMax = mid;
      } else {
        const mid = (latMin + latMax) / 2;
        if (value & mask) latMin = mid;
        else latMax = mid;
      }
      even = !even;
    }
  }
  return {
    latMin,
    latMax,
    lngMin,
    lngMax,
    lat: (latMin + latMax) / 2,
    lng: (lngMin + lngMax) / 2,
  };
}

const wrapLng = (lng) => ((((lng + 180) % 360) + 360) % 360) - 180;

/** Centre cell plus its eight neighbours, the set a radius query must cover. */
export function geohashCells(lat, lng, precision = 5) {
  const centre = encodeGeohash(lat, lng, precision);
  const box = decodeGeohash(centre);
  const latStep = box.latMax - box.latMin;
  const lngStep = box.lngMax - box.lngMin;
  const cells = new Set([centre]);
  for (const dLat of [-1, 0, 1]) {
    for (const dLng of [-1, 0, 1]) {
      if (!dLat && !dLng) continue;
      const nextLat = Math.min(90, Math.max(-90, box.lat + dLat * latStep));
      const nextLng = wrapLng(box.lng + dLng * lngStep);
      cells.add(encodeGeohash(nextLat, nextLng, precision));
    }
  }
  return [...cells];
}

/** Precision whose cells are comfortably larger than the search radius. */
export function precisionForRadiusKm(km) {
  const radius = Math.max(0.1, Number(km) || 1);
  if (radius <= 0.6) return 6;
  if (radius <= 5) return 5;
  if (radius <= 20) return 4;
  if (radius <= 150) return 3;
  return 2;
}
