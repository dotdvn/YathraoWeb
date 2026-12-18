/**
 * Firestore data access, scoped to the signed-in traveller.
 *
 * Collections (see SETUP.md for the full structure):
 *   users/{uid}                                  profile
 *   users/{uid}/savedPlaces/{placeId}            shortlist
 *   trips/{tripId}                               trip header + plan snapshot
 *   trips/{tripId}/itineraryDays/{dayId}         one document per day
 *   trips/{tripId}/itineraryItems/{itemId}       stops, linked by dayId
 *   trips/{tripId}/expenses/{category}           budget inputs in paise
 *   destinations|places|hotels|hotelOffers|cache read-only catalog (server-written)
 *
 * Every write includes ownerId and is checked again by firestore.rules, so a
 * tampered client cannot read or edit another traveller's trip.
 */
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { db } from "./firebase";
import { calculateBudget } from "../data/budget";
import { addDays } from "./format";
import { dayPlanSummary } from "./itineraryBlocks";

const TRIP_LIMIT = 100;
const BATCH_LIMIT = 400;

const EXPENSE_FIELDS = {
  accommodation: "accommodationPerNight",
  train: "trainTotal",
  bus: "busTotal",
  flight: "flightTotal",
  other_transport: "otherTransportTotal",
  local_transport: "localPerDay",
  food: "foodPerPersonPerDay",
  attractions: "attractionsPerPerson",
  other: "otherTotal",
};

function requireDb() {
  if (!db) {
    throw new Error("Firebase is not configured. Add the VITE_FIREBASE_* variables and reload.");
  }
  return db;
}

const iso = (value) => {
  if (!value) return null;
  if (typeof value === "string") return value;
  if (typeof value.toDate === "function") return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  return null;
};

const numberOrNull = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

function chunk(list, size = BATCH_LIMIT) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

async function commit(operations) {
  const store = requireDb();
  for (const group of chunk(operations)) {
    const batch = writeBatch(store);
    for (const op of group) op(batch);
    await batch.commit();
  }
}

/* ------------------------------------------------------------------ profile */

export function profileFromAuthUser(authUser, data = null) {
  const email = data?.email || authUser.email || "";
  const name =
    data?.displayName ||
    authUser.displayName ||
    (email ? email.split("@")[0] : "") ||
    "Traveller";
  return {
    id: authUser.uid,
    name,
    email,
    photoURL: data?.photoURL || authUser.photoURL || null,
    preferences: data?.preferences && typeof data.preferences === "object" ? data.preferences : null,
    since: iso(data?.createdAt) || new Date().toISOString(),
  };
}

/** Create the users/{uid} profile on first sign-in; never overwrite a name. */
export async function ensureUserProfile(authUser) {
  const store = requireDb();
  const ref = doc(store, "users", authUser.uid);
  let snapshot = null;
  try {
    snapshot = await getDoc(ref);
  } catch {
    return profileFromAuthUser(authUser);
  }

  if (!snapshot.exists()) {
    const email = authUser.email || "";
    const displayName =
      authUser.displayName || (email ? email.split("@")[0] : "") || "Traveller";
    await setDoc(ref, {
      displayName,
      email,
      photoURL: authUser.photoURL || null,
      currency: "INR",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return profileFromAuthUser(authUser, { displayName, email, photoURL: authUser.photoURL });
  }

  const data = snapshot.data();
  if (!data.displayName && authUser.displayName) {
    await setDoc(ref, { displayName: authUser.displayName, updatedAt: serverTimestamp() }, {
      merge: true,
    });
    return profileFromAuthUser(authUser, { ...data, displayName: authUser.displayName });
  }
  return profileFromAuthUser(authUser, data);
}

export async function updateProfile(uid, changes) {
  const store = requireDb();
  const allowed = {};
  if (typeof changes.displayName === "string") {
    allowed.displayName = changes.displayName.trim().slice(0, 80) || "Traveller";
  }
  if (typeof changes.photoURL === "string" || changes.photoURL === null) {
    allowed.photoURL = changes.photoURL;
  }
  if (changes.preferences && typeof changes.preferences === "object") {
    allowed.preferences = normalizePreferences(changes.preferences);
  }
  // Allow direct profile fields for instagram, website, supportEmail
  if (typeof changes.instagram === "string") {
    allowed.instagram = String(changes.instagram).trim().slice(0, 50);
  }
  if (typeof changes.website === "string") {
    allowed.website = String(changes.website).trim().slice(0, 200);
  }
  if (typeof changes.supportEmail === "string") {
    allowed.supportEmail = String(changes.supportEmail).trim().slice(0, 120);
  }
  if (!Object.keys(allowed).length) return;
  allowed.updatedAt = serverTimestamp();
  await setDoc(doc(store, "users", uid), allowed, { merge: true });
}

/* -------------------------------------------------------------------- trips */

const uniqueStrings = (list, max = 16, length = 40) =>
  Array.isArray(list)
    ? [...new Set(list.map((value) => String(value).slice(0, length)).filter(Boolean))].slice(0, max)
    : [];

/** Preferences are optional; keep only the shape the rest of the app knows. */
function normalizePreferences(input) {
  const preferences = {
    cuisines: uniqueStrings(input.cuisines, 8),
    diet: uniqueStrings(input.diet, 6),
    budget: uniqueStrings(input.budget, 4),
    interests: uniqueStrings(input.interests, 12),
    stayTypes: uniqueStrings(input.stayTypes, 6),
    accessibility: uniqueStrings(input.accessibility, 8),
    transport: uniqueStrings(input.transport, 8),
    pace: ["relaxed", "balanced", "packed"].includes(input.pace) ? input.pace : "balanced",
    maxNightly: Math.min(Math.max(Number(input.maxNightly) || 0, 0), 100000),
    requireAc: Boolean(input.requireAc),
    requireBathroom: Boolean(input.requireBathroom),
    familyFriendly: Boolean(input.familyFriendly),
    notes: String(input.notes || "").slice(0, 300),
    instagram: String(input.instagram || "").slice(0, 50),
    website: String(input.website || "").slice(0, 200),
    supportEmail: String(input.supportEmail || "").slice(0, 120),
  };
  return preferences;
}

/** Booking references and travel documents saved with the trip. */
function shapeDocuments(documents) {
  if (!Array.isArray(documents)) return [];
  return documents.slice(0, 40).map((item, index) => ({
    id: String(item.id || `doc_${index}`).slice(0, 80),
    title: String(item.title || "Untitled document").slice(0, 120),
    type: String(item.type || "Note").slice(0, 40),
    reference: String(item.reference || "").slice(0, 120),
    date: item.date || null,
    notes: String(item.notes || "").slice(0, 600),
    fileName: item.fileName ? String(item.fileName).slice(0, 160) : null,
    url: item.url ? String(item.url).slice(0, 1200) : null,
    createdAt: item.createdAt || new Date().toISOString(),
  }));
}

function shapeActuals(actuals) {
  if (!actuals || typeof actuals !== "object") return {};
  const out = {};
  for (const [key, value] of Object.entries(actuals)) {
    const n = Number(value);
    if (Number.isFinite(n) && n >= 0 && n <= 100000000) {
      out[String(key).slice(0, 40)] = Math.round(n);
    }
  }
  return out;
}

/* ------------------------------------------------ 4.0 trip extensions */

function shapeChecklist(list) {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 200)
    .map((item, index) => ({
      id: String(item.id || `chk_${index}`).slice(0, 80),
      label: String(item.label || "").trim().slice(0, 120),
      category: String(item.category || "General").slice(0, 40),
      done: Boolean(item.done),
      seeded: Boolean(item.seeded),
      createdAt: item.createdAt || null,
    }))
    .filter((item) => item.label);
}

function shapeExpenseEntries(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 300).map((item, index) => ({
    id: String(item.id || `exp_${index}`).slice(0, 80),
    amount: Math.max(0, Math.round(Number(item.amount) || 0)),
    category: String(item.category || "other").slice(0, 30),
    paidBy: item.paidBy ? String(item.paidBy).slice(0, 60) : null,
    date: item.date || null,
    notes: String(item.notes || "").slice(0, 200),
    shared: Boolean(item.shared),
    createdAt: item.createdAt || null,
  }));
}

function shapePersonalEvents(list) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, 100).map((item, index) => ({
    id: String(item.id || `evt_${index}`).slice(0, 80),
    title: String(item.title || "").slice(0, 100),
    date: item.date || null,
    time: item.time || null,
    notes: String(item.notes || "").slice(0, 200),
  }));
}

function shapeCover(cover) {
  if (!cover || typeof cover !== "object") return null;
  return {
    theme: String(cover.theme || "forest").slice(0, 30),
    image: cover.image ? String(cover.image).slice(0, 300) : null,
    title: String(cover.title || "").slice(0, 90),
    subtitle: String(cover.subtitle || "").slice(0, 120),
    updatedAt: cover.updatedAt || null,
  };
}

function shapeShare(share) {
  if (!share || typeof share !== "object") return null;
  const mode = ["private", "read-only"].includes(share.mode) ? share.mode : "private";
  return {
    mode,
    token: mode === "read-only" && share.token ? String(share.token).slice(0, 80) : null,
    updatedAt: share.updatedAt || null,
  };
}

function tripHeader(uid, trip) {
  const days = Math.max(1, trip.days?.length || 1);
  const nights = Math.max(0, days - 1);
  const travellers = Math.min(Math.max(Number(trip.travellers) || 1, 1), 20);
  const budgetSummary = calculateBudget({
    ...(trip.expenses || {}),
    nights,
    travellers,
  });
  const stopCount = (trip.days || []).reduce((sum, day) => sum + dayPlanSummary(day).stops, 0);
  return {
    ownerId: uid,
    sourceLocalId: trip.sourceLocalId ? String(trip.sourceLocalId).slice(0, 120) : null,
    name: String(trip.name || trip.destination || "My trip").slice(0, 120),
    destination: String(trip.destination || "").slice(0, 160),
    startDate: trip.startDate || null,
    endDate: addDays(trip.startDate, nights),
    travellers,
    budget: trip.budget == null ? null : Math.max(0, Number(trip.budget) || 0),
    currency: "INR",
    status: ["draft", "planned", "completed"].includes(trip.status) ? trip.status : "draft",
    stay: shapeStay(trip.stay),
    transport: shapeTransport(trip.transport),
    dayCount: days,
    nightCount: nights,
    stopCount,
    total: Math.round(budgetSummary.total),
    perPerson: Math.round(budgetSummary.perPerson),
    documents: shapeDocuments(trip.documents),
    actualExpenses: shapeActuals(trip.actualExpenses),
    checklist: shapeChecklist(trip.checklist),
    cover: shapeCover(trip.cover),
    expenseEntries: shapeExpenseEntries(trip.expenseEntries),
    personalEvents: shapePersonalEvents(trip.personalEvents),
    journal: shapeJournal(trip.journal),
    share: shapeShare(trip.share),
    updatedAt: serverTimestamp(),
  };
}

/** Journal pages are capped so a photo-rich trip still fits one document. */
function shapeJournal(journal) {
  if (!Array.isArray(journal)) return [];
  return journal.slice(-40).map((entry) => ({
    id: String(entry.id || "page"),
    date: entry.date ? String(entry.date).slice(0, 10) : null,
    title: String(entry.title || "").slice(0, 120),
    body: String(entry.body || "").slice(0, 4000),
    place: String(entry.place || "").slice(0, 120),
    mood: String(entry.mood || "").slice(0, 40),
    stopId: entry.stopId ? String(entry.stopId).slice(0, 120) : null,
    photo: entry.photo ? String(entry.photo).slice(0, 900000) : null,
    createdAt: entry.createdAt ? String(entry.createdAt) : null,
  }));
}

/** A stay is a planning snapshot: the price is what the traveller chose, never a live rate. */
function shapeStay(stay) {
  if (!stay || !stay.name) return null;
  return {
    id: stay.id ? String(stay.id).slice(0, 160) : null,
    name: String(stay.name).slice(0, 160),
    city: stay.city ? String(stay.city).slice(0, 120) : null,
    location: stay.location ? String(stay.location).slice(0, 240) : null,
    pricePerNight: numberOrNull(stay.pricePerNight),
    priceStatus: stay.priceStatus || "estimated",
    priceSource: stay.priceSource || "planning_estimate",
    lat: numberOrNull(stay.lat),
    lng: numberOrNull(stay.lng),
    image: stay.image || null,
    rating: numberOrNull(stay.rating),
    reviews: numberOrNull(stay.reviews),
    amenities: Array.isArray(stay.amenities) ? stay.amenities.slice(0, 20) : [],
    ac: Boolean(stay.ac),
    attachedBathroom: Boolean(stay.attachedBathroom),
    bookingUrl: stay.bookingUrl || null,
    offerId: stay.offerId || null,
  };
}

function shapeTransport(option) {
  if (!option || !option.operator) return null;
  return {
    id: option.id ? String(option.id).slice(0, 160) : null,
    operator: String(option.operator).slice(0, 160),
    service: option.service ? String(option.service).slice(0, 160) : null,
    price: numberOrNull(option.price),
    mode: ["train", "bus", "flight", "local"].includes(option.mode) ? option.mode : null,
    depart: option.depart || null,
    arrive: option.arrive || null,
  };
}

/**
 * Timeline blocks live on the day document. They are optional, so a trip saved
 * before the timeline existed simply has no `blocks` field.
 */
function shapeBlocks(blocks) {
  if (!Array.isArray(blocks)) return null;
  return blocks.slice(0, 80).map((block) => ({
    id: String(block.id || "").slice(0, 80) || null,
    type: String(block.type || "visit").slice(0, 24),
    title: block.title ? String(block.title).slice(0, 160) : "",
    location: block.location ? String(block.location).slice(0, 200) : "",
    notes: block.notes ? String(block.notes).slice(0, 600) : "",
    start: block.start ? String(block.start).slice(0, 5) : "",
    duration: Math.max(0, Math.min(1440, Math.round(Number(block.duration) || 0))),
    durationSource: block.durationSource === "auto" ? "auto" : "manual",
    cost: numberOrNull(block.cost),
    link: block.link ? String(block.link).slice(0, 400) : "",
    done: Boolean(block.done),
    stopId: block.stopId ? String(block.stopId).slice(0, 80) : null,
    mode: block.mode ? String(block.mode).slice(0, 16) : null,
    fromStopId: block.fromStopId ? String(block.fromStopId).slice(0, 80) : null,
    toStopId: block.toStopId ? String(block.toStopId).slice(0, 80) : null,
    from: block.from ? String(block.from).slice(0, 120) : "",
    to: block.to ? String(block.to).slice(0, 120) : "",
    distanceKm: numberOrNull(block.distanceKm),
  }));
}

function dayOperations(batch, uid, tripId, days) {
  days.forEach((day, index) => {
    const dayId = `d${index}`;
    const blocks = shapeBlocks(day.blocks);
    batch.set(doc(requireDb(), "trips", tripId, "itineraryDays", dayId), {
      ownerId: uid,
      index,
      date: day.date || null,
      title: (day.title || `Day ${index + 1}`).slice(0, 80),
      ...(blocks ? { blocks } : {}),
      updatedAt: serverTimestamp(),
    });
    (day.stops || []).forEach((stop, position) => {
      batch.set(doc(requireDb(), "trips", tripId, "itineraryItems", `${dayId}-i${position}`), {
        ownerId: uid,
        dayId,
        position,
        placeId: stop.attractionId || stop.placeId || null,
        name: String(stop.name || "Stop").slice(0, 160),
        category: stop.category || null,
        lat: numberOrNull(stop.lat),
        lng: numberOrNull(stop.lng),
        address: stop.address || null,
        time: stop.time || null,
        duration: numberOrNull(stop.duration),
        notes: stop.notes ? String(stop.notes).slice(0, 600) : null,
        fee: numberOrNull(stop.fee),
        source: stop.source || null,
        sourceId: stop.sourceId || null,
        placeType: stop.placeType || null,
        mealSlot: stop.mealType || null,
        selectedByUser: Boolean(stop.selectedByUser),
        selectionStatus: stop.selectionStatus || null,
        zoneId: stop.zoneId || null,
        updatedAt: serverTimestamp(),
      });
    });
  });
}

function expenseOperations(batch, uid, tripId, expenses) {
  for (const [category, field] of Object.entries(EXPENSE_FIELDS)) {
    const amount = Math.max(0, Math.round((Number(expenses?.[field]) || 0) * 100));
    batch.set(
      doc(requireDb(), "trips", tripId, "expenses", category),
      {
        ownerId: uid,
        category,
        label: field,
        amountMinor: amount,
        currency: "INR",
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );
  }
}

/**
 * Replace days + items, deleting document ids the new plan no longer uses.
 * Children carry ownerId so reads stay a simple constrained query instead of a
 * per-document ownership lookup (Firestore limits get() calls per request).
 */
export async function replaceItinerary(uid, tripId, days = []) {
  const store = requireDb();
  const [daySnaps, itemSnaps] = await Promise.all([
    getDocs(
      query(collection(store, "trips", tripId, "itineraryDays"), where("ownerId", "==", uid)),
    ),
    getDocs(
      query(collection(store, "trips", tripId, "itineraryItems"), where("ownerId", "==", uid)),
    ),
  ]);
  const keepDays = new Set(days.map((_, index) => `d${index}`));
  const keepItems = new Set();
  days.forEach((day, index) => {
    (day.stops || []).forEach((_, position) => keepItems.add(`d${index}-i${position}`));
  });

  const stale = [];
  daySnaps.forEach((snap) => {
    if (!keepDays.has(snap.id)) stale.push(doc(store, "trips", tripId, "itineraryDays", snap.id));
  });
  itemSnaps.forEach((snap) => {
    if (!keepItems.has(snap.id)) stale.push(doc(store, "trips", tripId, "itineraryItems", snap.id));
  });

  await commit([
    ...stale.map((ref) => (batch) => batch.delete(ref)),
    (batch) => dayOperations(batch, uid, tripId, days),
  ]);
}

/** Create a trip from the planner draft, itinerary included. */
export async function createTripDoc(uid, trip) {
  const store = requireDb();
  const ref = doc(collection(store, "trips"));
  await setDoc(ref, {
    ...tripHeader(uid, trip),
    createdAt: serverTimestamp(),
  });
  await Promise.all([
    replaceItinerary(uid, ref.id, trip.days || []),
    saveExpenses(uid, ref.id, trip.expenses || {}),
  ]);
  return loadTripDoc(uid, ref.id);
}

export async function saveExpenses(uid, tripId, expenses) {
  await commit([(batch) => expenseOperations(batch, uid, tripId, expenses)]);
}

/**
 * Save the trip header, and optionally rewrite the itinerary documents.
 * `replaceItineraryDocs` is false when only the header changed, which keeps the
 * free daily write quota for real edits.
 */
export async function saveTripDoc(uid, tripId, trip, { replaceItineraryDocs = false } = {}) {
  const store = requireDb();
  const header = tripHeader(uid, trip);
  await setDoc(doc(store, "trips", tripId), header, { merge: true });
  if (replaceItineraryDocs) {
    await Promise.all([
      replaceItinerary(uid, tripId, trip.days || []),
      saveExpenses(uid, tripId, trip.expenses || {}),
    ]);
  }
  return tripId;
}

function shapeDays(daySnaps, itemSnaps) {
  const items = itemSnaps
    .map((snap) => ({ id: snap.id, ...snap.data() }))
    .sort((a, b) => (a.position || 0) - (b.position || 0));
  return daySnaps
    .map((snap) => ({ id: snap.id, ...snap.data() }))
    .sort((a, b) => (a.index || 0) - (b.index || 0))
    .map((day) => ({
      id: day.id,
      date: day.date || null,
      title: day.title || null,
      ...(Array.isArray(day.blocks) ? { blocks: day.blocks } : {}),
      stops: items
        .filter((item) => item.dayId === day.id)
        .map((item) => ({
          id: item.id,
          placeId: item.placeId || null,
          name: item.name,
          category: item.category || "attraction",
          lat: item.lat ?? null,
          lng: item.lng ?? null,
          address: item.address || null,
          time: item.time || "",
          duration: item.duration ?? 60,
          notes: item.notes || "",
          fee: item.fee ?? null,
          source: item.source || null,
          sourceId: item.sourceId || null,
          placeType: item.placeType || null,
          mealType: item.mealSlot || null,
          selectedByUser: Boolean(item.selectedByUser),
          selectionStatus: item.selectionStatus || null,
          zoneId: item.zoneId || null,
        })),
    }));
}

function shapeTripDoc(id, data, days, expenses) {
  return {
    id,
    sourceLocalId: data.sourceLocalId || null,
    name: data.name || "My trip",
    destination: data.destination || "",
    destinationLat: data.destinationLat ?? null,
    destinationLng: data.destinationLng ?? null,
    startDate: data.startDate || null,
    endDate: data.endDate || null,
    travellers: data.travellers || 1,
    budget: data.budget ?? null,
    currency: data.currency || "INR",
    status: data.status || "draft",
    stay: data.stay || null,
    transport: data.transport || null,
    days: days.length ? days : [{ id: "d0", date: data.startDate || null, title: "Day 1", stops: [] }],
    expenses,
    budgetSummary: {
      total: Number(data.total) || 0,
      perPerson: Number(data.perPerson) || 0,
      nights: Number(data.nightCount) || 0,
    },
    stopCount: Number(data.stopCount) || 0,
    nightCount: Number(data.nightCount) || 0,
    documents: Array.isArray(data.documents) ? data.documents : [],
    actualExpenses: data.actualExpenses && typeof data.actualExpenses === "object" ? data.actualExpenses : {},
    checklist: Array.isArray(data.checklist) ? data.checklist : [],
    cover: data.cover && typeof data.cover === "object" ? data.cover : null,
    expenseEntries: Array.isArray(data.expenseEntries) ? data.expenseEntries : [],
    personalEvents: Array.isArray(data.personalEvents) ? data.personalEvents : [],
    journal: Array.isArray(data.journal) ? data.journal : [],
    share: data.share && typeof data.share === "object" ? data.share : null,
    createdAt: iso(data.createdAt),
    updatedAt: iso(data.updatedAt) || new Date().toISOString(),
  };
}

export async function loadTripDoc(uid, tripId) {
  const store = requireDb();
  const ref = doc(store, "trips", tripId);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) throw new Error("Trip not found");
  const data = snapshot.data();
  if (data.ownerId !== uid) throw new Error("Trip not found");

  const [daySnaps, itemSnaps, expenseSnaps] = await Promise.all([
    getDocs(
      query(collection(store, "trips", tripId, "itineraryDays"), where("ownerId", "==", uid)),
    ),
    getDocs(
      query(collection(store, "trips", tripId, "itineraryItems"), where("ownerId", "==", uid)),
    ),
    getDocs(query(collection(store, "trips", tripId, "expenses"), where("ownerId", "==", uid))),
  ]);

  const expenses = {};
  expenseSnaps.forEach((snap) => {
    const row = snap.data();
    const field = EXPENSE_FIELDS[row.category];
    if (field) expenses[field] = Math.round(Number(row.amountMinor) || 0) / 100;
  });

  return shapeTripDoc(tripId, data, shapeDays(daySnaps.docs, itemSnaps.docs), expenses);
}

export async function listTrips(uid) {
  const store = requireDb();
  const snapshot = await getDocs(
    query(collection(store, "trips"), where("ownerId", "==", uid), limit(TRIP_LIMIT)),
  );
  return snapshot.docs
    .map((snap) => {
      const data = snap.data();
      return {
        id: snap.id,
        sourceLocalId: data.sourceLocalId || null,
        name: data.name || "My trip",
        destination: data.destination || "",
        startDate: data.startDate || null,
        endDate: data.endDate || null,
        travellers: data.travellers || 1,
        budget: data.budget ?? null,
        status: data.status || "draft",
        stopCount: Number(data.stopCount) || 0,
        nightCount: Number(data.nightCount) || 0,
        stay: data.stay || null,
        cover: data.cover || null,
        total: Number(data.total) || 0,
        perPerson: Number(data.perPerson) || 0,
        budgetSummary: {
          total: Number(data.total) || 0,
          perPerson: Number(data.perPerson) || 0,
        },
        updatedAt: iso(data.updatedAt) || new Date().toISOString(),
      };
    })
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
}

export async function deleteTripDoc(uid, tripId) {
  const store = requireDb();
  const collections = ["itineraryDays", "itineraryItems", "expenses"];
  const refs = [];
  for (const name of collections) {
    const snapshot = await getDocs(
      query(collection(store, "trips", tripId, name), where("ownerId", "==", uid)),
    );
    snapshot.forEach((snap) => refs.push(snap.ref));
  }
  await commit(refs.map((ref) => (batch) => batch.delete(ref)));
  await deleteDoc(doc(store, "trips", tripId));
}

/* ------------------------------------------------------------ saved places */

export async function listSavedPlaces(uid) {
  const store = requireDb();
  const snapshot = await getDocs(
    query(collection(store, "users", uid, "savedPlaces"), limit(200)),
  );
  return snapshot.docs
    .map((snap) => ({ id: snap.id, ...snap.data(), savedAt: iso(snap.data().createdAt) }))
    .sort((a, b) => new Date(b.savedAt || 0) - new Date(a.savedAt || 0));
}

export async function saveSavedPlace(uid, place) {
  const store = requireDb();
  if (!place?.name) throw new Error("A place name is required.");
  const key =
    place.source && place.sourceId
      ? `${place.source}_${place.sourceId}`
      : `${String(place.name).toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80)}`;
  const id = key.replace(/[^\w-]/g, "_").slice(0, 120);
  await setDoc(
    doc(store, "users", uid, "savedPlaces", id),
    {
      name: String(place.name).slice(0, 160),
      category: place.category || null,
      lat: numberOrNull(place.lat),
      lng: numberOrNull(place.lng),
      address: place.address || null,
      source: place.source || null,
      sourceId: place.sourceId || null,
      tripId: place.tripId || null,
      createdAt: serverTimestamp(),
    },
    { merge: true },
  );
  return listSavedPlaces(uid);
}

export async function deleteSavedPlace(uid, placeId) {
  const store = requireDb();
  await deleteDoc(doc(store, "users", uid, "savedPlaces", placeId));
  return listSavedPlaces(uid);
}

