/** Illustrative daily costs for Indian trips. Editable by the traveller. */
export const budgetDefaults = {
  accommodationPerNight: 3200,
  nights: 3,
  trainTotal: 0,
  busTotal: 0,
  flightTotal: 0,
  otherTransportTotal: 4200,
  foodPerPersonPerDay: 700,
  attractionsPerPerson: 900,
  localPerDay: 350,
  otherTotal: 2000,
  travellers: 2,
  totalBudget: 45000,
};

export const budgetCategories = [
  {
    key: "accommodation",
    label: "Accommodation",
    hint: "Room rate × nights, split across the group",
    tone: "forest",
  },
  { key: "transport", label: "Transport", hint: "Trains, buses and flights for the whole group", tone: "sage" },
  { key: "food", label: "Food", hint: "Per person, per day", tone: "terra" },
  { key: "attractions", label: "Attractions", hint: "Entry tickets per person", tone: "gold" },
  { key: "local", label: "Local travel", hint: "Autos, metro, ferries, per day", tone: "muted" },
  { key: "other", label: "Other", hint: "Shopping, tips, buffer", tone: "line" },
];

export function calculateBudget(input) {
  const nights = Math.max(0, Number(input.nights) || 0);
  const travellers = Math.max(1, Number(input.travellers) || 1);
  const days = nights + 1;

  const train = Number(input.trainTotal) || 0;
  const bus = Number(input.busTotal) || 0;
  const flight = Number(input.flightTotal) || 0;
  const otherTransport = Number(input.otherTransportTotal) || 0;

  const lines = {
    accommodation: (Number(input.accommodationPerNight) || 0) * nights,
    train,
    bus,
    flight,
    otherTransport,
    transport: train + bus + flight + otherTransport,
    food: (Number(input.foodPerPersonPerDay) || 0) * travellers * days,
    attractions: (Number(input.attractionsPerPerson) || 0) * travellers,
    local: (Number(input.localPerDay) || 0) * days,
    other: Number(input.otherTotal) || 0,
  };

  const total = Object.values(lines).reduce((a, b) => a + b, 0);
  const perPerson = total / travellers;
  const daily = total / Math.max(1, days);
  const remaining = (Number(input.totalBudget) || 0) - total;

  return {
    lines,
    total,
    perPerson,
    daily,
    days,
    remaining,
    perPersonPerDay: perPerson / Math.max(1, days),
    shares: Object.fromEntries(
      Object.entries(lines).map(([key, value]) => [key, total ? value / total : 0]),
    ),
  };
}
