/**
 * Feature tests for dynamic daily capacity, nearby discovery and smart
 * replacement. Run with: node test_capacity.mjs
 */
import assert from "node:assert/strict";
import {
  DISCOVERY_RADII,
  PACE_PROFILES,
  assessAddition,
  classifyStop,
  discoverNearby,
  findReplacement,
  generateItinerary,
  planDay,
  rescheduleStops,
} from "./src/lib/itineraryEngine.js";

let failures = 0;
const check = (label, fn) => {
  try {
    fn();
    console.log(`  ok   ${label}`);
  } catch (err) {
    failures += 1;
    console.log(`  FAIL ${label}`);
    console.log(`       ${err.message.split("\n")[0]}`);
  }
};

const ZONE = { id: "test-zone", name: "Test Zone", destination: "Fort Kochi", lat: 9.966, lng: 76.242 };
const START = { lat: 9.9668, lng: 76.2422 };

let seq = 0;
function fakePlace(over = {}) {
  seq += 1;
  return {
    id: `test-${seq}`,
    name: `Test Place ${seq}`,
    destination: "Fort Kochi",
    category: "Museum",
    duration: 75,
    fee: 0,
    lat: 9.966 + (seq % 4) * 0.0015,
    lng: 76.242 + Math.floor(seq / 4) * 0.0015,
    summary: "",
    ...over,
  };
}

function majorPool(count, duration = 60) {
  return Array.from({ length: count }, () => fakePlace({ duration }));
}

console.log("\n=== FEATURE 1–6: DYNAMIC CAPACITY & NEARBY ===\n");

check("1. Relaxed pace on a 5-hour window cannot exceed ~2 feasible majors", () => {
  const plan = planDay({
    zone: ZONE,
    pool: majorPool(6),
    startPoint: START,
    opts: { dayStart: 540, endLimit: 840, pace: "relaxed" },
  });
  assert.ok(plan.capacity.maxFeasibleMajor <= 3, `probe found ${plan.capacity.maxFeasibleMajor} majors`);
  assert.ok(plan.majorCount <= PACE_PROFILES.relaxed.targetMax, `planned ${plan.majorCount} majors`);
  assert.equal(plan.capacity.pace, "relaxed");
});

check("2. Balanced pace fills a full day with 4–6 majors", () => {
  const plan = planDay({
    zone: ZONE,
    pool: majorPool(6),
    startPoint: START,
    opts: { dayStart: 540, endLimit: 1140, pace: "balanced" },
  });
  assert.ok(plan.majorCount >= 4 && plan.majorCount <= 6, `planned ${plan.majorCount} majors`);
  assert.ok(plan.capacity.maxFeasibleMajor >= plan.majorCount);
});

check("3. Packed pace can plan 6–8 majors on a long day", () => {
  const plan = planDay({
    zone: ZONE,
    pool: majorPool(8, 55),
    startPoint: START,
    opts: { dayStart: 480, endLimit: 1200, pace: "packed" },
  });
  assert.ok(plan.majorCount >= 6, `planned ${plan.majorCount} majors`);
  assert.ok(plan.majorCount <= PACE_PROFILES.packed.targetMax);
});

check("4. Many attractions with too few hours are left out with reasons", () => {
  const plan = planDay({
    zone: ZONE,
    pool: majorPool(12),
    startPoint: START,
    opts: { dayStart: 540, endLimit: 780, pace: "packed" },
  });
  assert.ok(plan.excluded.length > 0, "expected excluded candidates");
  assert.ok(
    plan.excluded.every((row) => typeof row.reason === "string" && row.reason.length > 0),
    "every exclusion needs an explanation",
  );
  assert.ok(plan.capacity.freeMins < 90, `free time ${plan.capacity.freeMins} should be tight`);
});

check("5. A museum that closes before arrival is not scheduled", () => {
  const museum = fakePlace({ hours: { status: "verified", open: "09:00", close: "10:30" } });
  const plan = planDay({
    zone: ZONE,
    pool: [museum],
    startPoint: START,
    opts: { dayStart: 660, endLimit: 1140, pace: "balanced" },
  });
  const visits = plan.stops.filter((s) => !s.isMeal && !s.isRest);
  assert.equal(visits.length, 0);
  assert.ok(plan.excluded.some((row) => row.code === "hours"), "expected an hours exclusion");
});

check("6. Nearby discovery flags a place outside the assigned zone", () => {
  const seed = { id: "kochi-nets", name: "Chinese fishing nets", lat: 9.968, lng: 76.242, category: "Landmark", destination: "Fort Kochi" };
  const rows = discoverNearby(seed, {
    zone: { id: "fort-kochi", name: "Fort Kochi", destination: "Fort Kochi" },
    destination: "Fort Kochi",
    maxRadiusM: 2500,
    limit: 12,
  });
  const outside = rows.filter((row) => row.zoneMatch === false);
  assert.ok(outside.length > 0, "expected at least one place outside the Fort Kochi zone");
  assert.match(outside[0].why, /outside the Fort Kochi zone/);
});

check("7. A nearby place beyond the search radius is not recommended", () => {
  const seed = { id: "kochi-nets", name: "Chinese fishing nets", lat: 9.968, lng: 76.242, category: "Landmark", destination: "Fort Kochi" };
  const rows = discoverNearby(seed, { maxRadiusM: DISCOVERY_RADII.walk, limit: 20 });
  assert.ok(rows.length > 0, "expected walk-radius results");
  assert.ok(rows.every((row) => row.distanceM <= DISCOVERY_RADII.walk));
});

check("8. Adding a stop to a full day is reported as overloaded", () => {
  const trip = generateItinerary({
    destination: "Fort Kochi",
    startDate: "2026-12-20",
    endDate: "2026-12-20",
    pace: "packed",
    maxPlaces: 8,
    dayStart: "09:00",
    dayEnd: "19:00",
  });
  const day = trip.days[0];
  const extra = fakePlace({ duration: 240, lat: 9.972, lng: 76.248 });
  const assessment = assessAddition({ day, place: extra, opts: { pace: "packed", dayStart: "09:00", endLimit: day.endLimit } });
  assert.equal(assessment.fit, false);
  assert.equal(assessment.overloaded, true);
  assert.ok(assessment.reason && assessment.reason.length > 10);
  assert.ok(assessment.suggestions.length > 0, "expected a replace/move suggestion");
});

check("9. Removing a planned attraction proposes a same-zone replacement", () => {
  const trip = generateItinerary({
    destination: "Fort Kochi",
    startDate: "2026-12-20",
    endDate: "2026-12-20",
    pace: "relaxed",
    dayStart: "09:00",
    dayEnd: "19:00",
  });
  const day = trip.days[0];
  const visit = day.stops.find((s) => !s.isMeal && !s.isRest);
  assert.ok(visit, "expected a planned attraction");
  const pool = [
    ...trip.days[0].stops,
    fakePlace({ name: "Substitute Gallery", category: "Museum", duration: 40, lat: 9.9673, lng: 76.243 }),
    fakePlace({ name: "Substitute Church", category: "Heritage", duration: 35, lat: 9.9665, lng: 76.2415 }),
  ];
  const replacement = findReplacement({
    day,
    removedStopId: visit.id,
    pool,
    opts: { pace: "relaxed", dayStart: "09:00", endLimit: day.endLimit },
  });
  assert.ok(replacement.place, replacement.reason);
  assert.match(replacement.reason, /same-zone substitute/);
});

check("10. A restaurant between two attractions is rescheduled, not counted as a major", () => {
  const a = fakePlace({ category: "Museum", duration: 60 });
  const food = fakePlace({ category: "Food", duration: 45 });
  const b = fakePlace({ category: "Heritage", duration: 35 });
  const result = rescheduleStops([a, food, b], { dayStart: "09:00", endLimit: "19:00", pace: "balanced" });
  assert.equal(result.stops.length, 3);
  for (let i = 1; i < result.stops.length; i += 1) {
    assert.ok(result.stops[i].arrivalMins >= result.stops[i - 1].departureMins - 1);
  }
  assert.equal(classifyStop(food), "food");
  assert.equal(result.capacity.majorCount, 1);
});

check("11. A hotel outside the day's zone produces a transfer warning", () => {
  const trip = generateItinerary({
    destination: "Fort Kochi",
    startDate: "2026-12-20",
    endDate: "2026-12-20",
    hotelId: "fort-kochi-canal-bungalow",
    pace: "balanced",
  });
  const warnings = trip.days[0].validation.warnings.join(" | ");
  assert.match(warnings, /your stay is in/);
});

check("12. An attraction with unknown opening hours is planned with a warning", () => {
  const trip = generateItinerary({
    destination: "Fort Kochi",
    startDate: "2026-12-20",
    endDate: "2026-12-20",
    pace: "balanced",
  });
  const warnings = trip.days[0].validation.warnings.join(" | ");
  assert.match(warnings, /Opening hours unverified/);
});

check("13. Several similar nearby categories are capped to avoid duplicates", () => {
  const seed = { id: "kochi-princess", name: "Princess Street", lat: 9.9668, lng: 76.243, category: "Neighbourhood", destination: "Fort Kochi" };
  const rows = discoverNearby(seed, { maxRadiusM: 2500, limit: 12 });
  const counts = new Map();
  for (const row of rows) {
    // Food cards are diversified by type/cuisine rather than one broad "Food" bucket.
    const key =
      row.kind === "food"
        ? `food:${row.foodTypes?.[0] || row.cuisine?.[0] || "meal"}`.toLowerCase()
        : String(row.category).toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
  }
  assert.ok([...counts.values()].every((n) => n <= 2), `category counts ${JSON.stringify([...counts])}`);
});

check("14. Switching relaxed → packed increases major attractions", () => {
  const pool = majorPool(10, 55);
  const relaxed = planDay({ zone: ZONE, pool, startPoint: START, opts: { dayStart: 480, endLimit: 1200, pace: "relaxed" } });
  const packed = planDay({ zone: ZONE, pool, startPoint: START, opts: { dayStart: 480, endLimit: 1200, pace: "packed" } });
  assert.ok(packed.majorCount > relaxed.majorCount, `${packed.majorCount} vs ${relaxed.majorCount}`);
  assert.ok(packed.capacity.maxFeasibleMajor >= relaxed.capacity.maxFeasibleMajor);
});

console.log("\n=== FORT KOCHI CAPACITY REPORT ===\n");
for (const pace of ["relaxed", "balanced", "packed"]) {
  const trip = generateItinerary({
    destination: "Fort Kochi",
    startDate: "2026-12-20",
    endDate: "2026-12-20",
    hotelId: "fort-kochi-princess-stay",
    interests: ["architecture", "photography", "museums"],
    pace,
    dayStart: "09:00",
    dayEnd: "19:00",
  });
  const day = trip.days[0];
  const cap = day.capacity;
  const majorStops = day.stops.filter((s) => !s.isMeal && !s.isRest);
  console.log(
    `${cap.paceLabel}: ${cap.majorCount} major + ${cap.shortCount} short · capacity probe ${cap.maxFeasibleMajor} · status ${cap.status} · free ${cap.freeMins} min`,
  );
  console.log(`  planned: ${majorStops.map((s) => `${s.name} (${s.tier})`).join(", ") || "none"}`);
  console.log(`  nearby under ${majorStops[0]?.name || "first stop"}: ${(majorStops[0]?.nearby || []).map((n) => `${n.name} ${n.distanceM}m`).join(", ") || "none"}`);
  console.log(`  excluded: ${day.excluded.length}`);
}

console.log(`\n${failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`}\n`);
process.exit(failures === 0 ? 0 : 1);
