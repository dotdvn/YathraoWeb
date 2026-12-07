/**
 * Canonical place categories. The slug is stored on places and used by both
 * providers, the map layer toggles and the client filters. `color` is only a
 * hint; the client owns presentation.
 */
export const CATEGORIES = [
  { slug: "attraction", label: "Attractions", color: "#214c3b", kind: "place" },
  { slug: "museum", label: "Museums", color: "#4a6c8c", kind: "place" },
  { slug: "historic", label: "Historic sites", color: "#8a6a3f", kind: "place" },
  { slug: "temple", label: "Temples", color: "#b8632f", kind: "place" },
  { slug: "church", label: "Churches", color: "#7b5a72", kind: "place" },
  { slug: "mosque", label: "Mosques", color: "#2f6f5e", kind: "place" },
  { slug: "beach", label: "Beaches", color: "#c9a227", kind: "place" },
  { slug: "park", label: "Parks & gardens", color: "#5d8a4a", kind: "place" },
  { slug: "viewpoint", label: "Viewpoints", color: "#b05a5a", kind: "place" },
  { slug: "market", label: "Markets & shopping", color: "#a06a2c", kind: "place" },
  { slug: "pharmacy", label: "Pharmacies", color: "#a4471f", kind: "service" },
  { slug: "hospital", label: "Hospitals & clinics", color: "#8c3b3b", kind: "service" },
  { slug: "atm", label: "ATMs & banks", color: "#4a6c8c", kind: "service" },
  { slug: "convenience", label: "Convenience stores", color: "#6b7a4a", kind: "service" },
  { slug: "restaurant", label: "Restaurants", color: "#d88b62", kind: "place" },
  { slug: "cafe", label: "Cafés", color: "#9a7b4f", kind: "place" },
  { slug: "hotel", label: "Hotels", color: "#214c3b", kind: "accommodation" },
  { slug: "guesthouse", label: "Guest houses", color: "#516b57", kind: "accommodation" },
  { slug: "hostel", label: "Hostels", color: "#78977d", kind: "accommodation" },
  { slug: "station", label: "Railway stations", color: "#3c4a5a", kind: "transport" },
  { slug: "bus_station", label: "Bus stations", color: "#556070", kind: "transport" },
  { slug: "airport", label: "Airports", color: "#6b6f7a", kind: "transport" },
  { slug: "metro", label: "Metro stations", color: "#4f5d75", kind: "transport" },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug);
const bySlug = new Map(CATEGORIES.map((c) => [c.slug, c]));

export const categoryLabel = (slug) => bySlug.get(slug)?.label || "Place";

/** Map an OpenStreetMap element to one of our categories, or null. */
export function osmCategory(tags = {}) {
  const tourism = tags.tourism;
  const amenity = tags.amenity;
  const religion = tags.religion;
  const shop = tags.shop;

  if (tourism === "museum") return "museum";
  if (tourism === "viewpoint") return "viewpoint";
  if (tourism === "hotel") return "hotel";
  if (tourism === "guest_house" || tourism === "bed_and_breakfast" || tourism === "chalet")
    return "guesthouse";
  if (tourism === "hostel" || tourism === "alpine_hut") return "hostel";
  if (tourism === "apartment" || tourism === "resort") return "hotel";
  if (tourism === "attraction" || tourism === "zoo" || tourism === "theme_park" || tourism === "artwork")
    return "attraction";

  if (tags.aeroway === "aerodrome" || tags.aeroway === "terminal") return "airport";
  if (tags.railway === "station" || tags.railway === "halt") return "station";
  if (tags.railway === "subway_entrance" || tags.station === "subway") return "metro";
  if (amenity === "bus_station") return "bus_station";

  if (amenity === "restaurant" || amenity === "fast_food" || amenity === "food_court")
    return "restaurant";
  if (amenity === "cafe" || amenity === "ice_cream") return "cafe";
  if (amenity === "pharmacy" || amenity === "chemist") return "pharmacy";
  if (amenity === "hospital" || amenity === "clinic" || amenity === "doctors") return "hospital";
  if (amenity === "atm" || amenity === "bank" || amenity === "bureau_de_change") return "atm";
  if (amenity === "marketplace" || shop) {
    if (["convenience", "supermarket", "greengrocer", "general", "department_store"].includes(shop))
      return "convenience";
    return "market";
  }
  if (amenity === "place_of_worship") {
    if (religion === "christian") return "church";
    if (religion === "muslim") return "mosque";
    if (religion === "hindu" || religion === "sikh" || religion === "jain" || religion === "buddhist")
      return "temple";
    return "temple";
  }

  if (tags.natural === "beach") return "beach";
  if (tags.leisure === "park" || tags.leisure === "garden" || tags.leisure === "nature_reserve")
    return "park";
  if (tags.historic) return "historic";
  return null;
}

export const isAccommodationCategory = (slug) => bySlug.get(slug)?.kind === "accommodation";

/** OSM wallets of tags that count as an amenity for filtering. */
export function osmAmenities(tags = {}) {
  const out = new Set();
  if (/yes|wlan|wifi/.test(String(tags.internet_access || ""))) out.add("wifi");
  if (tags["internet_access:fee"] === "no") out.add("free_wifi");
  if (tags.parking === "yes" || tags["parking:availability"] === "yes") out.add("parking");
  if (tags.air_conditioning === "yes") out.add("ac");
  if (tags["rooms:air_conditioning"] === "yes") out.add("ac");
  if (tags.swimming_pool === "yes" || tags.leisure === "swimming_pool") out.add("pool");
  if (tags.breakfast === "yes" || tags["breakfast:type"]) out.add("breakfast");
  if (tags["toilets:access"] === "yes" || tags["bathroom"] === "yes") out.add("attached_bathroom");
  if (tags.smoking === "no") out.add("non_smoking");
  if (tags.wheelchair === "yes") out.add("accessible");
  if (tags.pets_allowed === "yes") out.add("pets");
  if (tags.family_friendly === "yes") out.add("family");
  return [...out];
}
