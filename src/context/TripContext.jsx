import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { attractions } from "../data/attractions";
import { calculateBudget } from "../data/budget";
import { addDays, nightsBetween, todayISO, uid } from "../lib/format";
import { readStore, removeStore, writeStore } from "../lib/storage";
import { saveOfflineSnapshot } from "../lib/offline";
import {
  cleanBlocks,
  dayPlanSummary,
  duplicateBlock as copyBlock,
  makeBlock,
  resolveDayBlocks,
  toMinutes,
} from "../lib/itineraryBlocks";
import {
  createTripDoc,
  deleteTripDoc,
  listTrips,
  loadTripDoc,
  saveTripDoc,
} from "../lib/firestore";
import { useAuth } from "./AuthContext";

const TripContext = createContext(null);

/**
 * Budget inputs. Transport is split by mode so the summary can show train, bus
 * and flight spend separately, as the brief requires.
 */
const defaultExpenses = {
  accommodationPerNight: 3200,
  trainTotal: 0,
  busTotal: 0,
  flightTotal: 0,
  otherTransportTotal: 4200,
  foodPerPersonPerDay: 750,
  attractionsPerPerson: 900,
  localPerDay: 350,
  otherTotal: 2500,
};

/** Older drafts stored a single `transportTotal`; keep the money, relabel it. */
function migrateExpenses(expenses) {
  if (!expenses) return { ...defaultExpenses };
  const next = { ...defaultExpenses, ...expenses };
  if (expenses.transportTotal !== undefined && expenses.trainTotal === undefined) {
    next.otherTransportTotal = Number(expenses.transportTotal) || 0;
  }
  delete next.transportTotal;
  return next;
}

/** New trip fields introduced in 4.0. Kept optional so older drafts still load. */
export const DEFAULT_SHARE = { mode: "private", token: null, updatedAt: null };

export const DEFAULT_CHECKLIST = [];

function makeStop(place, time, notes = "") {
  const source =
    typeof place === "string" ? attractions.find((item) => item.id === place) : place;
  if (!source?.name) return null;
  return {
    id: uid("stop"),
    attractionId: source.attractionId || source.id || null,
    name: source.name,
    category: source.category || "attraction",
    duration: source.duration ?? 60,
    fee: source.fee ?? 0,
    lat: source.lat,
    lng: source.lng,
    destination: source.destination || null,
    state: source.state || null,
    address: source.address || null,
    source: source.source || null,
    sourceId: source.sourceId || null,
    time,
    notes,
  };
}

function sampleTrip() {
  const day1 = ["kochi-st-francis", "kochi-princess", "kochi-jew-town", "kochi-nets"]
    .map((id, i) => makeStop(id, ["09:30", "10:45", "12:15", "16:45"][i]))
    .filter(Boolean);
  const day2 = ["kochi-mattancherry", "kochi-beach", "kochi-kathakali"]
    .map((id, i) => makeStop(id, ["09:45", "11:15", "17:15"][i], i === 2 ? "Book seats in the morning; the make-up demo starts at 5pm." : ""))
    .filter(Boolean);
  const day3 = ["kochi-fort"].map((id) => makeStop(id, "08:30")).filter(Boolean);

  return {
    id: "draft",
    name: "Fort Kochi, slowly",
    destination: "Fort Kochi",
    startDate: todayISO(21),
    endDate: addDays(todayISO(21), 2),
    travellers: 2,
    budget: 45000,
    days: [
      { id: uid("day"), stops: day1 },
      { id: uid("day"), stops: day2 },
      { id: uid("day"), stops: day3 },
    ],
    stay: null,
    transport: null,
    documents: [],
    actualExpenses: {},
    expenses: { ...defaultExpenses },
    checklist: [],
    cover: null,
    expenseEntries: [],
    personalEvents: [],
    journal: [],
    share: { ...DEFAULT_SHARE },
    updatedAt: new Date().toISOString(),
  };
}

function emptyTrip() {
  return {
    id: "draft",
    name: "My trip",
    destination: "",
    startDate: todayISO(14),
    endDate: todayISO(14),
    travellers: 2,
    budget: 40000,
    days: [{ id: uid("day"), stops: [] }],
    stay: null,
    transport: null,
    documents: [],
    actualExpenses: {},
    expenses: { ...defaultExpenses },
    checklist: [],
    cover: null,
    expenseEntries: [],
    personalEvents: [],
    journal: [],
    share: { ...DEFAULT_SHARE },
    updatedAt: new Date().toISOString(),
  };
}

/** Server trip -> the shape the planner UI already uses. */
function fromServer(serverTrip) {
  return {
    id: serverTrip.id,
    sourceLocalId: serverTrip.sourceLocalId || null,
    name: serverTrip.name,
    destination: serverTrip.destination || "",
    startDate: serverTrip.startDate || todayISO(14),
    endDate: serverTrip.endDate || addDays(serverTrip.startDate || todayISO(14), Math.max(0, (serverTrip.days?.length || 1) - 1)),
    travellers: serverTrip.travellers || 1,
    budget: serverTrip.budget ?? 40000,
    days: (serverTrip.days?.length ? serverTrip.days : [{ stops: [] }]).map((day, index) => ({
      id: day.id || uid("day"),
      date: day.date || null,
      ...(Array.isArray(day.blocks) ? { blocks: day.blocks } : {}),
      stops: (day.stops || []).map((stop) => ({
        id: stop.id,
        attractionId: stop.placeId || null,
        name: stop.name,
        category: stop.category || "attraction",
        duration: stop.duration ?? 60,
        fee: stop.fee ?? 0,
        lat: stop.lat,
        lng: stop.lng,
        address: stop.address || null,
        source: stop.source || null,
        sourceId: stop.sourceId || null,
        time: stop.time || "",
        notes: stop.notes || "",
        placeType: stop.placeType || null,
        mealType: stop.mealType || null,
        isMeal: Boolean(stop.mealSlot || stop.mealType),
        selectedByUser: Boolean(stop.selectedByUser),
        selectionStatus: stop.selectionStatus || null,
        zoneId: stop.zoneId || null,
        pinned: Boolean(stop.pinned),
        visited: Boolean(stop.visited),
        skipped: Boolean(stop.skipped),
      })),
      index,
    })),
    stay: serverTrip.stay || null,
    transport: serverTrip.transport || null,
    documents: Array.isArray(serverTrip.documents) ? serverTrip.documents : [],
    actualExpenses:
      serverTrip.actualExpenses && typeof serverTrip.actualExpenses === "object"
        ? serverTrip.actualExpenses
        : {},
    expenses: migrateExpenses(serverTrip.expenses),
    checklist: Array.isArray(serverTrip.checklist) ? serverTrip.checklist : [],
    cover: serverTrip.cover && typeof serverTrip.cover === "object" ? serverTrip.cover : null,
    expenseEntries: Array.isArray(serverTrip.expenseEntries) ? serverTrip.expenseEntries : [],
    personalEvents: Array.isArray(serverTrip.personalEvents) ? serverTrip.personalEvents : [],
    journal: Array.isArray(serverTrip.journal) ? serverTrip.journal : [],
    share:
      serverTrip.share && typeof serverTrip.share === "object"
        ? { ...DEFAULT_SHARE, ...serverTrip.share }
        : { ...DEFAULT_SHARE },
    updatedAt: serverTrip.updatedAt,
  };
}

const toSavedRecord = (summary) => ({
  id: summary.id,
  sourceLocalId: summary.sourceLocalId || null,
  name: summary.name,
  destination: summary.destination,
  startDate: summary.startDate,
  endDate: summary.endDate,
  travellers: summary.travellers,
  nightCount: summary.nightCount,
  stopCount: summary.stopCount,
  total: summary.total ?? summary.budgetSummary?.total ?? 0,
  perPerson: summary.perPerson ?? Math.round(summary.budgetSummary?.perPerson || 0),
  days: Array.from({ length: Math.max(1, (summary.nightCount || 0) + 1) }, () => ({ stops: [] })),
  stay: summary.stay || null,
  cover: summary.cover || null,
  savedAt: summary.updatedAt,
});

/** Identity of the itinerary documents; header-only edits skip those writes. */
const itinerarySignature = (trip) => JSON.stringify({ days: trip.days, expenses: trip.expenses });

const countStops = (trip) =>
  (trip?.days || []).reduce((sum, day) => sum + (day.stops?.length || 0), 0);

/** A trip is a duplicate when it came from the same device record, or is the
 * same plan (name + dates). Name-only matches are too loose to be safe. */
const localTripKey = (trip) =>
  `${String(trip.name || "").trim().toLowerCase()}|${trip.startDate || ""}|${trip.endDate || ""}`;

export function TripProvider({ children }) {
  const { user, ready: authReady, mode } = useAuth();
  const cloud = mode === "firebase";
  const [trip, setTrip] = useState(() => {
    // Guest work and signed-in work have separate draft keys so signing in or
    // out never overwrites the other side's unsaved itinerary.
    const stored = user
      ? readStore("draft", null)
      : readStore("guestDraft", null) || readStore("draft", null);
    if (!stored) return sampleTrip();
    const startDate = stored.startDate || todayISO(14);
    const endDate =
      stored.endDate || addDays(startDate, Math.max(0, (stored.days?.length || 1) - 1));
    return {
      ...stored,
      startDate,
      endDate,
      expenses: migrateExpenses(stored.expenses),
      journal: Array.isArray(stored.journal) ? stored.journal : [],
    };
  });
  const [localTrips, setLocalTrips] = useState(() => readStore("savedTrips", []));
  const [cloudTrips, setCloudTrips] = useState([]);
  const [serverId, setServerId] = useState(null);
  const [syncState, setSyncState] = useState("local"); // local | loading | saving | saved | error
  const [syncError, setSyncError] = useState("");
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const hydratedFor = useRef(null);
  const lastItinerary = useRef(null);
  const wasSignedIn = useRef(Boolean(user));

  // Guests own everything in this browser. Signed-in travellers read the cloud
  // list; the local list is kept untouched for an explicit import.
  const savedTrips = useMemo(
    () => (user && cloud ? cloudTrips : localTrips),
    [user, cloud, cloudTrips, localTrips],
  );

  // Drafts are always persisted, to the side that owns them. A guest's draft
  // must survive signing in and out untouched.
  useEffect(() => {
    const key = user ? "draft" : "guestDraft";
    const timer = setTimeout(
      () => writeStore(key, { ...trip, updatedAt: new Date().toISOString() }),
      250,
    );
    return () => clearTimeout(timer);
  }, [trip, user]);


  // Keep a local offline copy fresh. It is a snapshot with its own timestamp,
  // never presented as live data.
  useEffect(() => {
    if (!trip?.days?.length) return undefined;
    const timer = setTimeout(() => {
      saveOfflineSnapshot(trip);
    }, 1200);
    return () => clearTimeout(timer);
  }, [trip]);

  // Load the signed-in traveller's cloud trips. New accounts are NOT given an
  // automatic copy of the device draft: importing guest work is an explicit,
  // reviewable choice handled by importLocalTrips().
  useEffect(() => {
    if (!authReady) return undefined;
    if (!user || !cloud) {
      hydratedFor.current = null;
      setServerId(null);
      setSyncState("local");
      setCloudTrips([]);
      setLocalTrips(readStore("savedTrips", []));
      // Returning to guest mode restores the draft this device was building,
      // without touching the guest's saved trips.
      if (wasSignedIn.current) {
        const stored = readStore("guestDraft", null) || readStore("draft", null);
        if (stored) {
          const startDate = stored.startDate || todayISO(14);
          setTrip({
            ...stored,
            id: stored.id || "draft",
            startDate,
            endDate:
              stored.endDate || addDays(startDate, Math.max(0, (stored.days?.length || 1) - 1)),
            expenses: migrateExpenses(stored.expenses),
            journal: Array.isArray(stored.journal) ? stored.journal : [],
          });
        }
      }
      wasSignedIn.current = false;
      return undefined;
    }
    wasSignedIn.current = true;
    if (hydratedFor.current === user.id) return undefined;
    let alive = true;
    setSyncState("loading");
    (async () => {
      const trips = await listTrips(user.id);
      if (!alive) return;
      setCloudTrips(trips.map(toSavedRecord));
      if (trips.length) {
        const full = await loadTripDoc(user.id, trips[0].id);
        if (!alive) return;
        const current = fromServer(full);
        setTrip(current);
        lastItinerary.current = itinerarySignature(current);
        setServerId(full.id);
        setSyncState("saved");
        setLastSyncedAt(new Date().toISOString());
      } else {
        // No cloud trips yet. Keep the local draft open and let the traveller
        // decide whether to import the trips found on this device.
        setServerId(null);
        setSyncState("local");
      }
      hydratedFor.current = user.id;
    })().catch((err) => {
      if (!alive) return;
      setSyncState("error");
      setSyncError(err.message || "Could not reach your saved trips.");
    });
    return () => {
      alive = false;
    };
  }, [authReady, user, cloud]);

  // Debounced autosave to the server while signed in.
  useEffect(() => {
    if (!user || !cloud || !serverId || hydratedFor.current !== user.id) return undefined;
    const snapshot = trip;
    if (snapshot.id !== serverId) return undefined;
    const signature = itinerarySignature(snapshot);
    const timer = setTimeout(() => {
      setSyncState("saving");
      saveTripDoc(user.id, serverId, snapshot, {
        replaceItineraryDocs: signature !== lastItinerary.current,
      })
        .then(() => {
          lastItinerary.current = signature;
          setSyncState("saved");
          setSyncError("");
          setLastSyncedAt(new Date().toISOString());
        })
        .catch((err) => {
          setSyncState("error");
          setSyncError(err.message || "Autosave failed. Your changes are still on this device.");
        });
    }, 1200);
    return () => clearTimeout(timer);
  }, [trip, serverId, user, cloud]);

  const patch = useCallback((changes) => setTrip((prev) => ({ ...prev, ...changes })), []);

  const setField = useCallback((key, value) => setTrip((prev) => ({ ...prev, [key]: value })), []);

  /** A timeline card for a stop, so the schedule never hides a place. */
  const stopBlockFor = (stop, index = 0) => ({
    id: uid("blk"),
    type: stop.isRest ? "rest" : stop.isMeal ? "food" : "visit",
    title: stop.name,
    location: stop.address || stop.zoneName || "",
    notes: stop.notes || "",
    start: stop.time || "",
    duration: Number(stop.duration) > 0 ? Math.round(Number(stop.duration)) : 45,
    durationSource: "manual",
    cost: stop.fee ?? null,
    done: Boolean(stop.visited),
    stopId: stop.id,
    order: index,
  });

  /**
   * Add a block for a stop that was just added, but only on days that already
   * have a saved timeline. Untouched days keep the automatic view.
   */
  const syncStopBlock = useCallback((dayId, stopId) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((day) => {
        if (day.id !== dayId || !Array.isArray(day.blocks)) return day;
        if (day.blocks.some((block) => block.stopId === stopId)) return day;
        const stop = day.stops.find((row) => row.id === stopId);
        if (!stop) return day;
        const start = toMinutes(stop.time);
        const next = [...day.blocks, stopBlockFor(stop)];
        if (start != null) {
          next.sort((a, b) => {
            const aStart = toMinutes(a.start);
            const bStart = toMinutes(b.start);
            if (aStart == null) return 1;
            if (bStart == null) return -1;
            return aStart - bStart;
          });
        }
        return { ...day, blocks: cleanBlocks(next) };
      }),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const addStop = useCallback((dayId, place) => {
    setTrip((prev) => {
      const day = prev.days.find((d) => d.id === dayId);
      if (!day) return prev;
      const last = day.stops[day.stops.length - 1];
      const time = last
        ? (() => {
            const [h, m] = (last.time || "10:00").split(":").map(Number);
            const total = h * 60 + m + (last.duration || 60) + 30;
            if (total >= 24 * 60) return "10:00";
            return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
          })()
        : "10:00";
      const stop = makeStop(place, time);
      if (!stop) return prev;
      return {
        ...prev,
        days: prev.days.map((d) =>
          d.id === dayId
            ? {
                ...d,
                stops: [...d.stops, stop],
                ...(Array.isArray(d.blocks)
                  ? { blocks: cleanBlocks([...d.blocks, stopBlockFor(stop, d.stops.length)]) }
                  : {}),
              }
            : d,
        ),
      };
    });
  }, []);

  const removeStop = useCallback((dayId, stopId) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id === dayId
          ? {
              ...d,
              stops: d.stops.filter((s) => s.id !== stopId),
              ...(Array.isArray(d.blocks)
                ? { blocks: d.blocks.filter((block) => block.stopId !== stopId) }
                : {}),
            }
          : d,
      ),
    }));
  }, []);

  /* ------------------------------------------------------- timeline blocks */

  /**
   * Write one day's detailed timeline. The first edit materialises the view
   * built from the existing stops, so older trips get blocks without any
   * migration step and without changing the stops themselves.
   */
  const setDayBlocks = useCallback((dayId, updater) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((day) => {
        if (day.id !== dayId) return day;
        const current = resolveDayBlocks(day);
        const next = typeof updater === "function" ? updater(current) : updater;
        return { ...day, blocks: cleanBlocks(Array.isArray(next) ? next : []) };
      }),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const addBlock = useCallback(
    (dayId, block) => {
      const row = { ...makeBlock(block), ...block, id: block?.id || uid("blk") };
      setDayBlocks(dayId, (blocks) => {
        // A block with a start time drops into time order; one without a time
        // is added at the end, where it can be filled in later.
        const start = toMinutes(row.start);
        if (start == null) return [...blocks, row];
        const index = blocks.findIndex((item) => {
          const itemStart = toMinutes(item.start);
          return itemStart != null && itemStart > start;
        });
        const next = [...blocks];
        next.splice(index < 0 ? next.length : index, 0, row);
        return next;
      });
      return row;
    },
    [setDayBlocks],
  );

  const updateBlock = useCallback((dayId, blockId, changes) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((day) => {
        if (day.id !== dayId) return day;
        const current = resolveDayBlocks(day);
        const target = current.find((block) => block.id === blockId);
        const blocks = current.map((block) => {
          if (block.id !== blockId) return block;
          const next = { ...block, ...changes };
          delete next.derived;
          return next;
        });
        // A finished visit also marks its linked stop as visited, so the map
        // and the stop card stay in step with the timeline.
        const stops =
          changes.done !== undefined && target?.stopId
            ? day.stops.map((stop) =>
                stop.id === target.stopId
                  ? { ...stop, visited: Boolean(changes.done) }
                  : stop,
              )
            : day.stops;
        return { ...day, blocks: cleanBlocks(blocks), stops };
      }),
      updatedAt: new Date().toISOString(),
    }));
  }, []);

  const removeBlock = useCallback(
    (dayId, blockId) => {
      setDayBlocks(dayId, (blocks) => blocks.filter((block) => block.id !== blockId));
    },
    [setDayBlocks],
  );

  const duplicateBlock = useCallback(
    (dayId, blockId) => {
      setDayBlocks(dayId, (blocks) => {
        const index = blocks.findIndex((block) => block.id === blockId);
        if (index < 0) return blocks;
        const copy = copyBlock(blocks[index]);
        const next = [...blocks];
        next.splice(index + 1, 0, copy);
        return next;
      });
    },
    [setDayBlocks],
  );

  const moveBlock = useCallback(
    (dayId, from, to) => {
      setDayBlocks(dayId, (blocks) => {
        if (to < 0 || to >= blocks.length || from === to) return blocks;
        const next = [...blocks];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return next;
      });
    },
    [setDayBlocks],
  );

  /** Move one block (not a whole stop) to another day of the same trip. */
  const moveBlockToDay = useCallback((fromDayId, blockId, toDayId) => {
    if (!fromDayId || !toDayId || fromDayId === toDayId) return null;
    setTrip((prev) => {
      const fromDay = prev.days.find((day) => day.id === fromDayId);
      const toDay = prev.days.find((day) => day.id === toDayId);
      const block = resolveDayBlocks(fromDay).find((row) => row.id === blockId);
      if (!fromDay || !toDay || !block) return prev;
      const moved = { ...block };
      delete moved.derived;
      return {
        ...prev,
        days: prev.days.map((day) => {
          if (day.id === fromDayId) {
            return {
              ...day,
              blocks: cleanBlocks(
                resolveDayBlocks(day).filter((row) => row.id !== blockId),
              ),
            };
          }
          if (day.id === toDayId) {
            return {
              ...day,
              blocks: cleanBlocks([...resolveDayBlocks(day), moved]),
            };
          }
          return day;
        }),
        updatedAt: new Date().toISOString(),
      };
    });
    return true;
  }, []);

  const updateStop = useCallback((dayId, stopId, changes) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) =>
        d.id === dayId
          ? { ...d, stops: d.stops.map((s) => (s.id === stopId ? { ...s, ...changes } : s)) }
          : d,
      ),
    }));
  }, []);

  const moveStop = useCallback((dayId, from, to) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        if (d.id !== dayId) return d;
        if (to < 0 || to >= d.stops.length || from === to) return d;
        const next = [...d.stops];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return { ...d, stops: next };
      }),
    }));
  }, []);

  /** Move a stop to another day, appending it and giving it a workable time. */
  const moveStopToDay = useCallback((fromDayId, stopId, toDayId) => {
    if (!fromDayId || !toDayId || fromDayId === toDayId) return;
    setTrip((prev) => {
      const from = prev.days.find((day) => day.id === fromDayId);
      const to = prev.days.find((day) => day.id === toDayId);
      const stop = from?.stops.find((row) => row.id === stopId);
      if (!from || !to || !stop) return prev;
      const last = to.stops[to.stops.length - 1];
      const time = last
        ? (() => {
            const [h, m] = (last.time || "10:00").split(":").map(Number);
            const total = h * 60 + (m || 0) + (last.duration || 60) + 30;
            if (total >= 24 * 60) return "10:00";
            return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
          })()
        : "10:00";
      return {
        ...prev,
        days: prev.days.map((day) => {
          if (day.id === fromDayId) {
            return {
              ...day,
              stops: day.stops.filter((row) => row.id !== stopId),
              ...(Array.isArray(day.blocks)
                ? { blocks: day.blocks.filter((block) => block.stopId !== stopId) }
                : {}),
            };
          }
          if (day.id === toDayId) {
            const moved = { ...stop, time, selectedByUser: true };
            return {
              ...day,
              stops: [...day.stops, moved],
              ...(Array.isArray(day.blocks)
                ? { blocks: cleanBlocks([...day.blocks, stopBlockFor(moved)]) }
                : {}),
            };
          }
          return day;
        }),
        updatedAt: new Date().toISOString(),
      };
    });
  }, []);

  const setDateRange = useCallback((startDate, endDate) => {
    setTrip((prev) => {
      const s = startDate ?? prev.startDate;
      let e = endDate ?? prev.endDate ?? addDays(s, Math.max(0, (prev.days?.length || 1) - 1));
      if (e < s) e = s;
      const count = Math.max(1, nightsBetween(s, e) + 1);
      const days = [...(prev.days || [])];
      while (days.length < count) days.push({ id: uid("day"), stops: [] });
      if (days.length > count) days.length = count;
      return { ...prev, startDate: s, endDate: e, days };
    });
  }, []);

  const addDay = useCallback(() => {
    setTrip((prev) => {
      const end = prev.endDate || addDays(prev.startDate, Math.max(0, prev.days.length - 1));
      return {
        ...prev,
        endDate: addDays(end, 1),
        days: [...prev.days, { id: uid("day"), stops: [] }],
      };
    });
  }, []);

  const removeDay = useCallback((dayId) => {
    setTrip((prev) => {
      if (prev.days.length <= 1) return prev;
      const days = prev.days.filter((d) => d.id !== dayId);
      return {
        ...prev,
        days,
        endDate: addDays(prev.startDate, Math.max(0, days.length - 1)),
      };
    });
  }, []);

  const setStay = useCallback((stay) => {
    setTrip((prev) => ({
      ...prev,
      stay: stay
        ? {
            id: stay.id,
            name: stay.name,
            city: stay.city,
            location: stay.location,
            pricePerNight: stay.pricePerNight,
            image: stay.image,
            rating: stay.rating,
            reviews: stay.reviews ?? null,
            priceStatus: stay.priceStatus || null,
            priceSource: stay.priceSource || null,
            lat: stay.lat ?? null,
            lng: stay.lng ?? null,
            amenities: Array.isArray(stay.amenities) ? stay.amenities : [],
            ac: Boolean(stay.ac),
            attachedBathroom: Boolean(stay.attachedBathroom),
            bookingUrl: stay.bookingUrl || null,
          }
        : null,
      expenses: stay?.pricePerNight
        ? { ...prev.expenses, accommodationPerNight: stay.pricePerNight }
        : prev.expenses,
    }));
  }, []);

  const setTransport = useCallback((option, mode) => {
    setTrip((prev) => {
      const expenses = { ...prev.expenses };
      if (option?.price) {
        const total = option.price * (mode === "local" ? 1 : prev.travellers);
        if (mode === "train") expenses.trainTotal = total;
        if (mode === "bus") expenses.busTotal = total;
        if (mode === "flight") expenses.flightTotal = total;
      }
      return {
        ...prev,
        transport: option
          ? {
              id: option.id,
              operator: option.operator,
              service: option.service,
              price: option.price,
              mode,
              depart: option.depart,
              arrive: option.arrive,
            }
          : null,
        expenses,
      };
    });
  }, []);

  const updateExpenses = useCallback((changes) => {
    setTrip((prev) => ({ ...prev, expenses: { ...prev.expenses, ...changes } }));
  }, []);

  const setDocuments = useCallback((next) => {
    setTrip((prev) => ({
      ...prev,
      documents: typeof next === "function" ? next(prev.documents || []) : next,
    }));
  }, []);

  const setActualExpenses = useCallback((changes) => {
    setTrip((prev) => ({
      ...prev,
      actualExpenses:
        typeof changes === "function"
          ? changes(prev.actualExpenses || {})
          : { ...(prev.actualExpenses || {}), ...changes },
    }));
  }, []);

  /* -------------------------------------------------- 4.0 trip extensions */

  const setChecklist = useCallback((next) => {
    setTrip((prev) => ({
      ...prev,
      checklist: typeof next === "function" ? next(prev.checklist || []) : next,
    }));
  }, []);

  const addChecklistItem = useCallback((item) => {
    if (!item?.label?.trim()) return;
    setTrip((prev) => ({
      ...prev,
      checklist: [
        ...(prev.checklist || []),
        {
          id: uid("chk"),
          label: String(item.label).trim().slice(0, 120),
          category: item.category || "General",
          done: false,
          seeded: Boolean(item.seeded),
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }, []);

  const toggleChecklistItem = useCallback((id) => {
    setTrip((prev) => ({
      ...prev,
      checklist: (prev.checklist || []).map((item) =>
        item.id === id ? { ...item, done: !item.done } : item,
      ),
    }));
  }, []);

  const removeChecklistItem = useCallback((id) => {
    setTrip((prev) => ({
      ...prev,
      checklist: (prev.checklist || []).filter((item) => item.id !== id),
    }));
  }, []);

  const applyChecklistTemplate = useCallback((items = []) => {
    setTrip((prev) => {
      const existing = new Set((prev.checklist || []).map((item) => item.label.toLowerCase()));
      const additions = items
        .filter((item) => !existing.has(String(item.label).toLowerCase()))
        .map((item) => ({
          id: uid("chk"),
          label: String(item.label).slice(0, 120),
          category: item.category || "General",
          done: false,
          seeded: true,
          createdAt: new Date().toISOString(),
        }));
      return { ...prev, checklist: [...(prev.checklist || []), ...additions] };
    });
  }, []);

  const setCover = useCallback((cover) => {
    setTrip((prev) => ({
      ...prev,
      cover: cover
        ? {
            theme: cover.theme || "forest",
            image: cover.image || null,
            title: String(cover.title || prev.name || "My trip").slice(0, 90),
            subtitle: String(cover.subtitle || "").slice(0, 120),
            updatedAt: new Date().toISOString(),
          }
        : null,
    }));
  }, []);

  const addExpenseEntry = useCallback((entry) => {
    const amount = Math.max(0, Number(entry?.amount) || 0);
    if (!amount) return;
    const category = entry.category || "other";
    setTrip((prev) => {
      const actual = { ...(prev.actualExpenses || {}) };
      actual[category] = Math.round((Number(actual[category]) || 0) + amount);
      return {
        ...prev,
        actualExpenses: actual,
        expenseEntries: [
          ...(prev.expenseEntries || []),
          {
            id: uid("exp"),
            amount: Math.round(amount),
            category,
            paidBy: String(entry.paidBy || "").slice(0, 60) || null,
            date: entry.date || new Date().toISOString().slice(0, 10),
            notes: String(entry.notes || "").slice(0, 200),
            shared: Boolean(entry.shared),
            createdAt: new Date().toISOString(),
          },
        ],
      };
    });
  }, []);

  const removeExpenseEntry = useCallback((id) => {
    setTrip((prev) => {
      const entry = (prev.expenseEntries || []).find((row) => row.id === id);
      if (!entry) return prev;
      const actual = { ...(prev.actualExpenses || {}) };
      actual[entry.category] = Math.max(
        0,
        Math.round((Number(actual[entry.category]) || 0) - Number(entry.amount || 0)),
      );
      return {
        ...prev,
        actualExpenses: actual,
        expenseEntries: (prev.expenseEntries || []).filter((row) => row.id !== id),
      };
    });
  }, []);

  /* ------------------------------------------------------- travel journal */

  const addJournalEntry = useCallback((entry) => {
    if (!entry) return;
    const hasWords = Boolean(String(entry.title || entry.body || entry.place || "").trim());
    if (!hasWords && !entry.photo) return;
    setTrip((prev) => ({
      ...prev,
      journal: [
        ...(prev.journal || []),
        {
          id: uid("page"),
          date: entry.date || todayISO(),
          title: String(entry.title || "A page from the road").slice(0, 120),
          body: String(entry.body || "").slice(0, 4000),
          place: String(entry.place || "").slice(0, 120),
          mood: String(entry.mood || "").slice(0, 40),
          stopId: entry.stopId || null,
          photo: entry.photo || null,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  }, []);

  const updateJournalEntry = useCallback((id, changes) => {
    setTrip((prev) => ({
      ...prev,
      journal: (prev.journal || []).map((entry) =>
        entry.id === id ? { ...entry, ...changes, updatedAt: new Date().toISOString() } : entry,
      ),
    }));
  }, []);

  const removeJournalEntry = useCallback((id) => {
    setTrip((prev) => ({
      ...prev,
      journal: (prev.journal || []).filter((entry) => entry.id !== id),
    }));
  }, []);

  const addPersonalEvent = useCallback((event) => {
    if (!event?.title?.trim() || !event.date) return;
    setTrip((prev) => ({
      ...prev,
      personalEvents: [
        ...(prev.personalEvents || []),
        {
          id: uid("evt"),
          title: String(event.title).trim().slice(0, 100),
          date: event.date,
          time: event.time || null,
          notes: String(event.notes || "").slice(0, 200),
        },
      ],
    }));
  }, []);

  const removePersonalEvent = useCallback((id) => {
    setTrip((prev) => ({
      ...prev,
      personalEvents: (prev.personalEvents || []).filter((event) => event.id !== id),
    }));
  }, []);

  const setShare = useCallback((settings) => {
    setTrip((prev) => ({
      ...prev,
      share: { ...DEFAULT_SHARE, ...(prev.share || {}), ...settings, updatedAt: new Date().toISOString() },
    }));
  }, []);

  const newTrip = useCallback((overrides = {}) => {
    setTrip((prev) => {
      const base = emptyTrip();
      const merged = {
        ...base,
        ...overrides,
        expenses: migrateExpenses({ ...base.expenses, ...(overrides.expenses || {}) }),
      };
      const startDate = merged.startDate || base.startDate;
      const endDate =
        merged.endDate || addDays(startDate, Math.max(0, (merged.days?.length || 1) - 1));
      const count = Math.max(1, nightsBetween(startDate, endDate) + 1);
      const days =
        merged.days && merged.days.length === count
          ? merged.days
          : Array.from({ length: count }, (_, i) => merged.days?.[i] || { id: uid("day"), stops: [] });
      return { ...merged, startDate, endDate, days };
    });
  }, []);

  const resetTrip = useCallback(() => {
    removeStore("draft");
    removeStore("guestDraft");
    setTrip(emptyTrip());
  }, []);

  const loadSample = useCallback(() => setTrip(sampleTrip()), []);

  const budget = useMemo(() => {
    const nights = Math.max(0, nightsBetween(trip.startDate, trip.endDate || trip.startDate));
    return calculateBudget({
      ...trip.expenses,
      nights,
      travellers: trip.travellers,
      totalBudget: trip.budget,
      accommodationPerNight: trip.stay?.pricePerNight ?? trip.expenses.accommodationPerNight,
    });
  }, [trip]);

  const refreshSaved = useCallback(async () => {
    if (!user || !cloud) {
      const local = readStore("savedTrips", []);
      setLocalTrips(local);
      return local;
    }
    const list = await listTrips(user.id);
    setCloudTrips(list.map(toSavedRecord));
    setLastSyncedAt(new Date().toISOString());
    return list;
  }, [user, cloud]);

  const saveCurrentTrip = useCallback(async (overrides = {}) => {
    const tripToSave =
      overrides && typeof overrides === "object" ? { ...trip, ...overrides } : trip;
    const endDate = addDays(tripToSave.startDate, Math.max(0, tripToSave.days.length - 1));
    if (user && cloud) {
      let id = serverId;
      if (!id) {
        // The first explicit save of a guest draft becomes a new cloud trip.
        // sourceLocalId lets the import flow recognise and not duplicate it.
        const created = await createTripDoc(user.id, {
          ...tripToSave,
          sourceLocalId: tripToSave.id && tripToSave.id !== "draft" ? tripToSave.id : null,
        });
        id = created.id;
        setServerId(id);
      } else {
        await saveTripDoc(user.id, id, tripToSave, { replaceItineraryDocs: true });
      }
      lastItinerary.current = itinerarySignature(tripToSave);
      const updated = await loadTripDoc(user.id, id);
      setSyncState("saved");
      setLastSyncedAt(new Date().toISOString());
      await refreshSaved().catch(() => {});
      setTrip(fromServer(updated));
      return updated;
    }
    // A guest save keeps one stable record per itinerary, so pressing Save
    // twice updates the trip instead of creating duplicates.
    const id = tripToSave.id && tripToSave.id !== "draft" ? tripToSave.id : uid("trip");
    const record = {
      ...tripToSave,
      id,
      savedAt: new Date().toISOString(),
      endDate,
      total: budget.total,
      perPerson: Math.round(budget.perPerson),
    };
    setTrip(record);
    setLocalTrips((prev) => {
      const next = [record, ...prev.filter((item) => item.id !== id)];
      writeStore("savedTrips", next);
      return next;
    });
    return record;
  }, [trip, budget, user, cloud, serverId, refreshSaved]);

  const loadTrip = useCallback(
    async (saved) => {
      if (user && cloud) {
        const full = await loadTripDoc(user.id, saved.id);
        const next = fromServer(full);
        setTrip(next);
        setServerId(full.id);
        lastItinerary.current = itinerarySignature(next);
        return;
      }
      setTrip({
        ...emptyTrip(),
        ...saved,
        id: saved.id,
        expenses: migrateExpenses(saved.expenses),
        journal: Array.isArray(saved.journal) ? saved.journal : [],
      });
    },
    [user, cloud],
  );

  const deleteSavedTrip = useCallback(
    async (id) => {
      if (user && cloud) {
        await deleteTripDoc(user.id, id).catch(() => {});
        await refreshSaved().catch(() => {});
        if (id === serverId) {
          newTrip({ name: "My trip" });
          setServerId(null);
        }
        return;
      }
      setLocalTrips((prev) => {
        const next = prev.filter((item) => item.id !== id);
        writeStore("savedTrips", next);
        return next;
      });
    },
    [user, cloud, serverId, refreshSaved, newTrip],
  );

  /**
   * Copy selected device-only trips into the signed-in account.
   *
   * Nothing is deleted locally until the server list confirms every import, and
   * trips that already exist (same device record or same name + dates) are
   * skipped rather than duplicated. A failure leaves the local copy untouched
   * so the traveller can retry.
   */
  const importLocalTrips = useCallback(
    async (ids = []) => {
      if (!user || !cloud) throw new Error("Sign in to import trips to your account.");
      const wanted = new Set(ids);
      const records = localTrips.filter((item) => wanted.has(item.id));
      if (!records.length) return { imported: [], skipped: [], failed: [] };

      const cloudList = await listTrips(user.id);
      const existingLocal = new Set(
        cloudList.map((row) => row.sourceLocalId).filter(Boolean),
      );
      const existingKeys = new Set(cloudList.map(localTripKey));
      const imported = [];
      const skipped = [];
      const failed = [];

      for (const record of records) {
        const key = localTripKey(record);
        if (existingLocal.has(record.id) || existingKeys.has(key)) {
          skipped.push({ id: record.id, name: record.name, reason: "Already in your account." });
          continue;
        }
        try {
          const created = await createTripDoc(user.id, { ...record, sourceLocalId: record.id });
          // Verify the itinerary actually landed before touching local data.
          const full = await loadTripDoc(user.id, created.id);
          if (countStops(full) !== countStops(record)) {
            throw new Error("The imported itinerary did not match. Your local copy is untouched.");
          }
          imported.push({ id: record.id, cloudId: created.id, name: record.name });
          existingLocal.add(record.id);
          existingKeys.add(key);
        } catch (err) {
          failed.push({
            id: record.id,
            name: record.name,
            message: err.message || "Import failed. Your local copy is untouched.",
          });
        }
      }

      // Final verification from the server list, then remove only confirmed
      // copies. If verification itself fails, keep every local record.
      if (imported.length) {
        try {
          const after = await listTrips(user.id);
          const confirmed = new Set(after.map((row) => row.sourceLocalId).filter(Boolean));
          const safe = imported.filter((row) => confirmed.has(row.id));
          if (safe.length) {
            const safeIds = new Set(safe.map((row) => row.id));
            setLocalTrips((prev) => {
              const next = prev.filter((item) => !safeIds.has(item.id));
              writeStore("savedTrips", next);
              return next;
            });
          }
          setCloudTrips(after.map(toSavedRecord));
          setLastSyncedAt(new Date().toISOString());
          return {
            imported: safe,
            skipped,
            failed: [
              ...failed,
              ...imported
                .filter((row) => !confirmed.has(row.id))
                .map((row) => ({
                  ...row,
                  message: "Could not verify the import. Your local copy was kept.",
                })),
            ],
          };
        } catch {
          return {
            imported: [],
            skipped,
            failed: [
              ...failed,
              ...imported.map((row) => ({
                ...row,
                message: "Could not verify the import. Your local copy was kept.",
              })),
            ],
          };
        }
      }

      return { imported, skipped, failed };
    },
    [user, cloud, localTrips],
  );


  const stopCount = useMemo(
    () => trip.days.reduce((sum, day) => sum + dayPlanSummary(day).stops, 0),
    [trip.days],
  );

  const value = useMemo(
    () => ({
      trip,
      setTrip,
      setField,
      patch,
      addStop,
      removeStop,
      updateStop,
      moveStop,
      moveStopToDay,
      setDayBlocks,
      syncStopBlock,
      addBlock,
      updateBlock,
      removeBlock,
      duplicateBlock,
      moveBlock,
      moveBlockToDay,
      addDay,
      removeDay,
      setDateRange,
      setStay,
      setTransport,
      updateExpenses,
      setDocuments,
      setActualExpenses,
      setChecklist,
      addChecklistItem,
      toggleChecklistItem,
      removeChecklistItem,
      applyChecklistTemplate,
      setCover,
      addExpenseEntry,
      removeExpenseEntry,
      addJournalEntry,
      updateJournalEntry,
      removeJournalEntry,
      addPersonalEvent,
      removePersonalEvent,
      setShare,
      newTrip,
      resetTrip,
      loadSample,
      saveCurrentTrip,
      savedTrips,
      localTrips,
      cloudTrips,
      importLocalTrips,
      loadTrip,
      deleteSavedTrip,
      budget,
      stopCount,
      tripEnd: trip.endDate || addDays(trip.startDate, Math.max(0, trip.days.length - 1)),
      sync: {
        state: syncState,
        error: syncError,
        signedIn: Boolean(user),
        cloud,
        serverId,
        lastSyncedAt,
        guest: !user,
        localCount: localTrips.length,
        cloudCount: cloudTrips.length,
      },
    }),
    [
      trip,
      setTrip,
      setField,
      patch,
      addStop,
      removeStop,
      updateStop,
      moveStop,
      moveStopToDay,
      setDayBlocks,
      syncStopBlock,
      addBlock,
      updateBlock,
      removeBlock,
      duplicateBlock,
      moveBlock,
      moveBlockToDay,
      addDay,
      removeDay,
      setDateRange,
      setStay,
      setTransport,
      updateExpenses,
      setDocuments,
      setActualExpenses,
      setChecklist,
      addChecklistItem,
      toggleChecklistItem,
      removeChecklistItem,
      applyChecklistTemplate,
      setCover,
      addExpenseEntry,
      removeExpenseEntry,
      addJournalEntry,
      updateJournalEntry,
      removeJournalEntry,
      addPersonalEvent,
      removePersonalEvent,
      setShare,
      newTrip,
      resetTrip,
      loadSample,
      saveCurrentTrip,
      savedTrips,
      localTrips,
      cloudTrips,
      importLocalTrips,
      loadTrip,
      deleteSavedTrip,
      budget,
      stopCount,
      syncState,
      syncError,
      lastSyncedAt,
      user,
      serverId,
    ],
  );

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>;
}

export function useTrip() {
  const ctx = useContext(TripContext);
  if (!ctx) throw new Error("useTrip must be used inside TripProvider");
  return ctx;
}
