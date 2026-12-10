/**
 * Deterministic itinerary engine for Yathrao.
 *
 * Responsibilities are deliberately separated from any AI layer:
 *   preferences -> candidate pool -> zone plan -> ranked route -> capacity probe
 *   -> feasible schedule -> meals/rests -> nearby discovery -> validation.
 *
 * Policy:
 * - Never fabricate coordinates, fees, opening hours or availability.
 * - Opening hours are only enforced when a record is marked `verified`;
 *   unverified records produce a warning instead of a made-up constraint.
 * - Travel time follows the same convention as `legEstimate` everywhere else
 *   (straight-line km at 24 km/h + 6 min city buffer), and is labelled a
 *   planning estimate, not navigation.
 * - Pace ranges are soft preferences. A day is never padded to reach a target,
 *   and a fixed transport departure is never sacrificed to add a stop.
 * - The zone lock is absolute: discovery never imports another zone's places
 *   into a day silently.
 */

import { haversineKm, legEstimate, duration, inr, addDays, nightsBetween } from "./format.js";
import { attractions } from "../data/attractions.js";
import { stays } from "../data/stays.js";
import { destinations } from "../data/destinations.js";
import { zones, zoneById, zoneForPlace, destinationZoneOrder } from "../data/zones.js";
import { interestTags, openingHours, foodMeta } from "../data/placeInfo.js";
import { foodDetails, foodPreferenceMatch } from "../data/foodDetails.js";

const DEFAULT_DAY_START = "09:00";
const DEFAULT_DAY_END = "19:00";

/** Discovery radii in metres. These are search radii, not walkability promises. */
export const DISCOVERY_RADII = {
  walk: 500,
  extendedWalk: 1000,
  explore: 2000,
  longRange: 5000,
};

/**
 * Travel pace. `targetMin`/`targetMax` count MAJOR attractions only; short
 * photo stops, meals and rests never consume the major-attraction count.
 */
export const PACE_PROFILES = {
  relaxed: {
    key: "relaxed",
    label: "Relaxed",
    targetMin: 2,
    targetMax: 4,
    bufferMins: 12,
    visitScale: 1.15,
    snack: false,
    restEvery: 2,
    restMins: 30,
    maxStops: 7,
    description: "2–4 major attractions, longer visits, more breaks, shorter walks.",
  },
  balanced: {
    key: "balanced",
    label: "Balanced",
    targetMin: 4,
    targetMax: 6,
    bufferMins: 8,
    visitScale: 1.0,
    snack: true,
    restEvery: 3,
    restMins: 20,
    maxStops: 10,
    description: "4–6 major attractions with efficient routes and proper rests.",
  },
  packed: {
    key: "packed",
    label: "Packed",
    targetMin: 6,
    targetMax: 8,
    bufferMins: 4,
    visitScale: 0.85,
    snack: true,
    restEvery: 4,
    restMins: 12,
    maxStops: 14,
    description: "6–8 major attractions, shorter visits, fewer extended breaks.",
  },
};

/** Visit durations (minutes) by category, used when a record has no duration. */
const VISIT_DEFAULTS = {
  Museum: 75,
  Heritage: 35,
  Landmark: 30,
  Neighbourhood: 45,
  Outdoors: 45,
  Beach: 45,
  Temple: 25,
  Culture: 90,
  Viewpoint: 25,
  Market: 45,
  Food: 45,
  Cafe: 35,
};

const INTEREST_SYNONYMS = {
  architecture: ["architecture", "church", "palace", "synagogue", "heritage", "neighbourhood"],
  photography: ["photography", "landmark", "beach", "outdoors", "neighbourhood"],
  museums: ["museum", "museums"],
  heritage: ["heritage", "landmark", "architecture", "culture"],
  historical: ["heritage", "history", "landmark", "palace", "church", "synagogue"],
  balanced: [],
  cafes: ["cafe", "cafes", "food", "bakery"],
  "local-culture": ["local", "culture", "neighbourhood", "market", "food"],
  religious: ["temple", "church", "synagogue", "religious"],
  shopping: ["shopping", "market", "neighbourhood"],
  nature: ["nature", "outdoors", "beach", "viewpoint"],
  beaches: ["beach"],
  "family-activities": ["outdoors", "beach", "landmark"],
};

/** Meal windows (minutes from midnight). A meal is only considered after its start. */
const MEAL_WINDOWS = {
  breakfast: 8 * 60,
  lunch: 12 * 60 + 30,
  snack: 16 * 60,
  dinner: 18 * 60,
};

const MEAL_MINUTES = { breakfast: 30, lunch: 45, snack: 20, dinner: 45 };

/* -------------------------------------------------------------------------
 * Small helpers
 * ---------------------------------------------------------------------- */

function toMins(value) {
  if (typeof value === "number") return value;
  if (!value) return null;
  const [h, m] = String(value).split(":").map(Number);
  if (Number.isNaN(h)) return null;
  return h * 60 + (Number.isNaN(m) ? 0 : m);
}

function hhmm(mins) {
  const m = Math.max(0, Math.round(mins));
  const h = Math.floor(m / 60) % 24;
  const mm = m % 60;
  return `${String(h).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
}

function cap(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export function paceProfile(pace) {
  return PACE_PROFILES[pace] || PACE_PROFILES.balanced;
}

export function estimateVisitDuration(place) {
  const base = place?.duration ?? VISIT_DEFAULTS[place?.category] ?? 45;
  return Math.max(10, Math.min(240, Math.round(base)));
}

/** Pace-scaled visit duration. Relaxed lingers, packed moves faster. */
export function visitDurationFor(place, pace = "balanced") {
  const profile = paceProfile(pace);
  const scaled = Math.round(estimateVisitDuration(place) * profile.visitScale);
  return Math.max(10, Math.min(240, scaled));
}

/**
 * Classify a stop. Only `major` consumes the pace target. A ten-minute photo
 * stop is not the same unit of effort as a ninety-minute museum.
 */
export function classifyStop(place) {
  const category = String(place?.category || "").toLowerCase();
  if (category === "food" || category === "cafe") return "food";
  if (place?.isRest) return "rest";
  if (category === "meal") return "meal";
  if (place?.isMeal) return "meal";
  const mins = estimateVisitDuration(place);
  return mins >= 55 ? "major" : "short";
}

/** Opening-hours status for a place on a date. Never invents hours. */
export function openStatusFor(place, dateISO) {
  const record = place?.hours || openingHours[place?.id];
  if (!record || record.status !== "verified" || !record.open || !record.close) {
    return { status: "unverified", feasible: true, note: record?.note || null };
  }
  const dow = new Date(`${dateISO || "2000-01-01"}T12:00:00`).getDay();
  if (record.closedOn?.includes(dow)) {
    return { status: "closed", feasible: false, note: record.note || null };
  }
  return {
    status: "verified",
    feasible: true,
    open: record.open,
    close: record.close,
    note: record.note || null,
  };
}

function interestScore(place, interests) {
  if (!interests || interests.length === 0) return 0.5;
  const tokens = new Set();
  for (const kw of interests) {
    const key = String(kw).toLowerCase();
    tokens.add(key);
    for (const syn of INTEREST_SYNONYMS[key] || []) tokens.add(syn);
  }
  const hay = [place.name, place.category, place.summary, ...(interestTags[place.id] || [])]
    .join(" ")
    .toLowerCase();
  let hits = 0;
  for (const token of tokens) {
    if (hay.includes(token)) hits += 1;
  }
  return Math.min(1, hits / Math.max(1, tokens.size));
}

function travelModeFor(leg) {
  if (!leg) return "walk";
  if (leg.km <= 0.8) return "walk";
  if (leg.km <= 4) return "auto";
  return "road";
}

/** Pedestrian estimate: 5 km/h plus a crossing buffer. Planning aid only. */
function walkMinutesFor(km) {
  return Math.max(2, Math.round(km * 12 + 2));
}

/* -------------------------------------------------------------------------
 * Candidate pools, zones and food
 * ---------------------------------------------------------------------- */

function resolveDestination(value) {
  const fallback = destinations.find((d) => d.slug === "fort-kochi") || destinations[0];
  if (!value) return fallback;
  const v = String(value).toLowerCase().trim();
  if (!v) return fallback;
  return (
    destinations.find(
      (d) =>
        d.name.toLowerCase() === v ||
        d.slug === v ||
        d.name.toLowerCase().includes(v) ||
        v.includes(d.name.toLowerCase()),
    ) || fallback
  );
}

function syntheticZoneFor(destination) {
  return {
    id: `zone-${destination.slug}`,
    name: destination.name,
    destination: destination.name,
    lat: destination.lat,
    lng: destination.lng,
    blurb: "",
    verification: "unverified",
  };
}

function zonesForDestination(destination) {
  const order = destinationZoneOrder[destination.name];
  if (order && order.length) return order.map((id) => zoneById(id)).filter(Boolean);
  const scoped = zones.filter((z) => z.destination === destination.name);
  return scoped.length ? scoped : [syntheticZoneFor(destination)];
}

function foodPool() {
  return attractions
    .filter((a) => String(a.category || "").toLowerCase() === "food")
    .map((a) => ({
      ...a,
      zoneId: zoneForPlace(a)?.id || null,
      meta: foodMeta[a.id] || {
        dietary: [],
        mealTypes: ["lunch", "dinner"],
        dietaryStatus: "unverified",
      },
    }));
}

function nearestFood(zoneId, mealType, dietary, from, used) {
  const pool = foodPool().filter((f) => f.zoneId === zoneId && !used.has(f.id));
  const suitable = pool.filter((f) => {
    const types = f.meta.mealTypes || [];
    if (types.length && !types.includes(mealType)) return false;
    if (!dietary || dietary === "any") return true;
    return (f.meta.dietary || []).includes(dietary);
  });
  if (!suitable.length) return null;
  let best = null;
  let bestKm = Infinity;
  for (const f of suitable) {
    const km = from ? haversineKm(from, f) : 0;
    if (km < bestKm) {
      bestKm = km;
      best = f;
    }
  }
  return best;
}

/* -------------------------------------------------------------------------
 * Route ordering
 * ---------------------------------------------------------------------- */

function nearestOrder(start, places) {
  const remaining = [...places];
  const ordered = [];
  let current = start;
  while (remaining.length) {
    let bestIdx = 0;
    let bestKm = Infinity;
    remaining.forEach((p, i) => {
      const km = haversineKm(current, p);
      if (km < bestKm) {
        bestKm = km;
        bestIdx = i;
      }
    });
    const [chosen] = remaining.splice(bestIdx, 1);
    ordered.push(chosen);
    current = chosen;
  }
  return ordered;
}

/** 2-opt local improvement on the visiting order (distance only). */
function twoOptImprove(start, order, rounds = 12) {
  if (order.length < 4) return [...order];
  const total = (seq) => {
    let km = 0;
    let prev = start;
    for (const p of seq) {
      km += haversineKm(prev, p);
      prev = p;
    }
    return km;
  };
  let best = [...order];
  let bestKm = total(best);
  let improved = true;
  let guard = 0;
  while (improved && guard < rounds) {
    improved = false;
    guard += 1;
    for (let i = 0; i < best.length - 1; i += 1) {
      for (let j = i + 1; j < best.length; j += 1) {
        const candidate = [...best.slice(0, i), ...best.slice(i, j + 1).reverse(), ...best.slice(j + 1)];
        const km = total(candidate);
        if (km < bestKm - 0.05) {
          best = candidate;
          bestKm = km;
          improved = true;
        }
      }
    }
  }
  return best;
}

function priorityOrder(pool, { startPoint, interests }) {
  const rank = (place) =>
    (place.__pinned ? 100 : 0) +
    interestScore(place, interests) * 30 +
    (classifyStop(place) === "major" ? 15 : 5) -
    haversineKm(startPoint, place) * 2;
  return [...pool].sort((a, b) => rank(b) - rank(a));
}

/* -------------------------------------------------------------------------
 * One-day scheduling
 * ---------------------------------------------------------------------- */

function mealStop({ target, zone, type, from, dietary }) {
  const leg = target ? legEstimate(from, target) : null;
  const meta = target ? target.meta : null;
  return {
    id: target?.id || `meal-${zone.id}-${type}`,
    name: target?.name || `${cap(type)} break — ${zone.name}`,
    category: target ? "Food" : "Meal",
    destination: zone.destination,
    lat: target?.lat ?? null,
    lng: target?.lng ?? null,
    isMeal: true,
    mealType: type,
    fee: target?.fee ?? 0,
    zoneId: zone.id,
    zoneName: zone.name,
    dietaryStatus: meta?.dietaryStatus || "unverified",
    dataStatus: target ? "curated" : "unverified",
    reason: target
      ? `Nearest ${type} spot in ${zone.name} matching your dietary preference.`
      : `A ${type} break in ${zone.name}. No restaurant is chosen for you.`,
    notes: target
      ? `Dietary suitability is ${meta?.dietaryStatus || "unverified"} — confirm with the restaurant.`
      : "Pick a place you like from the Food & Cafés Nearby suggestions, or keep this as a plain break.",
    travelFrom: from || null,
    travelKm: leg?.km ?? 0,
    travelMins: leg?.mins ?? 0,
    travelMode: travelModeFor(leg),
    dietary,
  };
}

/**
 * Forward scheduler with a hard time budget. It interleaves meals and rests,
 * enforces verified closing times, stops adding major attractions at the pace
 * target and records an explainable reason for every place it leaves out.
 */
function runSchedule({
  sequence,
  startPoint,
  hotelPoint,
  zone,
  opts,
  targetMajor,
  maxStops,
  probe = false,
}) {
  const profile = paceProfile(opts.pace);
  const dayStart = opts.dayStart;
  const endLimit = opts.endLimit;
  const dietary = opts.dietary;
  const interests = opts.interests;
  const date = opts.date;
  const walkingToleranceKm = opts.walkingToleranceKm ?? 6;
  const restEnabled = probe ? false : profile.restEvery > 0;

  let clock = dayStart;
  let current = startPoint;
  const stops = [];
  const excluded = [];
  const mealsDone = new Set();
  const usedFood = new Set();
  let majorCount = 0;
  let shortCount = 0;
  let walkingKm = 0;

  const backToHotel = (point) => (hotelPoint && point ? legEstimate(point, hotelPoint)?.mins ?? 0 : 0);

  const addMeal = (type) => {
    if (mealsDone.has(type)) return;
    if (clock < MEAL_WINDOWS[type]) return;
    if (clock > MEAL_WINDOWS[type] + 240) return;
    if (type === "snack" && !profile.snack) return;
    // Never force a specific business into the plan: auto-plan reserves the
    // break, the traveller chooses the restaurant from nearby suggestions.
    const target = null;
    const durationMins = MEAL_MINUTES[type] || 45;
    const leg = target ? legEstimate(current, target) : null;
    const arrival = clock + (leg?.mins ?? 0);
    const departure = arrival + durationMins;
    if (departure > endLimit) return;
    const stop = {
      ...mealStop({ target, zone, type, from: current, dietary }),
      duration: durationMins,
      arrivalMins: arrival,
      departureMins: departure,
      time: hhmm(arrival),
    };
    stops.push(stop);
    mealsDone.add(type);
    if (target) {
      usedFood.add(target.id);
      current = target;
    }
    clock = departure;
  };

  const addRest = () => {
    if (!restEnabled) return;
    if (majorCount === 0 || majorCount % profile.restEvery !== 0) return;
    if (stops.some((s) => s.isRest && s.afterMajor === majorCount)) return;
    const restDeparture = clock + profile.restMins;
    if (restDeparture + backToHotel(current) > endLimit + 5) return;
    stops.push({
      id: `rest-${zone.id}-${stops.length}`,
      name: `Rest break — ${zone.name}`,
      category: "Rest",
      destination: zone.destination,
      lat: current?.lat ?? null,
      lng: current?.lng ?? null,
      isRest: true,
      isMeal: false,
      duration: profile.restMins,
      fee: 0,
      zoneId: zone.id,
      zoneName: zone.name,
      afterMajor: majorCount,
      reason: `${profile.label} pace schedules a ${profile.restMins}-minute pause after ${majorCount} major attractions.`,
      notes: "Chai, shade or a slow sit-down — this break is part of the plan, not dead time.",
      travelKm: 0,
      travelMins: 0,
      travelMode: "walk",
      arrivalMins: clock,
      departureMins: restDeparture,
      time: hhmm(clock),
    });
    clock = restDeparture;
  };

  if (clock <= 9 * 60 + 45) addMeal("breakfast");

  for (const place of sequence) {
    const tier = classifyStop(place);
    const visitCount = stops.filter((s) => !s.isMeal && !s.isRest).length;

    if (tier === "food") {
      excluded.push({
        id: place.id,
        name: place.name,
        tier,
        code: "food",
        reason: "Food spots are scheduled as meals, not counted as attractions.",
      });
      continue;
    }
    if (visitCount >= maxStops) {
      excluded.push({
        id: place.id,
        name: place.name,
        tier,
        code: "stop-limit",
        reason: `the day already has ${visitCount} stops, its comfortable limit for ${profile.label.toLowerCase()} pace`,
      });
      continue;
    }
    if (tier === "major" && majorCount >= targetMajor && !place.__pinned) {
      excluded.push({
        id: place.id,
        name: place.name,
        tier,
        code: "pace",
        reason: `your ${profile.label.toLowerCase()} pace target of ${targetMajor} major attractions is already met`,
      });
      continue;
    }

    addMeal("lunch");
    addMeal("snack");

    const visitMins = visitDurationFor(place, profile.key);
    const leg = legEstimate(current, place);
    const travelMins = leg?.mins ?? 6;
    const arrival = clock + travelMins;
    const departure = arrival + visitMins;
    const homeMins = backToHotel(place);

    if (departure + homeMins > endLimit + 5) {
      excluded.push({
        id: place.id,
        name: place.name,
        tier,
        code: "time",
        reason: `a ${duration(visitMins)} visit would run past your ${hhmm(endLimit)} cutoff`,
      });
      continue;
    }

    const hours = openStatusFor(place, date);
    if (hours.status === "closed") {
      excluded.push({
        id: place.id,
        name: place.name,
        tier,
        code: "hours",
        reason: `closed on this date${hours.note ? ` — ${hours.note}` : ""}`,
      });
      continue;
    }
    if (hours.status === "verified" && hours.close) {
      const closeMins = toMins(hours.close);
      if (closeMins != null && arrival >= closeMins) {
        excluded.push({
          id: place.id,
          name: place.name,
          tier,
          code: "hours",
          reason: `closes at ${hours.close}, before you would arrive`,
        });
        continue;
      }
      if (closeMins != null && departure > closeMins) {
        excluded.push({
          id: place.id,
          name: place.name,
          tier,
          code: "hours",
          reason: `closes at ${hours.close}; a ${duration(visitMins)} visit would overrun it`,
        });
        continue;
      }
    }

    const walks = leg && leg.km <= 0.8;
    if (walks && walkingKm + leg.km > walkingToleranceKm) {
      excluded.push({
        id: place.id,
        name: place.name,
        tier,
        code: "walking",
        reason: `it would push the day past your ${walkingToleranceKm} km walking tolerance`,
      });
      continue;
    }

    stops.push({
      id: place.id,
      name: place.name,
      category: place.category,
      destination: place.destination,
      lat: place.lat,
      lng: place.lng,
      duration: visitMins,
      fee: place.fee ?? 0,
      zoneId: zone.id,
      zoneName: zone.name,
      isMeal: false,
      isRest: false,
      tier,
      hoursStatus: hours.status,
      hoursNote: hours.note,
      openStatus: hours.status,
      interests: interestTags[place.id] || [],
      travelFrom: current,
      travelKm: leg?.km ?? 0,
      travelMins,
      travelMode: travelModeFor(leg),
      arrivalMins: arrival,
      departureMins: departure,
      time: hhmm(arrival),
      pinned: Boolean(place.__pinned),
      reason: buildReason(place, travelMins, interests, tier, place.__pinned),
      notes: `Planned arrival ${hhmm(arrival)} · ${duration(visitMins)} visit · ${
        leg?.km ? `${leg.km} km` : "on foot"
      }`,
    });

    if (tier === "major") majorCount += 1;
    else shortCount += 1;
    if (walks) walkingKm += leg.km;
    current = place;
    clock = departure + profile.bufferMins;
    addRest();
  }

  addMeal("lunch");
  addMeal("snack");
  if (!mealsDone.has("dinner")) {
    const dinnerStart = Math.max(clock, MEAL_WINDOWS.dinner);
    if (dinnerStart + MEAL_MINUTES.dinner <= endLimit) {
      clock = dinnerStart;
      addMeal("dinner");
    }
  }

  return { stops, excluded, majorCount, shortCount, walkingKm };
}

function buildReason(place, travelMins, interests, tier, pinned) {
  const match = interestScore(place, interests);
  const fit =
    match >= 0.6
      ? "matches your interests"
      : match >= 0.3
        ? "partly matches your interests"
        : "fills a gap in the zone";
  const weight = tier === "major" ? "a major attraction" : "a short stop";
  const lead = pinned ? "pinned by you" : fit;
  return `${lead} · ${travelMins} min travel from the previous stop · ${weight}`;
}

function totalsFor(stops) {
  const visits = stops.filter((s) => !s.isMeal && !s.isRest);
  return {
    stops: visits.length,
    meals: stops.filter((s) => s.isMeal).length,
    rests: stops.filter((s) => s.isRest).length,
    majors: visits.filter((s) => s.tier === "major").length,
    shorts: visits.filter((s) => s.tier === "short").length,
    visitMins: visits.reduce((sum, s) => sum + (s.duration || 0), 0),
    travelMins: stops.reduce((sum, s) => sum + (s.travelMins || 0), 0),
    travelKm: stops.reduce((sum, s) => sum + (s.travelKm || 0), 0),
    entryFees: visits.reduce((sum, s) => sum + (s.fee || 0), 0),
    mealCost: stops.filter((s) => s.isMeal).reduce((sum, s) => sum + (s.fee || 0), 0),
  };
}

/* -------------------------------------------------------------------------
 * Dynamic capacity
 * ---------------------------------------------------------------------- */

/**
 * Capacity summary for a set of stops. `maxFeasibleMajor` is filled by the
 * capacity probe; when recomputing from saved stops it is `null`.
 */
export function summarizeDayCapacity(stops, { pace = "balanced", dayStart = DEFAULT_DAY_START, endLimit = DEFAULT_DAY_END } = {}) {
  const profile = paceProfile(pace);
  const startM = toMins(dayStart) ?? 540;
  const endM = toMins(endLimit) ?? 1140;
  const visits = (stops || []).filter((s) => !s.isMeal && !s.isRest);
  const majors = visits.filter((s) => (s.tier || classifyStop(s)) === "major").length;
  const shorts = visits.filter((s) => (s.tier || classifyStop(s)) === "short").length;
  const sightseeingMins = visits.reduce((sum, s) => sum + (s.duration || 0), 0);
  const mealMins = (stops || []).filter((s) => s.isMeal).reduce((sum, s) => sum + (s.duration || 0), 0);
  const breakMins = (stops || []).filter((s) => s.isRest).reduce((sum, s) => sum + (s.duration || 0), 0);
  const travelMins = (stops || []).reduce((sum, s) => sum + (s.travelMins || 0), 0);
  const walkingKm = (stops || [])
    .filter((s) => s.travelMode === "walk")
    .reduce((sum, s) => sum + (s.travelKm || 0), 0);
  const availableMins = Math.max(0, endM - startM);
  const last = stops?.length ? stops[stops.length - 1].departureMins ?? startM : startM;
  const usedMins = Math.max(0, last - startM);
  const freeMins = Math.max(0, endM - last);
  const utilization = availableMins ? Math.min(1.4, usedMins / availableMins) : 0;
  let status = "open";
  if (usedMins > availableMins) status = "overloaded";
  else if (majors >= profile.targetMax || freeMins < 30) status = "full";
  else if (majors >= profile.targetMin) status = "comfortable";
  return {
    pace: profile.key,
    paceLabel: profile.label,
    targetMin: profile.targetMin,
    targetMax: profile.targetMax,
    maxFeasibleMajor: null,
    majorCount: majors,
    shortCount: shorts,
    sightseeingMins,
    mealMins,
    breakMins,
    travelMins,
    walkingKm: Math.round(walkingKm * 10) / 10,
    availableMins,
    usedMins,
    freeMins,
    utilization,
    status,
  };
}

/**
 * Plan a single day inside a zone. This is the real capacity estimator: it
 * simulates the schedule twice (efficient route and priority route), then
 * probes how many major attractions fit with no pace cap at all.
 */
export function planDay({ zone, pool, startPoint, hotelPoint, opts = {} }) {
  const profile = paceProfile(opts.pace);
  const dayStart = opts.dayStart ?? toMins(DEFAULT_DAY_START);
  const endLimit = opts.endLimit ?? toMins(DEFAULT_DAY_END);
  const interests = opts.interests || [];
  const base = {
    ...opts,
    dayStart,
    endLimit,
    interests,
    walkingToleranceKm: opts.walkingToleranceKm ?? 6,
    date: opts.date,
  };

  const plannable = (pool || []).filter(
    (p) => p.lat != null && p.lng != null && classifyStop(p) !== "food",
  );
  if (!plannable.length) {
    return {
      stops: [],
      excluded: [],
      nearby: [],
      capacity: summarizeDayCapacity([], { ...base }),
    };
  }

  const nearest = nearestOrder(startPoint || plannable[0], plannable);
  const sequences = [nearest, twoOptImprove(startPoint || plannable[0], nearest), priorityOrder(plannable, { startPoint: startPoint || plannable[0], interests })];
  const ceiling = opts.maxPlaces && opts.maxPlaces > 0 ? opts.maxPlaces : 99;
  const targetMajor = Math.max(1, Math.min(profile.targetMax, ceiling));
  const hardStops = Math.max(1, Math.min(profile.maxStops, ceiling + 4));

  const score = (stops) => {
    const visits = stops.filter((s) => !s.isMeal && !s.isRest);
    const majors = visits.filter((s) => s.tier === "major").length;
    const km = visits.reduce((sum, s) => sum + (s.travelKm || 0), 0);
    const interest = visits.reduce((sum, s) => sum + interestScore(s, interests), 0);
    return majors * 100 + visits.length * 12 + interest * 20 - km * 2;
  };

  let best = null;
  for (const sequence of sequences) {
    const result = runSchedule({
      sequence,
      startPoint: startPoint || sequence[0],
      hotelPoint,
      zone,
      opts: base,
      targetMajor,
      maxStops: hardStops,
    });
    if (!best || score(result.stops) > score(best.stops)) best = result;
  }

  // Capacity probe: how many major attractions fit at all, ignoring the soft
  // pace target but still respecting time, hours and walking tolerance.
  const probeSequence = priorityOrder(plannable, { startPoint: startPoint || plannable[0], interests });
  const probe = runSchedule({
    sequence: probeSequence,
    startPoint: startPoint || plannable[0],
    hotelPoint,
    zone,
    opts: base,
    targetMajor: Infinity,
    maxStops: 40,
    probe: true,
  });

  const capacity = summarizeDayCapacity(best.stops, { pace: profile.key, dayStart, endLimit });
  capacity.maxFeasibleMajor = probe.majorCount;
  capacity.excludedCount = best.excluded.length;
  capacity.status =
    capacity.usedMins > capacity.availableMins
      ? "overloaded"
      : capacity.majorCount >= Math.min(profile.targetMax, capacity.maxFeasibleMajor || profile.targetMax) ||
          capacity.freeMins < 30
        ? "full"
        : capacity.majorCount >= profile.targetMin
          ? "comfortable"
          : "open";
  capacity.walkingKm = Math.round(best.walkingKm * 10) / 10;

  return { ...best, capacity };
}

/* -------------------------------------------------------------------------
 * Nearby discovery
 * ---------------------------------------------------------------------- */

function zoneMatchFor(place, zone) {
  if (!zone) return true;
  if (String(zone.id || "").startsWith("zone-")) {
    return place.destination === zone.destination;
  }
  const assigned = zoneForPlace(place);
  return assigned?.id === zone.id;
}

/** Nearby candidates around a seed, scored and explained. Curated + live data. */
export function discoverNearby(
  seed,
  {
    interests = [],
    excludeIds = [],
    zone = null,
    zoneId = null,
    destination = null,
    maxRadiusM = DISCOVERY_RADII.explore,
    limit = 6,
    includeFood = true,
    onlyFood = false,
    dietary = "any",
    preferences = null,
    date = null,
  } = {},
) {
  if (!seed || seed.lat == null || seed.lng == null) return [];
  const dest = destination || seed.destination || null;
  const excluded = new Set([seed.id, ...(excludeIds || [])]);
  const zoneRef = zone || (zoneId ? zones.find((z) => z.id === zoneId) || null : null);

  const rows = [];
  const consider = (place, kind) => {
    if (!place || excluded.has(place.id)) return;
    if (place.lat == null || place.lng == null) return;
    if (dest && place.destination && place.destination !== dest) return;
    const km = haversineKm(seed, place);
    const distanceM = Math.round(km * 1000);
    if (distanceM > maxRadiusM) return;
    const pZone = zoneForPlace(place);
    const zoneMatch = zoneMatchFor(place, zoneRef);
    const tier = kind === "food" ? "food" : classifyStop(place);
    const interest = interestScore(place, interests);
    const sameCategory = seed.category && place.category === seed.category;
    const walkMins = walkMinutesFor(km);

    let score = Math.max(0, 1 - distanceM / maxRadiusM) * 45;
    score += interest * 25;
    score += kind === "food" ? 8 : tier === "major" ? 10 : 5;
    score += sameCategory ? -6 : 8;
    score += zoneMatch ? 12 : -30;
    if ((place.fee ?? 0) === 0) score += 3;
    if (kind === "food" && dietary && dietary !== "any") {
      const ok = (place.meta?.dietary || []).includes(dietary);
      score += ok ? 8 : -20;
    }
    let details = null;
    let preference = { ratio: 0, matches: [] };
    if (kind === "food") {
      details = foodDetails[place.id] || null;
      preference = foodPreferenceMatch(
        {
          cuisine: details?.cuisine || [],
          diet: details?.diet || [],
          priceRange: details?.priceRange || null,
          atmosphere: details?.atmosphere || [],
          foodTypes: details?.foodTypes || [],
        },
        preferences,
      );
      // Preferences influence ranking; they never remove other options.
      score += preference.ratio * 22;
    }
    const visitMins = estimateVisitDuration(place);

    const why = [];
    why.push(`${duration(walkMins)} walk (${distanceM} m) from ${seed.name || "this stop"}`);
    if (interest >= 0.5) why.push("matches your interests");
    else if (!sameCategory) why.push(`adds a ${String(place.category || "place").toLowerCase()} you don't have yet`);
    if (tier === "short") why.push("a quick stop");
    if (tier === "major") why.push("worth a fuller visit");
    if (kind === "food") why.push("a food stop, not counted as an attraction");
    if (zoneMatch) why.push(`inside the ${zoneRef?.name || "day"} zone`);
    else why.push(`outside the ${zoneRef?.name || "day"} zone — plan a transfer, it is not added automatically`);

    rows.push({
      ...place,
      kind,
      tier,
      distanceM,
      walkKm: Math.round(km * 100) / 100,
      walkMins,
      distanceMins: walkMins,
      visitMins,
      zoneId: pZone?.id || null,
      zoneName: pZone?.name || zoneRef?.name || null,
      zoneMatch,
      interestScore: interest,
      score: Math.round(score * 10) / 10,
      why: why.join(" · "),
      source: place.source || "curated",
      openStatus: openStatusFor(place, date).status,
      photos: place.photos || (place.image ? [place.image] : []),
      rating: place.rating ?? null,
      reviewCount: place.ratingCount ?? place.reviews ?? null,
      cuisine: details?.cuisine || [],
      diet: details?.diet || [],
      priceRange: details?.priceRange || null,
      foodTypes: details?.foodTypes || [],
      atmosphere: details?.atmosphere || [],
      detailsStatus: details?.status || null,
      detailsNote: details?.note || null,
      preferenceMatches: preference.matches,
      mealSlots: place.meta?.mealTypes || [],
    });
  };

  if (!onlyFood) {
    attractions
      .filter((a) => String(a.category || "").toLowerCase() !== "food")
      .forEach((place) => consider(place, "attraction"));
  }
  if (includeFood) foodPool().forEach((place) => consider(place, "food"));

  rows.sort((a, b) => b.score - a.score);

  // Avoid several nearly identical stops: at most two per category.
  const perCategory = new Map();
  const picked = [];
  for (const row of rows) {
    const key =
      row.kind === "food"
        ? `food:${row.foodTypes?.[0] || row.cuisine?.[0] || "meal"}`.toLowerCase()
        : String(row.category || "place").toLowerCase();
    const seen = perCategory.get(key) || 0;
    if (seen >= 2) continue;
    perCategory.set(key, seen + 1);
    picked.push(row);
    if (picked.length >= limit) break;
  }
  return picked;
}

/** Food-only discovery around a seed. */
export function discoverNearbyFood(
  seed,
  {
    dietary = "any",
    zone = null,
    zoneId = null,
    destination = null,
    maxRadiusM = DISCOVERY_RADII.extendedWalk,
    limit = 4,
    excludeIds = [],
    preferences = null,
    date = null,
  } = {},
) {
  return discoverNearby(seed, {
    dietary,
    zone,
    zoneId,
    destination,
    maxRadiusM,
    limit,
    excludeIds,
    includeFood: true,
    onlyFood: true,
    preferences,
    date,
  }).filter((row) => row.kind === "food");
}

/* -------------------------------------------------------------------------
 * Nearby stays and user food selections
 * ---------------------------------------------------------------------- */

function slug(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/**
 * Stays around an attraction. Curated sample stays are always labelled as
 * estimates; live provider rows only claim a price when the provider supplied
 * one. Availability is never inferred.
 */
export function staysNearby(
  seed,
  { destination = null, maxRadiusM = 3000, limit = 6, liveStays = [], excludeIds = [] } = {},
) {
  if (!seed || seed.lat == null || seed.lng == null) return [];
  const destSlug = destination ? slug(destination) : null;
  const excluded = new Set(excludeIds || []);
  const rows = [];

  const consider = (stay, kind) => {
    if (!stay || excluded.has(stay.id) || stay.lat == null || stay.lng == null) return;
    if (destSlug && stay.destinationSlug && stay.destinationSlug !== destSlug) return;
    const km = haversineKm(seed, stay);
    const distanceM = Math.round(km * 1000);
    if (distanceM > maxRadiusM) return;
    const amenities = Array.isArray(stay.amenities) ? stay.amenities : [];
    const priceStatus = stay.priceStatus || (kind === "curated" ? "estimated" : null);
    const photos = stay.photos || (stay.image ? [stay.image] : []);
    rows.push({
      ...stay,
      kind: "stay",
      source: stay.source || kind,
      distanceM,
      walkKm: Math.round(km * 100) / 100,
      walkMins: walkMinutesFor(km),
      driveMins: legEstimate(seed, stay)?.mins ?? null,
      priceStatus,
      amenities,
      ac: amenities.some((a) => /^air conditioning|^ac$/i.test(String(a))),
      attachedBathroom: amenities.some((a) => /attached bathroom/i.test(String(a))),
      rating: stay.rating ?? null,
      reviews: stay.reviews ?? stay.ratingCount ?? null,
      bookingUrl: stay.bookingUrl || stay.website || null,
      photos,
      why: `${walkMinutesFor(km)} min walk from ${seed.name || "this stop"} · ${
        kind === "curated" ? "curated planning stay" : "live OpenStreetMap listing"
      }${priceStatus === "estimated" ? " · price is an estimate, not a live rate" : ""}`,
    });
  };

  stays.forEach((stay) => consider(stay, "curated"));
  (liveStays || []).forEach((stay) => consider(stay, "osm"));
  rows.sort((a, b) => a.distanceM - b.distanceM || (b.rating || 0) - (a.rating || 0));
  return rows.slice(0, limit);
}

const MEAL_SLOT_LABELS = {
  breakfast: "breakfast",
  lunch: "lunch",
  snack: "evening snacks",
  dinner: "dinner",
  optional: "an optional food stop",
};

/**
 * Insert or replace a user-chosen food stop in a day. The zone lock is checked
 * first, the route is rebuilt and the detour is reported.
 */
export function applyFoodSelection({ day, place, mealSlot = "lunch", zone = null, opts = {} }) {
  if (!day) return { ok: false, reason: "No day to add this to." };
  if (!place || place.lat == null || place.lng == null) {
    return { ok: false, reason: `${place?.name || "That place"} has no location data.` };
  }
  const dayZone =
    zone ||
    (day.zoneId
      ? { id: day.zoneId, name: day.zoneName, destination: place.destination || day.zoneName }
      : null);
  if (!zoneMatchFor(place, dayZone)) {
    return {
      ok: false,
      reason: `${place.name} is in ${place.zoneName || "another neighbourhood"}; day ${
        Number(day.index ?? 0) + 1
      } stays in ${day.zoneName || "its own zone"}. Change the day's zone first.`,
    };
  }

  const slot = MEAL_SLOT_LABELS[mealSlot] ? mealSlot : "lunch";
  const target = slot === "optional" ? 16 * 60 : MEAL_WINDOWS[slot] ?? 12 * 60 + 30;
  const details = foodDetails[place.id] || null;
  const durationMins = place.visitMins || MEAL_MINUTES[slot] || 45;
  const meal = {
    id: `food-${place.id}`,
    attractionId: place.id,
    name: place.name,
    category: place.category || "Food",
    destination: day.zoneName || place.destination || null,
    lat: place.lat,
    lng: place.lng,
    isMeal: true,
    isRest: false,
    mealType: slot,
    placeType: "food",
    selectedByUser: true,
    selectionStatus: slot === "optional" ? "optional" : "selected",
    duration: durationMins,
    fee: place.fee ?? null,
    zoneId: day.zoneId,
    zoneName: day.zoneName,
    cuisine: details?.cuisine || place.cuisine || [],
    diet: details?.diet || place.diet || [],
    priceRange: details?.priceRange || place.priceRange || null,
    foodTypes: details?.foodTypes || place.foodTypes || [],
    atmosphere: details?.atmosphere || place.atmosphere || [],
    detailsStatus: details?.status || null,
    dietaryStatus: "unverified",
    hoursStatus: openStatusFor(place, opts.date).status,
    reason: `Selected by you for ${MEAL_SLOT_LABELS[slot]}.`,
    notes: place.why || "User-selected food stop — confirm opening hours before visiting.",
    travelFrom: null,
    travelKm: 0,
    travelMins: 0,
    travelMode: "walk",
    time: "10:00",
  };

  const remaining = (day.stops || []).filter(
    (stop) => !(stop.isMeal && stop.mealType === meal.mealType && stop.selectedByUser !== false),
  ).filter((stop) => !(stop.placeType === "food" && stop.attractionId === place.id));
  let index = remaining.findIndex((stop) => (stop.arrivalMins ?? 0) >= target);
  if (index < 0 || slot === "optional") index = remaining.length;
  const sequence = [...remaining];
  sequence.splice(index, 0, meal);

  const result = rescheduleStops(sequence, {
    dayStart: opts.dayStart || DEFAULT_DAY_START,
    endLimit: opts.endLimit || day.endLimit || DEFAULT_DAY_END,
    pace: opts.pace || day.pace || "balanced",
    startPoint: opts.startPoint || null,
  });

  const prev = sequence[index - 1];
  const next = sequence[index + 1];
  let detourMins = 0;
  if (prev?.lat != null && next?.lat != null) {
    const direct = legEstimate(prev, next)?.mins ?? 0;
    const via =
      (legEstimate(prev, meal)?.mins ?? 0) + (legEstimate(meal, next)?.mins ?? 0);
    detourMins = Math.max(0, via - direct);
  }

  const hours = openStatusFor(place, opts.date);
  const hoursIssue =
    hours.status === "closed"
      ? `Closed on this date${hours.note ? ` — ${hours.note}` : ""}.`
      : null;
  const endMins = toMins(opts.endLimit || day.endLimit || DEFAULT_DAY_END) ?? 1140;
  const fits = result.overflowMins === 0 && !hoursIssue;
  const capacity = {
    ...day.capacity,
    ...result.capacity,
    maxFeasibleMajor: day.capacity?.maxFeasibleMajor ?? null,
  };

  return {
    ok: true,
    fits,
    overflowMins: result.overflowMins,
    detourMins,
    hoursIssue,
    capacity,
    stop: result.stops.find((stop) => stop.placeType === "food" && stop.attractionId === place.id) || meal,
    stops: result.stops,
    day: { ...day, stops: result.stops, capacity },
    reason:
      hoursIssue ||
      (result.overflowMins
        ? `Adding ${place.name} runs ${duration(result.overflowMins)} past the ${hhmm(endMins)} cutoff.`
        : `${place.name} fits ${MEAL_SLOT_LABELS[slot]} with about ${duration(detourMins)} of extra travel.`),
  };
}

/** Re-apply manual food choices after a regeneration, never deleting them silently. */
export function reapplyFoodSelections({ day, selections = [], opts = {} }) {
  let current = day;
  const applied = [];
  const dropped = [];
  for (const selection of selections) {
    const result = applyFoodSelection({
      day: current,
      place: selection.place,
      mealSlot: selection.mealSlot || "lunch",
      opts,
    });
    if (result.ok) {
      current = result.day;
      applied.push({ name: selection.place?.name, mealSlot: selection.mealSlot });
    } else {
      dropped.push({ name: selection.place?.name, reason: result.reason });
    }
  }
  return { day: current, applied, dropped };
}

/* -------------------------------------------------------------------------
 * Recalculation, replacement and addition assessment
 * ---------------------------------------------------------------------- */

/**
 * Recompute arrival/departure times for an explicit stop order. Used when a
 * traveller adds or removes a stop so the whole day is rescheduled.
 */
export function rescheduleStops(
  stops,
  { dayStart = DEFAULT_DAY_START, endLimit = DEFAULT_DAY_END, pace = "balanced", startPoint = null } = {},
) {
  const startM = toMins(dayStart) ?? 540;
  const endM = toMins(endLimit) ?? 1140;
  let clock = startM;
  let prev = startPoint || null;
  const out = [];

  for (const raw of stops || []) {
    const stop = { ...raw };
    let travelKm = 0;
    let travelMins = 0;
    if (prev && stop.lat != null && stop.lng != null) {
      const leg = legEstimate(prev, stop);
      travelKm = leg?.km ?? 0;
      travelMins = leg?.mins ?? 0;
    }
    const arrival = clock + travelMins;
    const stopDuration = stop.duration ?? estimateVisitDuration(stop);
    const departure = arrival + stopDuration;
    out.push({
      ...stop,
      travelKm,
      travelMins,
      travelMode: travelModeFor(travelKm ? { km: travelKm } : null),
      duration: stopDuration,
      arrivalMins: arrival,
      departureMins: departure,
      time: hhmm(arrival),
    });
    if (stop.lat != null && stop.lng != null) prev = stop;
    const profile = paceProfile(pace);
    clock = departure + (stop.isMeal || stop.isRest ? 0 : profile.bufferMins);
  }

  const last = out.length ? out[out.length - 1].departureMins : startM;
  const overflowMins = Math.max(0, last - endM);
  return {
    stops: out,
    overflowMins,
    feasible: overflowMins === 0,
    capacity: summarizeDayCapacity(out, { pace, dayStart, endLimit }),
  };
}

/**
 * Assess adding a place to an existing day. Returns whether it fits and, when
 * it does not, concrete alternatives (replace a low-priority stop, or move it).
 */
export function assessAddition({ day, place, opts = {} }) {
  const profile = paceProfile(opts.pace);
  const dayStart = opts.dayStart || DEFAULT_DAY_START;
  const endLimit = opts.endLimit || day?.endLimit || DEFAULT_DAY_END;
  const existing = day?.stops || [];
  const proposed = [...existing, place];
  const result = rescheduleStops(proposed, { ...opts, dayStart, endLimit });
  const majors = result.stops.filter(
    (s) => !s.isMeal && !s.isRest && (s.tier || classifyStop(s)) === "major",
  ).length;
  const maxMajor = Math.min(profile.targetMax, opts.maxPlaces && opts.maxPlaces > 0 ? opts.maxPlaces : 99);
  const overloaded = result.overflowMins > 0 || majors > maxMajor;

  let reason = null;
  if (result.overflowMins > 0) {
    reason = `it would run ${duration(result.overflowMins)} past your ${hhmm(toMins(endLimit))} cutoff`;
  } else if (majors > maxMajor) {
    reason = `the day would have ${majors} major attractions, above the ${profile.label.toLowerCase()} target of ${maxMajor}`;
  }

  const suggestions = [];
  if (overloaded) {
    const removable = existing
      .filter((s) => !s.isMeal && !s.isRest && !s.pinned)
      .map((s) => ({ stop: s, score: ((s.tier || classifyStop(s)) === "major" ? 10 : 0) + interestScore(s, opts.interests || []) * 5 }))
      .sort((a, b) => a.score - b.score);
    for (const { stop } of removable) {
      const swap = existing.map((s) => (s.id === stop.id ? place : s));
      const check = rescheduleStops(swap, { ...opts, dayStart, endLimit });
      if (check.feasible) {
        suggestions.push({
          type: "replace",
          stopId: stop.id,
          name: stop.name,
          reason: `Swap ${stop.name} for ${place.name} and the day still fits.`,
        });
        break;
      }
    }
    suggestions.push({
      type: "move",
      reason: "Or add it on another day in the same zone; the plan above shows which days have room.",
    });
  }

  return {
    fit: !overloaded,
    overloaded,
    overflowMins: result.overflowMins,
    majorCount: majors,
    maxMajor,
    reason,
    capacity: result.capacity,
    stops: result.stops,
    suggestions,
  };
}

/** Best same-zone replacement for a stop the traveller removed. */
export function findReplacement({ day, removedStopId, pool = [], opts = {} }) {
  const stops = day?.stops || [];
  const removed = stops.find((s) => s.id === removedStopId);
  if (!removed) return { place: null, reason: "That stop is not in this day." };
  const index = stops.findIndex((s) => s.id === removedStopId);
  const remaining = stops.filter((s) => s.id !== removedStopId);
  const used = new Set(stops.map((s) => s.id));
  const dayStart = opts.dayStart || DEFAULT_DAY_START;
  const endLimit = opts.endLimit || day.endLimit || DEFAULT_DAY_END;
  const zoneId = opts.zoneId || day.zoneId;

  const candidates = pool
    .filter((p) => !used.has(p.id) && p.lat != null && p.lng != null)
    .filter((p) => !zoneId || zoneMatchFor(p, { id: zoneId, destination: day.zoneName ? p.destination : null }))
    .map((p) => {
      const tier = classifyStop(p);
      const sameCategory = removed.category && p.category === removed.category;
      const similarity =
        (sameCategory ? 8 : 0) +
        (tier === (removed.tier || classifyStop(removed)) ? 6 : 0) +
        interestScore(p, opts.interests || []) * 10 -
        haversineKm(removed, p) * 0.5;
      return { place: p, similarity };
    })
    .sort((a, b) => b.similarity - a.similarity);

  for (const { place } of candidates.slice(0, 12)) {
    const sequence = [...remaining];
    sequence.splice(Math.min(index, sequence.length), 0, place);
    const check = rescheduleStops(sequence, { ...opts, dayStart, endLimit });
    if (check.feasible) {
      return {
        place,
        reason: `${place.name} is the closest same-zone substitute for ${removed.name} and the day still fits.`,
        stops: check.stops,
        capacity: check.capacity,
      };
    }
  }
  return { place: null, reason: "No same-zone substitute fits the remaining time." };
}

/* -------------------------------------------------------------------------
 * Validation
 * ---------------------------------------------------------------------- */

function validateDay(day, { endLimit, departureStation, hotelZoneId }) {
  const errors = [];
  const warnings = [];
  const suggestions = [];

  const visits = day.stops.filter((s) => !s.isMeal && !s.isRest);
  if (!visits.length) warnings.push("No attractions planned for this day.");

  for (let i = 1; i < day.stops.length; i += 1) {
    const prev = day.stops[i - 1];
    const stop = day.stops[i];
    if (prev.departureMins > stop.arrivalMins + 1) {
      errors.push(`Overlapping visits: ${prev.name} and ${stop.name}.`);
    }
  }

  for (const stop of day.stops) {
    if (stop.zoneId && stop.zoneId !== day.zoneId) {
      errors.push(`${stop.name} is in ${stop.zoneName}, not ${day.zoneName}.`);
    }
    if (stop.lat == null || stop.lng == null) {
      if (!stop.isMeal && !stop.isRest) errors.push(`${stop.name} has no coordinates.`);
    }
  }

  const lunch = day.stops.some((s) => s.isMeal && s.mealType === "lunch");
  const span = day.stops.length ? day.stops[day.stops.length - 1].departureMins - day.stops[0].arrivalMins : 0;
  if (!lunch && span > 300) warnings.push("No lunch break scheduled on a long day.");

  const unverified = visits.filter((s) => s.hoursStatus === "unverified").length;
  if (unverified) {
    warnings.push(
      `Opening hours unverified for ${unverified} ${unverified === 1 ? "stop" : "stops"} — confirm before you travel.`,
    );
  }
  if (visits.some((s) => s.dietaryStatus === "unverified")) {
    warnings.push("Dietary suitability of a food stop is unverified — confirm with the restaurant.");
  }

  const walkingKm = day.stops
    .filter((s) => s.travelMode === "walk")
    .reduce((sum, s) => sum + (s.travelKm || 0), 0);
  if (walkingKm > 6) warnings.push(`About ${walkingKm.toFixed(1)} km on foot — consider an auto for one leg.`);

  if (departureStation && endLimit) {
    const last = day.stops[day.stops.length - 1];
    if (last && last.departureMins > endLimit) {
      errors.push(`Day ends at ${hhmm(last.departureMins)}, past the ${hhmm(endLimit)} cutoff for ${departureStation}.`);
    } else if (last) {
      suggestions.push(`Keep the ${hhmm(endLimit)} cutoff in mind for ${departureStation}.`);
    }
  }

  if (hotelZoneId && day.zoneId !== hotelZoneId) {
    warnings.push(
      `This day is in ${day.zoneName}; your stay is in ${zoneById(hotelZoneId)?.name || "another zone"}. Plan a transfer.`,
    );
  }

  const lastStop = day.stops[day.stops.length - 1];
  if (lastStop && lastStop.departureMins > endLimit) {
    errors.push(`Last stop finishes at ${hhmm(lastStop.departureMins)}, past the day limit of ${hhmm(endLimit)}.`);
  }

  if (day.capacity) {
    if (day.capacity.majorCount < day.capacity.targetMin && day.capacity.maxFeasibleMajor > day.capacity.majorCount) {
      suggestions.push(
        `Only ${day.capacity.majorCount} major attractions are planned — that is a valid ${day.capacity.paceLabel.toLowerCase()} day.`,
      );
    }
    if (day.capacity.maxFeasibleMajor === 0) {
      warnings.push("No major attraction fits the available window in this zone.");
    }
  }

  return { errors, warnings, suggestions };
}

export function validateItinerary(days, budgetTotal = 0, departureStation = null, travellers = 2) {
  const errors = [];
  const warnings = [];
  const suggestions = [];

  let entryFees = 0;
  let mealCost = 0;

  for (const day of days) {
    const result = day.validation || validateDay(day, { endLimit: toMins(day.endLimit) || toMins(DEFAULT_DAY_END) });
    errors.push(...result.errors.map((e) => `Day ${day.index + 1}: ${e}`));
    warnings.push(...result.warnings.map((w) => `Day ${day.index + 1}: ${w}`));
    suggestions.push(...(result.suggestions || []).map((s) => `Day ${day.index + 1}: ${s}`));
    entryFees += (day.totals?.entryFees || 0) * travellers;
    mealCost += (day.totals?.mealCost || 0) * travellers;
  }

  const estimate = entryFees + mealCost;
  if (budgetTotal > 0) {
    if (estimate > budgetTotal) {
      errors.push(`Entry and meal estimate ${inr(estimate)} exceeds your ${inr(budgetTotal)} budget.`);
    } else if (estimate > budgetTotal * 0.85) {
      suggestions.push(`Entry and meals use ${inr(estimate)} of your ${inr(budgetTotal)} budget — little headroom left.`);
    }
  }

  const zoneIds = new Set(days.map((d) => d.zoneId));
  if (days.length > 1 && zoneIds.size === 1) {
    suggestions.push("Every day is in the same zone — consider a second neighbourhood if you want more variety.");
  }

  return { errors, warnings: [...new Set(warnings)], suggestions: [...new Set(suggestions)], estimate };
}

/* -------------------------------------------------------------------------
 * Trip generation
 * ---------------------------------------------------------------------- */

function daySummary(stops, entryFees, km) {
  const visits = stops.filter((s) => !s.isMeal && !s.isRest);
  const majors = visits.filter((s) => s.tier === "major").length;
  const visitMins = visits.reduce((sum, s) => sum + (s.duration || 0), 0);
  return `${majors} major · ${visits.length - majors} short · ${duration(visitMins)} of visits · ${
    entryFees ? `${inr(entryFees)} entry` : "free entry"
  } · ${km.toFixed(1)} km travel`;
}

export function generateItinerary({
  destination: destinationInput = null,
  startDate,
  endDate,
  hotelId = null,
  stay: stayInput = null,
  travellers = 2,
  budget = 50000,
  interests = [],
  pace = "balanced",
  dietary = "any",
  dayStart = DEFAULT_DAY_START,
  dayEnd = DEFAULT_DAY_END,
  arrivalStation = null,
  departureStation = null,
  departureTime = null,
  checkInTime = null,
  checkOutTime = null,
  includeIds = [],
  excludeIds = [],
  preservedFood = [],
  maxPlaces = null,
  walkingToleranceKm = 6,
  nearbyRadiusM = DISCOVERY_RADII.explore,
} = {}) {
  const destination = resolveDestination(destinationInput);
  const dayCount = Math.max(1, nightsBetween(startDate, endDate) + 1);
  const zonePlan = zonesForDestination(destination);
  const order = destinationZoneOrder[destination.name] || zonePlan.map((z) => z.id);
  const profile = paceProfile(pace);
  const curatedZones = Boolean(destinationZoneOrder[destination.name]) || zones.some((z) => z.destination === destination.name);

  // Hotel
  let hotel = null;
  if (stayInput && stayInput.lat != null && stayInput.lng != null) {
    // A stay chosen from nearby cards carries its own real coordinates.
    hotel = { ...stayInput };
  } else if (hotelId) {
    const stay = stays.find((s) => s.id === hotelId);
    if (stay && stay.lat != null && stay.lng != null) {
      hotel = { ...stay };
    }
  }
  const hotelPoint = hotel ? { lat: hotel.lat, lng: hotel.lng } : null;
  const hotelZone = hotel && curatedZones ? zoneForPlace({ id: hotel.id, lat: hotel.lat, lng: hotel.lng }) : null;

  const excluded = new Set(excludeIds || []);
  const included = new Set(includeIds || []);
  const basePool = attractions.filter(
    (a) =>
      a.destination === destination.name &&
      String(a.category || "").toLowerCase() !== "food" &&
      a.lat != null &&
      a.lng != null &&
      !excluded.has(a.id),
  );

  const startMinsBase = toMins(dayStart) ?? toMins(DEFAULT_DAY_START);
  const endMins = toMins(dayEnd) ?? toMins(DEFAULT_DAY_END);
  const departureMins = toMins(departureTime);
  const checkInMins = toMins(checkInTime);
  const checkOutMins = toMins(checkOutTime);

  const days = [];
  for (let index = 0; index < dayCount; index += 1) {
    const date = addDays(startDate, index);
    const zoneId = order[index % order.length];
    const zone = zoneById(zoneId) || zonePlan[0];
    const isFirstDay = index === 0;
    const isLastDay = index === dayCount - 1;

    // Hotel check-in and transfer buffer on the first morning.
    let startMins = startMinsBase;
    if (isFirstDay && checkInMins) startMins = Math.max(startMins, checkInMins + 45);

    // Departure day: protect the connection with a real transfer buffer.
    let endLimit = endMins;
    if (isLastDay && checkOutMins) endLimit = Math.min(endLimit, checkOutMins - 30);
    if (isLastDay && departureMins) {
      const buffer = zone.id === "mattancherry" ? 105 : 75;
      endLimit = Math.min(endLimit, departureMins - buffer);
    }

    const zonePool = curatedZones
      ? basePool.filter((a) => (zoneForPlace(a)?.id || zone.id) === zone.id)
      : basePool;

    if (!zonePool.length) {
      days.push({
        id: `day_${index}`,
        index,
        date,
        zoneId: zone.id,
        zoneName: zone.name,
        zoneBlurb: zone.blurb,
        endLimit: hhmm(endLimit),
        stops: [],
        optionalNearby: [],
        excluded: [],
        summary: "No attractions in this zone yet — keep it as free time.",
        totals: totalsFor([]),
        capacity: summarizeDayCapacity([], { pace: profile.key, dayStart: startMins, endLimit }),
        validation: {
          errors: [],
          warnings: [`No attractions found in ${zone.name}.`],
          suggestions: ["Keep the day open or move to a nearby zone."],
        },
      });
      continue;
    }

    const startPoint = hotelPoint || { lat: zone.lat, lng: zone.lng };
    const pool = zonePool.map((a) => ({ ...a, __pinned: included.has(a.id) }));

    const plan = planDay({
      zone,
      pool,
      startPoint,
      hotelPoint,
      opts: {
        dayStart: startMins,
        endLimit,
        pace: profile.key,
        dietary,
        interests,
        date,
        maxPlaces,
        walkingToleranceKm,
        nearbyRadiusM,
      },
    });

    const stops = plan.stops;
    const scheduledIds = stops.filter((s) => !s.isMeal && !s.isRest).map((s) => s.id);

    // "Explore nearby" under every scheduled attraction.
    for (const stop of stops) {
      if (stop.isMeal || stop.isRest) continue;
      stop.nearby = discoverNearby(stop, {
        interests,
        excludeIds: scheduledIds,
        zone,
        destination: destination.name,
        maxRadiusM: Math.min(nearbyRadiusM, DISCOVERY_RADII.explore),
        limit: 3,
        dietary,
        date,
      });
      stop.nearbyFood = stop.nearby.filter((row) => row.kind === "food");
    }

    // Optional nearby places for the zone that did not make the plan.
    const optionalNearby = discoverNearby(
      { id: `zone-${zone.id}`, name: zone.name, lat: zone.lat, lng: zone.lng, destination: destination.name },
      {
        interests,
        excludeIds: scheduledIds,
        zone,
        destination: destination.name,
        maxRadiusM: nearbyRadiusM,
        limit: 6,
        dietary,
        date,
      },
    ).filter((row) => row.zoneMatch);

    const day = {
      id: `day_${index}`,
      index,
      date,
      zoneId: zone.id,
      zoneName: zone.name,
      zoneBlurb: zone.blurb,
      endLimit: hhmm(endLimit),
      pace: profile.key,
      stops,
      optionalNearby,
      excluded: plan.excluded.slice(0, 24),
      capacity: plan.capacity,
    };

    // Manual food choices survive regeneration; a zone change is explained,
    // never silently applied.
    const daySelections = (preservedFood || []).filter((row) => row.dayIndex === index);
    if (daySelections.length) {
      const restored = reapplyFoodSelections({
        day,
        selections: daySelections,
        opts: { pace: profile.key, dayStart: startMins, endLimit, date, startPoint },
      });
      day.stops = restored.day.stops;
      day.capacity = restored.day.capacity;
      day.preservedFood = { applied: restored.applied, dropped: restored.dropped };
    }

    day.totals = totalsFor(day.stops);
    day.summary = daySummary(day.stops, day.totals.entryFees, day.totals.travelKm);
    day.validation = validateDay(day, {
      endLimit,
      departureStation: isLastDay ? departureStation : null,
      hotelZoneId: hotelZone?.id || null,
    });
    for (const dropped of day.preservedFood?.dropped || []) {
      day.validation.warnings.push(
        `Your saved food choice ${dropped.name || "a place"} could not be kept: ${dropped.reason}`,
      );
    }
    days.push(day);
  }

  const validation = validateItinerary(
    days.map((d) => ({ ...d, index: d.index })),
    budget,
    departureStation,
    travellers,
  );

  if (hotel) {
    validation.warnings.push(
      `Check-in and check-out times for ${hotel.name} are not verified — confirm luggage drop-off before the first stop.`,
    );
  }
  if (arrivalStation) {
    validation.suggestions.push(`Arriving via ${arrivalStation}: keep the first morning light and allow for luggage.`);
  }

  const assumptions = [
    "Travel times are straight-line distance at 24 km/h plus a 6-minute city buffer — planning estimates, not navigation.",
    "Walking times use 5 km/h plus a crossing buffer; a straight-line 500 m can be a longer real walk.",
    "Opening hours are unverified unless marked verified; confirm before travelling.",
    "Entry fees and meal costs are curated estimates, not live prices.",
    "Nearby places are scored from real curated and OpenStreetMap data; the reasons are shown on each card.",
  ];
  if (dietary && dietary !== "any") assumptions.push(`Meals filtered for ${dietary}; suitability is unverified.`);

  return {
    destination: destination.name,
    destinationSlug: destination.slug,
    days,
    validation,
    totals: {
      stops: days.reduce((sum, d) => sum + d.totals.stops, 0),
      majors: days.reduce((sum, d) => sum + (d.totals.majors || 0), 0),
      meals: days.reduce((sum, d) => sum + d.totals.meals, 0),
      rests: days.reduce((sum, d) => sum + (d.totals.rests || 0), 0),
      travelKm: days.reduce((sum, d) => sum + d.totals.travelKm, 0),
      travelMins: days.reduce((sum, d) => sum + d.totals.travelMins, 0),
      visitMins: days.reduce((sum, d) => sum + d.totals.visitMins, 0),
      entryFees: days.reduce((sum, d) => sum + d.totals.entryFees, 0),
      mealCost: days.reduce((sum, d) => sum + d.totals.mealCost, 0),
    },
    hotelId: hotel?.id || hotelId,
    stay: hotel ? { ...hotel } : null,
    hotelZoneId: hotelZone?.id || null,
    interests,
    pace: profile.key,
    paceProfile: profile,
    dietary,
    assumptions,
    generatedAt: new Date().toISOString(),
  };
}

/* -------------------------------------------------------------------------
 * "What's next?" live recommendation
 * ---------------------------------------------------------------------- */

export function recommendNextPlace(currentStop, remainingPlaces, interests = []) {
  if (!currentStop || !remainingPlaces?.length) {
    return { place: null, reason: "Add stops first, then ask what is next." };
  }
  const others = remainingPlaces.filter((p) => p.id !== currentStop.id && p.lat != null && p.lng != null);
  if (!others.length) return { place: null, reason: "No more places left in the plan." };

  let best = null;
  let bestScore = -Infinity;
  for (const place of others) {
    const leg = legEstimate(currentStop, place);
    const travel = leg?.mins ?? 6;
    const score = 60 - travel * 1.7 + interestScore(place, interests) * 22 + (place.fee === 0 ? 4 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = place;
    }
  }

  const leg = legEstimate(currentStop, best);
  return {
    place: best,
    travelKm: leg?.km ?? 0,
    travelMins: leg?.mins ?? 0,
    reason: `Closest sensible next stop (${leg?.mins ?? 0} min away)${
      interestScore(best, interests) >= 0.5 ? " and it matches your interests" : ""
    }.`,
  };
}

/* -------------------------------------------------------------------------
 * Re-exported zone list for UI legends
 * ---------------------------------------------------------------------- */

export { zones };
