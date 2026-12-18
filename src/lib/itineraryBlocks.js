/**
 * Detailed itinerary blocks for the planner timeline.
 *
 * A day keeps its `stops` (places, nearby suggestions, food, stays) exactly as
 * before. On top of that each day may carry a `blocks` array: the hour-by-hour
 * schedule of visits, journeys, meals, stays, shopping and free time.
 *
 * Policy, matching the rest of the app:
 * - Nothing here invents a timetable. Travel time is the same straight-line
 *   planning estimate the planner already uses, scaled by a transport speed.
 *   Every automatic value is labelled "planning estimate".
 * - A block can be half-filled. Saving never requires every field.
 * - Times are only suggested, never forced. Manual times are never overwritten.
 */

import { haversineKm, uid } from "./format.js";

/* -------------------------------------------------------------------------
 * Block types and transport modes
 * ---------------------------------------------------------------------- */

export const BLOCK_TYPES = [
  {
    key: "visit",
    label: "Visit / attraction",
    short: "Visit",
    hint: "Museum, temple, monument, beach",
    duration: 60,
    kinds: ["visit"],
    group: "plan",
  },
  {
    key: "travel",
    label: "Travel (road)",
    short: "Travel",
    hint: "Walk, car, bike, taxi or auto",
    duration: 20,
    kinds: ["travel", "visit"],
    group: "travel",
  },
  {
    key: "metro",
    label: "Metro",
    short: "Metro",
    hint: "Station to station",
    duration: 25,
    kinds: ["travel", "visit"],
    group: "travel",
  },
  {
    key: "bus",
    label: "Bus",
    short: "Bus",
    hint: "Public or private bus",
    duration: 35,
    kinds: ["travel", "visit"],
    group: "travel",
  },
  {
    key: "train",
    label: "Train",
    short: "Train",
    hint: "Railway journey",
    duration: 60,
    kinds: ["travel", "visit"],
    group: "travel",
  },
  {
    key: "ferry",
    label: "Ferry / Water Metro",
    short: "Ferry",
    hint: "Boat and water transport",
    duration: 30,
    kinds: ["travel", "visit"],
    group: "travel",
  },
  {
    key: "food",
    label: "Food / restaurant",
    short: "Food",
    hint: "Breakfast, lunch, dinner, cafe",
    duration: 45,
    kinds: ["meal", "visit"],
    group: "plan",
  },
  {
    key: "stay",
    label: "Hotel / stay",
    short: "Stay",
    hint: "Check-in, check-out, bags",
    duration: 30,
    kinds: ["stay", "visit"],
    group: "plan",
  },
  {
    key: "shopping",
    label: "Shopping",
    short: "Shopping",
    hint: "Market, shop, shopping street",
    duration: 60,
    kinds: ["visit"],
    group: "plan",
  },
  {
    key: "rest",
    label: "Rest / break",
    short: "Rest",
    hint: "Free time, chai, a slow sit",
    duration: 30,
    kinds: ["rest", "visit"],
    group: "plan",
  },
  {
    key: "custom",
    label: "Custom activity",
    short: "Custom",
    hint: "Anything else you plan to do",
    duration: 60,
    kinds: ["visit"],
    group: "plan",
  },
];

const TYPE_BY_KEY = new Map(BLOCK_TYPES.map((type) => [type.key, type]));

export function blockType(key) {
  return TYPE_BY_KEY.get(key) || BLOCK_TYPES[0];
}

const TRAVEL_TYPE_KEYS = new Set(["travel", "metro", "bus", "train", "ferry"]);

export function isTravelType(key) {
  return TRAVEL_TYPE_KEYS.has(key);
}

/**
 * Transport modes. `kmh` and `buffer` feed the same planning estimate the rest
 * of the planner uses; they are averages, not schedules.
 */
export const TRAVEL_MODES = {
  walk: { key: "walk", label: "Walk", kmh: 5, buffer: 2 },
  bike: { key: "bike", label: "Bike", kmh: 18, buffer: 5 },
  auto: { key: "auto", label: "Auto", kmh: 20, buffer: 6 },
  taxi: { key: "taxi", label: "Taxi", kmh: 24, buffer: 8 },
  car: { key: "car", label: "Car", kmh: 24, buffer: 6 },
  metro: { key: "metro", label: "Metro", kmh: 26, buffer: 10 },
  bus: { key: "bus", label: "Bus", kmh: 16, buffer: 12 },
  train: { key: "train", label: "Train", kmh: 45, buffer: 20 },
  ferry: { key: "ferry", label: "Ferry", kmh: 18, buffer: 15 },
};

export const TRAVEL_MODE_OPTIONS = Object.values(TRAVEL_MODES);

export function travelMode(mode) {
  return TRAVEL_MODES[mode] || TRAVEL_MODES.car;
}

/** Default transport mode for a travel block type. */
export function modeForType(typeKey) {
  if (typeKey === "metro") return "metro";
  if (typeKey === "bus") return "bus";
  if (typeKey === "train") return "train";
  if (typeKey === "ferry") return "ferry";
  return "walk";
}

export const QUICK_DURATIONS = [15, 30, 45, 60, 120];

/* -------------------------------------------------------------------------
 * Time helpers
 * ---------------------------------------------------------------------- */

export function toMinutes(value) {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (!value) return null;
  const [h, m] = String(value).split(":").map(Number);
  if (!Number.isFinite(h)) return null;
  return h * 60 + (Number.isFinite(m) ? m : 0);
}

export function toClock(minutes) {
  if (minutes == null || !Number.isFinite(minutes)) return "";
  const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function blockDuration(block) {
  const mins = Number(block?.duration);
  return Number.isFinite(mins) && mins > 0 ? Math.round(mins) : 0;
}

export function blockEnd(block) {
  const start = toMinutes(block?.start);
  if (start == null) return null;
  return start + blockDuration(block);
}

export function blockEndLabel(block) {
  const end = blockEnd(block);
  return end == null ? "" : toClock(end);
}

/** "1h 15m" without importing the display helper, for estimation basis text. */
function minsLabel(mins) {
  const m = Math.max(0, Math.round(mins || 0));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h}h ${rest}m` : `${h}h`;
}

/* -------------------------------------------------------------------------
 * Automatic estimation
 * ---------------------------------------------------------------------- */

/**
 * Estimate a block's duration from the data the app already has.
 *
 * Travel: distance between two stops that have map points, at the chosen
 * mode's average speed. Visits: the stop's own visit length, else the type
 * default. Returns `source: "unavailable"` when it cannot estimate honestly,
 * so the UI asks for a manual duration instead of showing a fake number.
 */
export function estimateBlockDuration(block, { stops = [] } = {}) {
  const type = blockType(block?.type);
  const list = Array.isArray(stops) ? stops : [];

  if (isTravelType(type.key)) {
    const mode = travelMode(block?.mode || modeForType(type.key));
    const from = list.find((stop) => stop.id === block?.fromStopId);
    const to = list.find((stop) => stop.id === block?.toStopId);
    if (
      from &&
      to &&
      from.lat != null &&
      from.lng != null &&
      to.lat != null &&
      to.lng != null
    ) {
      const km = haversineKm(from, to);
      if (!km) {
        return {
          mins: null,
          distanceKm: 0,
          source: "unavailable",
          basis:
            "Both stops are at the same point, so there is no journey to time.",
        };
      }
      const mins = Math.max(2, Math.round((km / mode.kmh) * 60 + mode.buffer));
      return {
        mins,
        distanceKm: Math.round(km * 10) / 10,
        source: "auto",
        basis: `${mode.label} · ${km.toFixed(1)} km straight-line at about ${mode.kmh} km/h plus a ${mode.buffer} min city buffer. A planning estimate, not a timetable.`,
      };
    }
    return {
      mins: null,
      distanceKm: null,
      source: "unavailable",
      basis:
        "Choose a start and end stop with map points to estimate this journey. Until then, enter the duration yourself.",
    };
  }

  const linked = block?.stopId
    ? list.find((stop) => stop.id === block.stopId)
    : null;
  if (type.key === "visit" && linked && Number(linked.duration) > 0) {
    return {
      mins: Math.round(Number(linked.duration)),
      distanceKm: null,
      source: "auto",
      basis: `The planned visit length for ${linked.name || "this stop"} in your itinerary.`,
    };
  }

  return {
    mins: type.duration,
    distanceKm: null,
    source: "auto",
    basis: `A typical length for a ${type.short.toLowerCase()} block. Change it if your plan differs.`,
  };
}

/* -------------------------------------------------------------------------
 * Day summary: ends, overlaps and short travel gaps
 * ---------------------------------------------------------------------- */

/**
 * Work out the day's schedule. End times are always start + duration.
 * Overlaps and short travel gaps are reported, never fixed silently.
 */
export function summarizeBlocks(
  blocks = [],
  { dayStart = "09:00", endLimit = "22:30", stops = [] } = {},
) {
  // The array order is the traveller's own sequence. It is never re-sorted, so
  // drag and drop always does what it says; times only label that sequence.
  const rows = (blocks || []).filter(Boolean);

  const items = rows.map((block) => ({
    block,
    start: toMinutes(block.start),
    end: blockEnd(block),
  }));

  const overlaps = [];
  const travelGaps = [];
  let latest = null;

  items.forEach((item, index) => {
    if (item.start == null || item.end == null) return;
    if (latest != null && item.start < latest) {
      overlaps.push({
        id: item.block.id,
        title: item.block.title || blockType(item.block.type).label,
        mins: latest - item.start,
      });
    }
    latest = Math.max(latest ?? item.start, item.end);

    if (
      isTravelType(item.block.type) &&
      blockDuration(item.block) > 0 &&
      item.block.durationSource !== "auto"
    ) {
      const estimate = estimateBlockDuration(item.block, { stops });
      if (
        estimate.source === "auto" &&
        estimate.mins != null &&
        blockDuration(item.block) < estimate.mins
      ) {
        travelGaps.push({
          id: item.block.id,
          title: item.block.title || blockType(item.block.type).label,
          shortBy: estimate.mins - blockDuration(item.block),
          estimateMins: estimate.mins,
        });
      }
    }
  });

  const timed = items.filter((item) => item.start != null);
  const first = timed.length
    ? Math.min(...timed.map((item) => item.start))
    : toMinutes(dayStart);
  const finish = latest;
  const travelMins = items
    .filter((item) => isTravelType(item.block.type) && item.start != null)
    .reduce((sum, item) => sum + blockDuration(item.block), 0);
  const plannedMins = items
    .filter((item) => !isTravelType(item.block.type) && item.start != null)
    .reduce((sum, item) => sum + blockDuration(item.block), 0);
  const limitMins = toMinutes(endLimit);
  const freeMins =
    finish != null && limitMins != null ? Math.max(0, limitMins - finish) : null;
  const unplanned = items.filter((item) => item.start == null).length;
  const overlapMins = overlaps.reduce((sum, row) => sum + row.mins, 0);
  const done = items.filter((item) => item.block.done).length;

  return {
    activities: items.filter((item) => !isTravelType(item.block.type)).length,
    journeys: items.filter((item) => isTravelType(item.block.type)).length,
    total: items.length,
    done,
    firstStart: timed.length ? toClock(first) : "",
    finish: finish != null ? toClock(finish) : "",
    travelMins,
    plannedMins,
    freeMins,
    freeLabel: freeMins == null ? "" : minsLabel(freeMins),
    overlaps,
    overlapMins,
    travelGaps,
    unplanned,
    lateFinish:
      finish != null && limitMins != null ? Math.max(0, finish - limitMins) : 0,
    items,
  };
}

/**
 * Bump overlapping blocks to the end of the block above them. This only runs
 * when the traveller presses the button, and it never touches a block that
 * already fits. Missing start times are left alone.
 */
export function fitSequenceTimes(blocks = []) {
  let previousEnd = null;
  return (blocks || []).map((block) => {
    const start = toMinutes(block.start);
    let next = block;
    if (previousEnd != null && start != null && start < previousEnd) {
      next = { ...block, start: toClock(previousEnd) };
    }
    const end = blockEnd(next);
    if (end != null) previousEnd = end;
    return next;
  });
}

/** The next start time we would suggest after this block, or "" when unknown. */
export function suggestedStart(block) {
  const end = blockEnd(block);
  return end == null ? "" : toClock(end);
}

/* -------------------------------------------------------------------------
 * Blocks derived from existing stops (backward-compatible)
 * ---------------------------------------------------------------------- */

function typeForStop(stop) {
  if (!stop) return "visit";
  if (stop.isRest) return "rest";
  if (stop.isMeal) return "food";
  const category = String(stop.category || "").toLowerCase();
  if (category === "hotel" || category === "stay" || stop.placeType === "stay") {
    return "stay";
  }
  if (category === "shopping" || category === "market") return "shopping";
  if (category === "food" || category === "cafe") return "food";
  return "visit";
}

function travelTypeFor(leg) {
  const km = leg?.km ?? 0;
  if (km <= 0.9) return "travel";
  if (km <= 4) return "travel";
  return "travel";
}

/**
 * Build a first timeline from the stops a trip already has. This is a read-only
 * view: it is only written to the trip when the traveller edits the timeline.
 */
export function blocksFromStops(stops = [], { dayStart = "09:00" } = {}) {
  const list = (stops || []).filter(Boolean);
  const blocks = [];
  let previous = null;
  let clock = toMinutes(dayStart) ?? 540;

  list.forEach((stop, index) => {
    const startMins = toMinutes(stop.time);
    let start = startMins ?? clock;
    if (previous) {
      const leg = haversineKm(previous, stop);
      const travelMins =
        leg > 0 ? Math.max(2, Math.round((leg / 24) * 60 + 6)) : 0;
      if (travelMins > 0) {
        const travelStart = Math.min(start, clock);
        blocks.push({
          id: `t_${stop.id}`,
          type: travelTypeFor({ km: leg }),
          title: `To ${stop.name}`,
          location: "",
          notes: "",
          start: toClock(travelStart),
          duration: travelMins,
          durationSource: "auto",
          mode: leg <= 0.9 ? "walk" : leg <= 4 ? "auto" : "car",
          fromStopId: previous.id,
          toStopId: stop.id,
          from: previous.name,
          to: stop.name,
          distanceKm: Math.round(leg * 10) / 10,
          done: false,
          derived: true,
        });
        start = Math.max(start, travelStart + travelMins);
      }
    }
    const duration = Number(stop.duration) > 0 ? Math.round(stop.duration) : 45;
    blocks.push({
      id: `s_${stop.id}`,
      type: typeForStop(stop),
      title: stop.name || `Stop ${index + 1}`,
      location: stop.address || stop.zoneName || stop.destination || "",
      notes: stop.notes || "",
      start: toClock(start),
      duration,
      durationSource: "manual",
      cost: stop.fee ?? null,
      stopId: stop.id,
      done: Boolean(stop.visited),
      derived: true,
    });
    previous = stop;
    clock = start + duration;
  });

  return blocks;
}

/** Blocks to draw for a day: saved blocks, or a view built from its stops. */
export function resolveDayBlocks(day) {
  if (!day) return [];
  if (Array.isArray(day.blocks)) return day.blocks;
  return blocksFromStops(day.stops || []);
}

/** True when the day has not written a blocks array yet. */
export function dayHasSavedBlocks(day) {
  return Array.isArray(day?.blocks);
}

/**
 * What a day has planned, for counters and summaries.
 *
 * Saved timeline blocks are the plan when present; otherwise the day's stops
 * are. Travel blocks are journeys, not stops, so they do not count as stops.
 */
export function dayPlanSummary(day) {
  const blocks = Array.isArray(day?.blocks) ? day.blocks.filter(Boolean) : [];
  if (blocks.length) {
    const stops = blocks.filter((block) => !isTravelType(block.type));
    return {
      stops: stops.length,
      blocks: blocks.length,
      mins: stops.reduce((sum, block) => sum + blockDuration(block), 0),
      fees: stops.reduce((sum, block) => sum + (Number(block.cost) || 0), 0),
      planned: true,
    };
  }
  const stops = Array.isArray(day?.stops) ? day.stops : [];
  return {
    stops: stops.length,
    blocks: 0,
    mins: stops.reduce((sum, stop) => sum + (Number(stop.duration) || 0), 0),
    fees: stops.reduce((sum, stop) => sum + (Number(stop.fee) || 0), 0),
    planned: stops.length > 0,
  };
}

/* -------------------------------------------------------------------------
 * Creating and cleaning blocks
 * ---------------------------------------------------------------------- */

export function makeBlock(preset = {}) {
  const type = blockType(preset.type);
  return {
    id: uid("blk"),
    type: type.key,
    title: "",
    location: "",
    notes: "",
    start: "",
    duration: 0,
    durationSource: "manual",
    cost: null,
    link: "",
    done: false,
    ...(isTravelType(type.key)
      ? { mode: modeForType(type.key), fromStopId: "", toStopId: "" }
      : {}),
    ...preset,
  };
}

export function duplicateBlock(block) {
  const copy = {
    ...block,
    id: uid("blk"),
    title: block.title ? `${block.title} (copy)` : "",
    done: false,
  };
  delete copy.derived;
  const start = toMinutes(block.start);
  if (start != null) copy.start = toClock(start + blockDuration(block));
  return copy;
}

/** Remove duplicates by id, and cap the array so a day document stays small. */
export function cleanBlocks(blocks = []) {
  const seen = new Set();
  const out = [];
  for (const block of blocks) {
    if (!block) continue;
    if (!block.id || seen.has(block.id)) continue;
    seen.add(block.id);
    out.push(block);
    if (out.length >= 80) break;
  }
  return out;
}

/** A one-line label for the summary chips. */
export function blockSubtitle(block, { stops = [] } = {}) {
  const type = blockType(block?.type);
  if (isTravelType(type.key)) {
    const mode = travelMode(block.mode || modeForType(type.key));
    const route =
      block.from || block.to
        ? `${block.from || "Start"} → ${block.to || "Destination"}`
        : "Add a start and end";
    return `${mode.label} · ${route}`;
  }
  if (block.cost != null && Number(block.cost) > 0) {
    return `${type.short} · ₹${Number(block.cost).toLocaleString("en-IN")}`;
  }
  return block.location || type.hint;
}
