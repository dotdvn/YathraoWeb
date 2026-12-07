/**
 * Derived trip intelligence used by the command centre, calendar, playback and
 * variants. Everything here is computed from the traveller's own trip and the
 * curated records already in the app. No live price, rating or schedule is
 * invented: absent values stay absent.
 */
import { addDays, dateLabel, haversineKm, nightsBetween, parseISO, toISO } from "./format";

export const toMinutes = (time) => {
  if (typeof time === "number") return time;
  if (!time || !/^\d{1,2}:\d{2}/.test(String(time))) return null;
  const [h, m] = String(time).split(":").map(Number);
  if (Number.isNaN(h)) return null;
  return h * 60 + (m || 0);
};

export const toClock = (mins) => {
  const value = ((Math.round(mins) % 1440) + 1440) % 1440;
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
};

export const isScheduled = (stop) => !stop?.isRest;

/** Date for a day, falling back to the trip start date plus the day index. */
export const dayDate = (trip, day, index) =>
  day?.date || (trip?.startDate ? addDays(trip.startDate, index) : null);

export const dayIndexById = (trip, dayId) =>
  Math.max(0, (trip?.days || []).findIndex((day) => day.id === dayId));

/** A stop is "done" when explicitly visited. Time is only a fallback signal. */
export function stopState(stop, dateISO, nowMinutes = null) {
  if (stop?.visited) return "visited";
  if (stop?.skipped) return "skipped";
  if (nowMinutes == null || !dateISO) return "upcoming";
  const start = toMinutes(stop?.time);
  if (start == null) return "upcoming";
  return start <= nowMinutes ? "past" : "upcoming";
}

/**
 * Progress, current day and the next real stop. "Past by clock" is not the same
 * as visited, so the two are reported separately.
 */
export function tripProgress(trip, now = new Date()) {
  const today = toISO(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const days = trip?.days || [];
  const totalStops = days.reduce(
    (sum, day) => sum + (day.stops || []).filter(isScheduled).length,
    0,
  );
  const visited = days.reduce(
    (sum, day) => sum + (day.stops || []).filter((stop) => isScheduled(stop) && stop.visited).length,
    0,
  );
  const skipped = days.reduce(
    (sum, day) => sum + (day.stops || []).filter((stop) => isScheduled(stop) && stop.skipped).length,
    0,
  );

  const todayIndex = days.findIndex((day, index) => dayDate(trip, day, index) === today);
  const currentDayIndex = todayIndex >= 0 ? todayIndex : days.findIndex((day, index) => (dayDate(trip, day, index) || today) >= today);
  const activeIndex = currentDayIndex >= 0 ? currentDayIndex : Math.max(0, days.length - 1);
  const activeDay = days[activeIndex] || null;
  const activeDate = activeDay ? dayDate(trip, activeDay, activeIndex) : null;

  const allStops = days.flatMap((day, index) =>
    (day.stops || []).filter(isScheduled).map((stop) => ({ stop, day, index, date: dayDate(trip, day, index) })),
  );

  const next =
    allStops.find(
      ({ stop, date, index }) =>
        !stop.visited &&
        !stop.skipped &&
        (index > activeIndex || (date === activeDate && (toMinutes(stop.time) ?? 0) + (stop.duration || 45) >= nowMinutes)),
    ) ||
    allStops.find(({ stop }) => !stop.visited && !stop.skipped) ||
    null;

  return {
    totalStops,
    visited,
    skipped,
    remaining: Math.max(0, totalStops - visited - skipped),
    percent: totalStops ? Math.round((visited / totalStops) * 100) : 0,
    today,
    todayIndex: todayIndex >= 0 ? todayIndex : null,
    activeIndex,
    activeDay,
    activeDate,
    next,
  };
}

/** All required bookings and transport moments, sorted chronologically. */
export function upcomingBookings(trip) {
  const rows = [];
  for (const doc of trip?.documents || []) {
    if (!doc?.date) continue;
    rows.push({
      id: `doc-${doc.id}`,
      kind: "document",
      label: doc.title || doc.type || "Booking",
      type: doc.type || "Booking",
      date: doc.date,
      time: null,
      detail: doc.reference || "",
      reference: doc.reference || null,
    });
  }
  if (trip?.transport?.depart) {
    rows.push({
      id: "transport-departure",
      kind: "transport",
      label: `${trip.transport.operator || "Transport"} departure`,
      type: "Transport",
      date: trip.transport.depart,
      time: trip.transport.departTime || null,
      detail: trip.transport.service || "",
    });
  }
  const today = toISO(new Date());
  return rows
    .filter((row) => row.date >= today)
    .sort((a, b) => `${a.date}${a.time || ""}`.localeCompare(`${b.date}${b.time || ""}`));
}

/** Food places the traveller explicitly chose (not engine suggestions). */
export function selectedRestaurants(trip) {
  const rows = [];
  (trip?.days || []).forEach((day, index) => {
    for (const stop of day.stops || []) {
      const isFood = stop.isMeal || stop.placeType === "food" || stop.mealType;
      if (!isFood) continue;
      rows.push({
        id: stop.id,
        name: stop.name,
        meal: stop.mealType || (stop.isMeal ? "Meal" : "Food stop"),
        day: index + 1,
        date: dayDate(trip, day, index),
        time: stop.time || null,
        selectedByUser: Boolean(stop.selectedByUser),
        cuisine: stop.cuisine || [],
        address: stop.address || null,
        lat: stop.lat,
        lng: stop.lng,
      });
    }
  });
  return rows;
}

function stopCoords(stop) {
  if (stop?.lat == null || stop?.lng == null) return null;
  const lat = Number(stop.lat);
  const lng = Number(stop.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return { lat, lng };
}

/**
 * Route + time metrics for a set of days. Uses the engine's own travel values
 * when present; otherwise falls back to a clearly-labelled straight-line
 * estimate. Never claims to be a road route.
 */
export function summarizePlan(days = [], { travellers = 2, expenses = {}, dayStart = "09:00", dayEnd = "19:00" } = {}) {
  let distanceKm = 0;
  let travelMins = 0;
  let walkingKm = 0;
  let sightseeingMins = 0;
  let mealMins = 0;
  let breakMins = 0;
  let freeMins = 0;
  let majorCount = 0;
  let shortCount = 0;
  let entryFees = 0;
  let stopCount = 0;
  let estimatedLegs = 0;

  const startM = toMinutes(dayStart) ?? 540;
  const endM = toMinutes(dayEnd) ?? 1140;

  for (const day of days) {
    const stops = (day?.stops || []).filter(isScheduled);
    stopCount += stops.length;
    let previous = null;
    let lastDeparture = null;
    for (const stop of stops) {
      const coords = stopCoords(stop);
      const engineKm = Number(stop.travelKm);
      const engineMins = Number(stop.travelMins);
      if (Number.isFinite(engineKm) && engineKm > 0) {
        distanceKm += engineKm;
        if (stop.travelMode === "walk") walkingKm += engineKm;
      } else if (previous && coords) {
        const km = haversineKm(previous, coords);
        distanceKm += km;
        estimatedLegs += 1;
      }
      if (Number.isFinite(engineMins) && engineMins > 0) travelMins += engineMins;
      else if (previous && coords) {
        const km = haversineKm(previous, coords);
        if (km > 0) travelMins += Math.round((km / 24) * 60 + 6);
      }
      if (coords) previous = coords;

      if (stop.isMeal) mealMins += stop.duration || 0;
      else if (stop.isRest) breakMins += stop.duration || 0;
      else {
        sightseeingMins += stop.duration || 0;
        entryFees += Number(stop.fee) || 0;
        const tier = stop.tier || ((stop.duration || 0) >= 55 ? "major" : "short");
        if (tier === "major") majorCount += 1;
        else shortCount += 1;
      }
      const departure = toMinutes(stop.time) != null ? toMinutes(stop.time) + (stop.duration || 0) : null;
      if (departure != null) lastDeparture = Math.max(lastDeparture ?? 0, departure);
    }
    const usedEnd = lastDeparture ?? startM;
    freeMins += Math.max(0, endM - usedEnd);
  }

  const nights = Math.max(0, days.length - 1);
  const localAllowance =
    (Number(expenses.localPerDay) || 0) * Math.max(1, days.length) +
    (Number(expenses.foodPerPersonPerDay) || 0) * Math.max(1, travellers) * Math.max(1, days.length);
  const estimatedCost = Math.round(entryFees * Math.max(1, travellers) + localAllowance);

  return {
    days: days.length,
    nights,
    stopCount,
    majorCount,
    shortCount,
    distanceKm: Math.round(distanceKm * 10) / 10,
    travelMins: Math.round(travelMins),
    walkingKm: Math.round(walkingKm * 10) / 10,
    sightseeingMins: Math.round(sightseeingMins),
    mealMins,
    breakMins,
    freeMins: Math.round(freeMins),
    entryFees: Math.round(entryFees),
    estimatedCost,
    estimatedLegs,
  };
}

/** Resolve the saved cover, falling back to the destination photograph. */
export function resolveCover(trip, destination) {
  const cover = trip?.cover;
  if (cover?.image) {
    return {
      image: cover.image,
      title: cover.title || trip?.name || "My trip",
      subtitle: cover.subtitle || "",
      theme: cover.theme || "forest",
      custom: true,
    };
  }
  return {
    image: destination?.image || "/images/dest-kochi.jpg",
    title: trip?.name || destination?.name || "My trip",
    subtitle: destination?.state ? `${destination.state} · ${destination.season || ""}`.trim() : "",
    theme: cover?.theme || "forest",
    custom: Boolean(cover),
  };
}

export const tripDateRange = (trip) => {
  const start = trip?.startDate;
  const end = trip?.endDate || (start && trip?.days?.length ? addDays(start, trip.days.length - 1) : start);
  if (!start) return "Dates not set";
  return `${dateLabel(start)} – ${dateLabel(end)}`;
};

export const nightsFor = (trip) =>
  Math.max(0, nightsBetween(trip?.startDate, trip?.endDate || trip?.startDate));

export { parseISO };
