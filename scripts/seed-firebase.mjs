/**
 * Seed the public catalog in Firestore: destinations, places and curated hotel
 * estimates. Idempotent — run it again after editing src/data/*.
 *
 *   npm run seed:firebase
 *
 * Requires the Firebase Admin credentials in .env (FIREBASE_PROJECT_ID +
 * FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY, or FIREBASE_SERVICE_ACCOUNT_FILE).
 * Works on the Spark plan.
 */
import { firebaseAdmin } from "../server/lib/firebase.js";
import { encodeGeohash } from "../server/lib/geohash.js";
import { destinations } from "../src/data/destinations.js";
import { attractions } from "../src/data/attractions.js";
import { stays } from "../src/data/stays.js";

const admin = firebaseAdmin();
if (!admin?.db) {
  console.error(
    "Firebase Admin is not configured. Add FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL and\n" +
      "FIREBASE_PRIVATE_KEY (or FIREBASE_SERVICE_ACCOUNT_FILE) to .env, then run again.",
  );
  process.exit(1);
}

const db = admin.db;
const at = new Date().toISOString();

const hash = (value) => {
  let h = 0;
  for (let i = 0; i < value.length; i += 1) h = (h * 31 + value.charCodeAt(i)) | 0;
  return Math.abs(h);
};
const jitter = (value, axis) => (hash(value + axis) % 40) / 10000 - 0.002;

const AMENITY_SLUGS = {
  AC: "ac",
  "Attached bathroom": "attached_bathroom",
  "Wi-Fi": "wifi",
  "Family friendly": "family",
  Breakfast: "breakfast",
  Parking: "parking",
  Kitchen: "kitchen",
};

async function writeAll(items) {
  let batch = db.batch();
  let count = 0;
  let written = 0;
  for (const { ref, data } of items) {
    batch.set(ref, data, { merge: true });
    count += 1;
    written += 1;
    if (count === 400) {
      await batch.commit();
      batch = db.batch();
      count = 0;
    }
  }
  if (count) await batch.commit();
  return written;
}

const destinationDocs = destinations.map((d) => ({
  ref: db.collection("destinations").doc(`yatrao_${d.slug}`),
  data: {
    name: d.name,
    nameLower: d.name.toLowerCase(),
    state: d.state,
    country: "India",
    lat: d.lat,
    lng: d.lng,
    geohash: encodeGeohash(d.lat, d.lng, 9),
    category: "destination",
    source: "yatrao",
    sourceId: d.slug,
    updatedAt: at,
  },
}));

const placeDocs = attractions.map((a) => ({
  ref: db.collection("places").doc(`yatrao_${a.id}`),
  data: {
    name: a.name,
    nameLower: a.name.toLowerCase(),
    category: String(a.category || "attraction").toLowerCase(),
    area: a.destination,
    lat: a.lat,
    lng: a.lng,
    geohash: encodeGeohash(a.lat, a.lng, 9),
    address: a.address || null,
    fee: a.fee ?? null,
    durationMin: a.duration ?? null,
    summary: a.summary || null,
    source: "yatrao",
    sourceId: a.id,
    attribution: "Yathrao curated sample",
    updatedAt: at,
  },
}));

const hotelDocs = stays.map((s) => {
  const destination = destinations.find((d) => d.slug === s.destinationSlug);
  const lat = (destination?.lat || 9.9658) + jitter(s.id, "lat");
  const lng = (destination?.lng || 76.2422) + jitter(s.id, "lng");
  return {
    ref: db.collection("hotels").doc(`yatrao_curated_${s.id}`),
    data: {
      name: s.name,
      property_type: s.type,
      destination_slug: s.destinationSlug,
      address: s.location,
      area: s.city,
      lat,
      lng,
      geohash: encodeGeohash(lat, lng, 9),
      rating: s.rating,
      review_count: s.reviews,
      amenities: JSON.stringify(s.amenities.map((a) => AMENITY_SLUGS[a]).filter(Boolean)),
      images: JSON.stringify([{ url: s.image, alt: s.imageAlt }]),
      source: "yatrao_curated",
      source_id: s.id,
      is_curated: 1,
      estimated_price_per_night_minor: Math.round(s.pricePerNight * 100),
      price_note: "Curated estimate from Yathrao's sample inventory — not a live rate.",
      notes: s.blurb,
      offers: [],
      updated_at: at,
    },
  };
});

const [d, p, h] = await Promise.all([
  writeAll(destinationDocs),
  writeAll(placeDocs),
  writeAll(hotelDocs),
]);

console.log(`Seeded Firestore: ${d} destinations, ${p} places, ${h} curated hotels.`);
console.log("Provider-backed hotels and offers are written by the API as travellers search.");
process.exit(0);
