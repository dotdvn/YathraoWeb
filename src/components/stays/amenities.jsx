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
  air_conditioning: "AC",
  rooms_air_conditioning: "AC",
  attached_bathroom: "Attached bathroom",
  wifi: "Wi-Fi",
  free_wifi: "Wi-Fi",
  free_wi_fi: "Wi-Fi",
  family: "Family friendly",
  kid_friendly: "Family friendly",
  breakfast: "Breakfast",
  free_breakfast: "Breakfast",
  parking: "Parking",
  free_parking: "Parking",
  kitchen: "Kitchen",
  kitchen_in_some_rooms: "Kitchen in some rooms",
  pool: "Swimming pool",
  swimming_pool: "Swimming pool",
  pets: "Pets welcome",
  pet_friendly: "Pets welcome",
  accessible: "Step-free access",
  non_smoking: "Non-smoking",
  restaurant: "Restaurant",
  room_service: "Room service",
  front_desk: "Front desk",
  airport_shuttle: "Airport shuttle",
  local_shuttle: "Local shuttle",
  transfer: "Airport transfer",
  full_service_laundry: "Laundry",
  gym: "Gym",
  fitness: "Gym",
  spa: "Spa",
  bar: "Bar",
};

const titleCase = (text) =>
  text
    .split(" ")
    .map((word) => (word ? word.charAt(0).toUpperCase() + word.slice(1) : word))
    .join(" ");

export const amenityLabel = (slug) =>
  AMENITY_LABELS[slug] || titleCase(String(slug || "").replace(/_/g, " "));

export function Amenity({ name, subtle = false }) {
  const Icon = amenityIcons[name] || Wifi;
  return (
    <span
      className={
        subtle
          ? "inline-flex items-center gap-1.5 text-[11.5px] text-muted"
          : "inline-flex items-center gap-1.5 rounded-full border border-line bg-ground/60 px-2.5 py-1 text-[11px] font-medium text-ink/80"
      }
    >
      <Icon size={12} strokeWidth={1.8} className="text-sage" />
      {name}
    </span>
  );
}
