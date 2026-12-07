/**
 * Acceptance checks for selectable cafés, restaurants and nearby stays.
 * Fort Kochi / Mattancherry is the reference trip.
 * Run with: node test_food.mjs
 */
import assert from "node:assert/strict";
import {
  DISCOVERY_RADII,
  applyFoodSelection,
  discoverNearbyFood,
  generateItinerary,
  reapplyFoodSelections,
  rescheduleStops,
  staysNearby,
} from "./src/lib/itineraryEngine.js";
import { foodDetails, foodPreferenceMatch } from "./src/data/foodDetails.js";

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

const base = generateItinerary({
  destination: "Fort Kochi",
  startDate: "2026-12-10",
  endDate: "2026-12-11",
  hotelId: "princess-street",
  pace: "balanced",
});
const day = base.days[0];
const attraction = day.stops.find((stop) => !stop.isMeal && !stop.isRest);
const zone = { id: day.zoneId, name: day.zoneName, destination: "Fort Kochi" };

const food = discoverNearbyFood(attraction, {
  zone,
  destination: "Fort Kochi",
  maxRadiusM: DISCOVERY_RADII.extendedWalk,
  limit: 6,
});

console.log("\nDiscovery");
check("finds cafés and restaurants near a Fort Kochi attraction", () => {
  assert.ok(food.length > 0, "no curated food discovered");
  assert.ok(food.every((row) => row.kind === "food"));
  assert.ok(food.every((row) => row.distanceM <= DISCOVERY_RADII.extendedWalk));
  assert.ok(food.every((row) => row.walkMins > 0));
  assert.ok(food.every((row) => Array.isArray(row.cuisine)));
  assert.ok(food.length >= 3, `expected a range of alternatives, got ${food.length}`);
});

check("each card carries distance, walking time and an honest status", () => {
  for (const row of food) {
    assert.equal(typeof row.distanceM, "number");
    assert.equal(typeof row.openStatus, "string");
    assert.ok(row.why);
    assert.ok(row.detailsStatus === "curated" || row.source !== "curated");
  }
});

check("preferences raise matches without hiding the rest", () => {
  const veg = food.find((row) => (row.diet || []).includes("vegetarian"));
  assert.ok(veg, "expected at least one vegetarian curated option");
  const match = foodPreferenceMatch(foodDetails[veg.id], { diet: ["vegetarian"] });
  assert.ok(match.ratio > 0 && match.matches.length > 0);
  assert.equal(food.length, discoverNearbyFood(attraction, {
    zone,
    destination: "Fort Kochi",
    maxRadiusM: DISCOVERY_RADII.extendedWalk,
    limit: 6,
    preferences: { diet: ["vegetarian"] },
  }).length);
});

console.log("\nSelection");
check("nothing is forced into the itinerary before the traveller chooses", () => {
  assert.equal(base.days.flatMap((d) => d.stops).filter((s) => s.selectedByUser).length, 0);
});

const lunch = applyFoodSelection({ day, place: food[0], mealSlot: "lunch", opts: { pace: "balanced" } });
check("selecting a restaurant inserts it into the chosen meal slot", () => {
  assert.equal(lunch.ok, true, lunch.reason);
  const selected = lunch.stops.find((stop) => stop.attractionId === food[0].id);
  assert.ok(selected);
  assert.equal(selected.mealType, "lunch");
  assert.equal(selected.selectedByUser, true);
  assert.equal(selected.selectionStatus, "selected");
  assert.equal(selected.lat, food[0].lat);
  assert.equal(lunch.detourMins >= 0, true);
  assert.equal(typeof lunch.reason, "string");
});

check("selecting another place in the same slot replaces it", () => {
  const replaced = applyFoodSelection({
    day: lunch.day,
    place: food[1],
    mealSlot: "lunch",
    opts: { pace: "balanced" },
  });
  assert.equal(replaced.ok, true, replaced.reason);
  const lunches = replaced.stops.filter(
    (stop) => stop.isMeal && stop.mealType === "lunch" && stop.selectedByUser,
  );
  assert.equal(lunches.length, 1);
  assert.equal(lunches[0].attractionId, food[1].id);
});

check("a food stop keeps the day's neighbourhood zone", () => {
  const foreign = applyFoodSelection({
    day,
    place: {
      id: "blr-food",
      name: "Bengaluru cafe",
      lat: 12.9716,
      lng: 77.5946,
      destination: "Bengaluru",
      category: "Food",
    },
    mealSlot: "lunch",
    opts: { pace: "balanced" },
  });
  assert.equal(foreign.ok, false);
  assert.match(foreign.reason, /zone|neighbourhood/i);
});

check("optional food stop is appended without a meal slot", () => {
  const optional = applyFoodSelection({
    day: lunch.day,
    place: food[food.length - 1],
    mealSlot: "optional",
    opts: { pace: "balanced" },
  });
  assert.equal(optional.ok, true, optional.reason);
  const stop = optional.stops.find((entry) => entry.attractionId === food[food.length - 1].id);
  assert.equal(stop.selectionStatus, "optional");
  assert.equal(stop.mealType, "optional");
});

check("removing a selection reschedules the rest of the day", () => {
  const remaining = lunch.day.stops.filter((stop) => stop.attractionId !== food[0].id);
  const res = rescheduleStops(remaining, { dayStart: "09:00", endLimit: day.endLimit, pace: "balanced" });
  assert.equal(res.stops.length, lunch.day.stops.length - 1);
  assert.ok(res.stops.every((stop) => stop.attractionId !== food[0].id));
});

console.log("\nStays");
const stays = staysNearby(attraction, { destination: "Fort Kochi", limit: 5 });
check("discovers stays near the attraction with real coordinates", () => {
  assert.ok(stays.length > 0);
  assert.ok(stays.every((stay) => stay.lat != null && stay.lng != null));
  assert.ok(stays.every((stay) => stay.distanceM <= 3000));
  assert.ok(stays.every((stay) => typeof stay.walkMins === "number"));
});

check("estimated prices are labelled and availability is never claimed", () => {
  assert.ok(stays.every((stay) => stay.priceStatus));
  assert.ok(stays.some((stay) => stay.priceStatus === "estimated" && /estimate/.test(stay.why)));
});

const chosen = stays.find((stay) => stay.lat !== attraction.lat) || stays[0];
check("choosing a stay recalculates the trip from its actual coordinates", () => {
  const next = generateItinerary({
    destination: "Fort Kochi",
    startDate: "2026-12-10",
    endDate: "2026-12-10",
    stay: { ...chosen, id: chosen.id },
    pace: "balanced",
  });
  assert.equal(next.stay.id, chosen.id);
  assert.equal(next.stay.lat, chosen.lat);
  assert.equal(next.stay.lng, chosen.lng);
  assert.ok(next.days[0].stops.length > 0);
  assert.equal(typeof next.days[0].totals.travelKm, "number");
});

console.log("\nRegeneration");
const preserved = generateItinerary({
  destination: "Fort Kochi",
  startDate: "2026-12-10",
  endDate: "2026-12-10",
  hotelId: "princess-street",
  pace: "balanced",
  preservedFood: [
    {
      dayIndex: 0,
      mealSlot: "lunch",
      place: { ...food[0], destination: "Fort Kochi" },
    },
  ],
});
check("manual food choices survive regeneration", () => {
  const kept = preserved.days[0].stops.find((stop) => stop.attractionId === food[0].id);
  assert.ok(kept, "selected food was lost on regeneration");
  assert.equal(kept.selectedByUser, true);
  assert.equal(preserved.days[0].preservedFood.applied.length, 1);
});

check("an incompatible saved choice is reported, not silently moved", () => {
  const dropped = reapplyFoodSelections({
    day,
    selections: [
      {
        mealSlot: "lunch",
        place: { id: "blr-food", name: "Bengaluru cafe", lat: 12.9716, lng: 77.5946, destination: "Bengaluru" },
      },
    ],
    opts: { pace: "balanced" },
  });
  assert.equal(dropped.applied.length, 0);
  assert.equal(dropped.dropped.length, 1);
  assert.match(dropped.dropped[0].reason, /zone|neighbourhood/i);
});

console.log(
  failures === 0 ? `\nAll checks passed.\n` : `\n${failures} food/stay checks failed.\n`,
);
process.exit(failures === 0 ? 0 : 1);
