/**
 * Engine acceptance test — Fort Kochi / Mattancherry, 2 days.
 * Run with: node test_engine.mjs
 */
import assert from "node:assert/strict";
import { generateItinerary, validateItinerary } from "./src/lib/itineraryEngine.js";

const result = generateItinerary({
  destination: "Fort Kochi",
  startDate: "2026-12-20",
  endDate: "2026-12-21",
  hotelId: "fort-kochi-princess-stay",
  travellers: 2,
  budget: 50000,
  interests: ["architecture", "photography", "museums", "heritage", "cafes"],
  pace: "balanced",
  dietary: "vegetarian",
  dayStart: "09:00",
  dayEnd: "19:00",
  arrivalStation: "Ernakulam Junction",
  departureStation: "Ernakulam Town",
  departureTime: "18:45",
  maxPlaces: 6,
});

let failures = 0;
const check = (label, fn) => {
  try {
    fn();
    console.log(`  ok   ${label}`);
  } catch (err) {
    failures += 1;
    console.log(`  FAIL ${label}`);
    console.log(`       ${err.message}`);
  }
};

console.log("\n=== FORT KOCHI 2-DAY ACCEPTANCE ===\n");
for (const day of result.days) {
  const visits = day.stops.filter((s) => !s.isMeal);
  const meals = day.stops.filter((s) => s.isMeal).map((s) => s.mealType);
  console.log(`Day ${day.index + 1} · ${day.zoneName} · ${day.summary}`);
  day.stops.forEach((s) => {
    console.log(
      `  ${s.time}–${String(Math.floor(s.departureMins / 60)).padStart(2, "0")}:${String(
        s.departureMins % 60,
      ).padStart(2, "0")}  ${s.isMeal ? `[${s.mealType}] ` : ""}${s.name}`,
    );
  });
  console.log(`  meals: ${meals.join(", ") || "none"}`);
  console.log(`  errors: ${day.validation.errors.length}, warnings: ${day.validation.warnings.length}\n`);
}

console.log("Trip validation:", result.validation.errors.length, "errors,");
console.log(" ", result.validation.warnings.length, "warnings,", result.validation.suggestions.length, "suggestions");
result.validation.warnings.slice(0, 6).forEach((w) => console.log("  •", w));

console.log("\n=== ASSERTIONS ===\n");
check("two days generated", () => assert.equal(result.days.length, 2));
check("day 1 is Fort Kochi", () => assert.equal(result.days[0].zoneId, "fort-kochi"));
check("day 2 is Mattancherry", () => assert.equal(result.days[1].zoneId, "mattancherry"));
check("no zone mixing", () => {
  for (const day of result.days) {
    for (const stop of day.stops) {
      assert.equal(stop.zoneId, day.zoneId, `${stop.name} crossed zones`);
    }
  }
});
check("both days have attractions", () => {
  for (const day of result.days) {
    assert.ok(day.stops.filter((s) => !s.isMeal).length >= 2, `Day ${day.index + 1} too thin`);
  }
});
check("lunch on both days", () => {
  for (const day of result.days) {
    assert.ok(day.stops.some((s) => s.isMeal && s.mealType === "lunch"), `Day ${day.index + 1} has no lunch`);
  }
});
check("times are ordered", () => {
  for (const day of result.days) {
    for (let i = 1; i < day.stops.length; i += 1) {
      assert.ok(day.stops[i].arrivalMins >= day.stops[i - 1].departureMins - 1);
    }
  }
});
check("every attraction has coordinates", () => {
  for (const day of result.days) {
    for (const stop of day.stops.filter((s) => !s.isMeal)) {
      assert.equal(typeof stop.lat, "number");
      assert.equal(typeof stop.lng, "number");
    }
  }
});
check("departure day respects the cutoff", () => {
  const last = result.days[1].stops[result.days[1].stops.length - 1];
  assert.ok(last.departureMins <= 18 * 60 + 45 - 60);
});
check("no hard validation errors", () => {
  assert.deepEqual(result.validation.errors, [], result.validation.errors.join("; "));
});
check("dietary preference recorded", () => assert.equal(result.dietary, "vegetarian"));

const legacy = validateItinerary(result.days, 50000, "Ernakulam Town", 2);
check("validateItinerary is callable", () => assert.ok(legacy && Array.isArray(legacy.errors)));

console.log(`\n${failures === 0 ? "ALL CHECKS PASSED" : `${failures} CHECK(S) FAILED`}\n`);
process.exit(failures === 0 ? 0 : 1);
