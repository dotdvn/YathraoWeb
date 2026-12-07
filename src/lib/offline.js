/**
 * Offline snapshot.
 *
 * The saved copy is explicitly a snapshot: it records when it was taken and the
 * UI must show that age. It is never presented as a live itinerary, price or
 * schedule. Only the fields needed to keep travelling are stored.
 */
import { readStore, writeStore } from "./storage";

const KEY = "offlineTripSnapshot";
const VERSION = 1;

export function saveOfflineSnapshot(trip) {
  if (!trip || !trip.days) return null;
  const snapshot = {
    version: VERSION,
    savedAt: new Date().toISOString(),
    trip: {
      id: trip.id,
      name: trip.name,
      destination: trip.destination,
      startDate: trip.startDate,
      endDate: trip.endDate,
      travellers: trip.travellers,
      budget: trip.budget,
      days: (trip.days || []).map((day) => ({
        id: day.id,
        date: day.date,
        zoneName: day.zoneName,
        endLimit: day.endLimit,
        stops: (day.stops || []).map((stop) => ({
          id: stop.id,
          name: stop.name,
          category: stop.category,
          address: stop.address,
          time: stop.time,
          duration: stop.duration,
          lat: stop.lat,
          lng: stop.lng,
          notes: stop.notes,
          visited: stop.visited,
          skipped: stop.skipped,
          isMeal: stop.isMeal,
          mealType: stop.mealType,
        })),
      })),
      stay: trip.stay
        ? {
            name: trip.stay.name,
            city: trip.stay.city,
            location: trip.stay.location,
            pricePerNight: trip.stay.pricePerNight,
            lat: trip.stay.lat,
            lng: trip.stay.lng,
          }
        : null,
      transport: trip.transport || null,
      documents: (trip.documents || []).map((doc) => ({
        id: doc.id,
        title: doc.title,
        type: doc.type,
        reference: doc.reference,
        date: doc.date,
        notes: doc.notes,
      })),
      checklist: trip.checklist || [],
      cover: trip.cover || null,
      personalEvents: trip.personalEvents || [],
    },
  };
  writeStore(KEY, snapshot);
  return snapshot;
}

export function readOfflineSnapshot() {
  const stored = readStore(KEY, null);
  if (!stored || stored.version !== VERSION || !stored.trip) return null;
  return stored;
}

export function clearOfflineSnapshot() {
  writeStore(KEY, null);
}

/** Human age of the snapshot; used everywhere it is shown. */
export function snapshotAge(savedAt) {
  if (!savedAt) return "unknown";
  const diff = Date.now() - new Date(savedAt).getTime();
  if (Number.isNaN(diff) || diff < 0) return "just now";
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  const days = Math.round(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}
