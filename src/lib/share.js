/**
 * Read-only trip sharing.
 *
 * A share link stores a deliberately small, sanitised snapshot in
 * `sharedTrips/{token}`. It never contains booking references, travel documents,
 * notes, expense entries, personal events, emails or anything that could expose
 * a traveller. The owner can revoke it by deleting the document.
 */
import { deleteDoc, doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "./firebase";

const COLLECTION = "sharedTrips";

function requireDb() {
  if (!db) throw new Error("Sharing needs Firebase to be configured.");
  return db;
}

export function makeShareToken() {
  const bytes = new Uint8Array(12);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return Array.from(bytes, (b) => b.toString(36).padStart(2, "0")).join("").slice(0, 22);
}

const safe = (value, max = 160) => (value == null ? null : String(value).slice(0, max));

/** Build the public snapshot. Explicit allow-list, not a field filter. */
export function sanitizeSharedTrip(trip) {
  return {
    name: safe(trip.name, 120) || "A Yathrao trip",
    destination: safe(trip.destination, 160),
    startDate: trip.startDate || null,
    endDate: trip.endDate || null,
    travellers: Math.min(Math.max(Number(trip.travellers) || 1, 1), 20),
    cover: trip.cover
      ? {
          theme: safe(trip.cover.theme, 30),
          image: safe(trip.cover.image, 300),
          title: safe(trip.cover.title, 90),
          subtitle: safe(trip.cover.subtitle, 120),
        }
      : null,
    days: (trip.days || []).map((day, index) => {
      const blocks = (Array.isArray(day.blocks) ? day.blocks : [])
        .filter(Boolean)
        .slice(0, 80)
        .map((block) => ({
          type: safe(block.type, 20) || "visit",
          title: safe(block.title, 160),
          location: safe(block.location, 240),
          start: safe(block.start, 10),
          duration:
            Number.isFinite(Number(block.duration)) && Number(block.duration) > 0
              ? Math.round(Number(block.duration))
              : null,
          mode: safe(block.mode, 20),
          from: safe(block.from, 160),
          to: safe(block.to, 160),
        }))
        .filter((block) => block.title || block.location || block.from || block.to);
      return {
        index,
        date: day.date || null,
        zoneName: safe(day.zoneName, 80),
        endLimit: safe(day.endLimit, 10),
        stops: (day.stops || []).map((stop) => ({
          name: safe(stop.name, 160),
          category: safe(stop.category, 40),
          address: safe(stop.address, 240),
          time: safe(stop.time, 10),
          duration: Number(stop.duration) || null,
          lat: stop.lat != null && Number.isFinite(Number(stop.lat)) ? Number(stop.lat) : null,
          lng: stop.lng != null && Number.isFinite(Number(stop.lng)) ? Number(stop.lng) : null,
          isMeal: Boolean(stop.isMeal),
          mealType: safe(stop.mealType, 20),
          zoneName: safe(stop.zoneName, 80),
        })),
        ...(blocks.length ? { blocks } : {}),
      };
    }),
    stay: trip.stay
      ? {
          name: safe(trip.stay.name, 160),
          city: safe(trip.stay.city, 120),
          location: safe(trip.stay.location, 240),
          lat: trip.stay.lat != null && Number.isFinite(Number(trip.stay.lat)) ? Number(trip.stay.lat) : null,
          lng: trip.stay.lng != null && Number.isFinite(Number(trip.stay.lng)) ? Number(trip.stay.lng) : null,
        }
      : null,
    transport: trip.transport
      ? {
          operator: safe(trip.transport.operator, 160),
          service: safe(trip.transport.service, 160),
          mode: safe(trip.transport.mode, 20),
          depart: safe(trip.transport.depart, 40),
          arrive: safe(trip.transport.arrive, 40),
        }
      : null,
  };
}

export async function publishShare(uid, trip, token) {
  const store = requireDb();
  if (!uid) throw new Error("Sign in to create a share link.");
  const id = token || makeShareToken();
  await setDoc(doc(store, COLLECTION, id), {
    ownerId: uid,
    mode: "read-only",
    snapshot: sanitizeSharedTrip(trip),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return id;
}

export async function revokeShare(token) {
  if (!token) return;
  const store = requireDb();
  await deleteDoc(doc(store, COLLECTION, token));
}

export async function loadSharedTrip(token) {
  if (!token) return null;
  const store = requireDb();
  // A shared link must never spin forever. If Firestore cannot answer in a
  // reasonable time we show an honest connection error instead of a skeleton.
  const timeout = new Promise((_, reject) => {
    setTimeout(() => reject(new Error("The shared trip took too long to load. Check your connection and try again.")), 12000);
  });
  const snap = await Promise.race([getDoc(doc(store, COLLECTION, token)), timeout]);
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    id: snap.id,
    mode: data.mode || "read-only",
    snapshot: data.snapshot || null,
    createdAt: data.createdAt?.toDate?.().toISOString?.() || null,
  };
}

export function shareUrl(token) {
  if (typeof window === "undefined" || !token) return "";
  return `${window.location.origin}/s/${token}`;
}
