import { Accessibility, Coffee, CookingPot, Car, CigaretteOff, PawPrint, ShowerHead, Snowflake, Users, Waves, Wifi } from "lucide-react";

export const amenityIcons = {
  AC: Snowflake,
  "Attached bathroom": ShowerHead,
  "Wi-Fi": Wifi,
  "Family friendly": Users,
  Breakfast: Coffee,
  Parking: Car,
  Kitchen: CookingPot,
  "Swimming pool": Waves,
  "Pets welcome": PawPrint,
  "Step-free access": Accessibility,
  "Non-smoking": CigaretteOff,
};

/** API amenity slugs -> the labels the cards already use. */
export const AMENITY_LABELS = {
  ac: "AC",
  attached_bathroom: "Attached bathroom",
  wifi: "Wi-Fi",
  free_wifi: "Wi-Fi",
  family: "Family friendly",
  breakfast: "Breakfast",
  parking: "Parking",
  kitchen: "Kitchen",
  pool: "Swimming pool",
  pets: "Pets welcome",
  accessible: "Step-free access",
  non_smoking: "Non-smoking",
  rooms_air_conditioning: "AC",
};

export const amenityLabel = (slug) => AMENITY_LABELS[slug] || String(slug || "").replace(/_/g, " ");

export function Amenity({ name, subtle = false }) {
  const Icon = amenityIcons[name] || Wifi;
  return (
    <span
      className={
        subtle
          ? "inline-flex items-center gap-1.5 text-[11.5px] text-muted"
          : "inline-flex items-center gap-1.5 rounded-full border border-line bg-cream/60 px-2.5 py-1 text-[11px] font-medium text-ink/80"
      }
    >
      <Icon size={12} strokeWidth={1.8} className="text-sage" />
      {name}
    </span>
  );
}
