/** Trip budget engine. All money is handled in minor units (paise). */
export const EXPENSE_CATEGORIES = [
  { slug: "accommodation", label: "Accommodation", cadence: "per_night" },
  { slug: "train", label: "Train tickets", cadence: "total" },
  { slug: "bus", label: "Bus tickets", cadence: "total" },
  { slug: "flight", label: "Flights", cadence: "total" },
  { slug: "other_transport", label: "Other transport", cadence: "total" },
  { slug: "local_transport", label: "Local transport", cadence: "per_day" },
  { slug: "food", label: "Food", cadence: "per_person_per_day" },
  { slug: "attractions", label: "Attraction entry", cadence: "per_person" },
  { slug: "other", label: "Other", cadence: "total" },
];

export const DEFAULT_INPUTS = {
  accommodationPerNight: 3200,
  trainTotal: 0,
  busTotal: 0,
  flightTotal: 0,
  otherTransportTotal: 0,
  foodPerPersonPerDay: 750,
  attractionsPerPerson: 900,
  localPerDay: 350,
  otherTotal: 2500,
};

const CATEGORY_TO_INPUT = {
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

export function inputsToRows(inputs) {
  return EXPENSE_CATEGORIES.map((c) => ({
    category: c.slug,
    label: c.label,
    cadence: c.cadence,
    amountMinor: Math.max(0, Math.round(Number(inputs[CATEGORY_TO_INPUT[c.slug]] || 0) * 100)),
  }));
}

export function rowsToInputs(rows) {
  const inputs = { ...DEFAULT_INPUTS };
  for (const row of rows) {
    const key = CATEGORY_TO_INPUT[row.category];
    if (key) inputs[key] = Math.round(Number(row.amount_minor) || 0) / 100;
  }
  return inputs;
}

export function calculateBudget(inputs, { nights = 0, travellers = 1 } = {}) {
  const days = Math.max(1, Number(nights) + 1);
  const people = Math.max(1, Number(travellers) || 1);
  const n = Math.max(0, Number(nights) || 0);
  const v = (k) => Math.max(0, Number(inputs?.[k]) || 0);

  const lines = {
    accommodation: v("accommodationPerNight") * n,
    train: v("trainTotal"),
    bus: v("busTotal"),
    flight: v("flightTotal"),
    otherTransport: v("otherTransportTotal"),
    local: v("localPerDay") * days,
    food: v("foodPerPersonPerDay") * people * days,
    attractions: v("attractionsPerPerson") * people,
    other: v("otherTotal"),
  };
  const transport = lines.train + lines.bus + lines.flight + lines.otherTransport + lines.local;
  const total = Object.values(lines).reduce((a, b) => a + b, 0);
  return {
    lines,
    transport,
    totalMinor: Math.round(total * 100),
    total,
    perPerson: total / people,
    perPersonMinor: Math.round((total / people) * 100),
    perDay: total / days,
    perDayMinor: Math.round((total / days) * 100),
    days,
    nights: n,
    travellers: people,
  };
}
