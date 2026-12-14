import {
  BedDouble,
  Bike,
  Bus,
  Car,
  Coffee,
  Footprints,
  Landmark,
  Ship,
  ShoppingBag,
  Sparkles,
  Train,
  TrainFront,
  UtensilsCrossed,
} from "lucide-react";

const ICONS = {
  visit: Landmark,
  travel: Car,
  metro: TrainFront,
  bus: Bus,
  train: Train,
  ferry: Ship,
  food: UtensilsCrossed,
  stay: BedDouble,
  shopping: ShoppingBag,
  rest: Coffee,
  custom: Sparkles,
  walk: Footprints,
  bike: Bike,
};

/** One icon per block type. Travel blocks can show their transport mode. */
export default function BlockIcon({ type = "visit", mode = null, size = 14, ...rest }) {
  const key = mode && (type === "travel" || type === "custom") ? mode : type;
  const Icon = ICONS[key] || ICONS[type] || Landmark;
  return <Icon size={size} strokeWidth={1.9} aria-hidden="true" {...rest} />;
}

export function blockIconFor(type, mode) {
  const key = mode && type === "travel" ? mode : type;
  return ICONS[key] || ICONS[type] || ICONS.visit;
}
