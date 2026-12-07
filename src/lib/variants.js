/**
 * Itinerary variants: three real plans produced by the same engine the planner
 * uses. Nothing is mocked — each variant is generated from the traveller's own
 * dates, stay, budget and food choices, then measured from its own stops.
 */
import { generateItinerary, rescheduleStops } from "./itineraryEngine";
import { summarizePlan } from "./tripIntel";

export const VARIANT_PACES = [
  {
    id: "relaxed",
    pace: "relaxed",
    label: "Relaxed",
    tone: "sage",
    description: "Fewer major stops, longer visits and real breaks.",
  },
  {
    id: "balanced",
    pace: "balanced",
    label: "Balanced",
    tone: "forest",
    description: "The everyday plan: efficient routes with room to breathe.",
  },
  {
    id: "explorer",
    pace: "packed",
    label: "Explorer",
    tone: "terra",
    description: "More places, shorter visits and earlier starts.",
  },
];

function preservedFoodFor(trip) {
  return trip.days.flatMap((day, dayIndex) =>
    (day.stops || [])
      .filter((stop) => stop.selectedByUser && (stop.placeType === "food" || stop.isMeal || stop.mealType))
      .map((stop) => ({
        dayIndex,
        mealSlot: stop.mealType || "lunch",
        place: {
          id: stop.attractionId || stop.id,
          name: stop.name,
          category: stop.category,
          lat: stop.lat,
          lng: stop.lng,
          fee: stop.fee,
          visitMins: stop.duration,
          cuisine: stop.cuisine,
          diet: stop.diet,
          priceRange: stop.priceRange,
          foodTypes: stop.foodTypes,
          destination: stop.destination,
          why: "You selected this food stop earlier.",
        },
      })),
  );
}

/** Merge pinned stops back into a generated day, keeping their original order. */
function mergePinned(trip, generatedDays, pace) {
  const pinnedByDay = trip.days.map((day) => (day.stops || []).filter((stop) => stop.pinned));
  return generatedDays.map((day, index) => {
    const generated = (day.stops || []).map((stop) => ({ ...stop }));
    const pinned = (pinnedByDay[index] || []).filter(
      (stop) =>
        !generated.some(
          (row) => row.name === stop.name || (row.attractionId && row.attractionId === stop.attractionId),
        ),
    );
    const merged = [...generated, ...pinned];
    const rescheduled = pinned.length
      ? rescheduleStops(merged, {
          dayStart: "09:00",
          endLimit: day.endLimit || "19:00",
          pace,
          startPoint: null,
        })
      : null;
    return {
      id: day.id,
      date: day.date,
      zoneId: day.zoneId,
      zoneName: day.zoneName,
      endLimit: day.endLimit,
      pace: day.pace,
      capacity: rescheduled?.capacity ? { ...day.capacity, ...rescheduled.capacity } : day.capacity,
      optionalNearby: day.optionalNearby,
      excluded: day.excluded,
      preservedFood: day.preservedFood,
      stops: rescheduled ? rescheduled.stops : generated,
    };
  });
}

/**
 * Build all three variants. `interests` and `maxPlaces` mirror the planner so
 * the comparison reflects what the traveller would actually get.
 */
export function buildVariants(trip, { interests = [], maxPlaces = null } = {}) {
  const destination =
    trip.destination ||
    trip.days.flatMap((day) => day.stops).find((stop) => stop.destination)?.destination ||
    "Fort Kochi";
  const preservedFood = preservedFoodFor(trip);

  return VARIANT_PACES.map((variant) => {
    const result = generateItinerary({
      destination,
      startDate: trip.startDate,
      endDate: trip.endDate,
      hotelId: trip.stay?.id || null,
      travellers: trip.travellers,
      budget: trip.budget,
      interests: interests.length ? interests : undefined,
      pace: variant.pace,
      stay: trip.stay || null,
      preservedFood,
      maxPlaces: maxPlaces > 0 ? maxPlaces : undefined,
    });
    const days = mergePinned(trip, result.days, variant.pace);
    const metrics = summarizePlan(days, {
      travellers: trip.travellers,
      expenses: trip.expenses,
    });
    const keptFood = result.days.reduce((sum, day) => sum + (day.preservedFood?.applied?.length || 0), 0);
    return {
      ...variant,
      days,
      metrics,
      destination: result.destination,
      keptFood,
      capacity: result.days.map((day) => day.capacity),
      warnings: result.days.flatMap((day, index) =>
        (day.validation?.warnings || []).map((warning) => ({ day: index + 1, warning })),
      ).slice(0, 4),
    };
  });
}
