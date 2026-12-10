/** Shared helpers for hotel providers. */

export const hotelPropertyType = (typeRaw) => {
  const t = String(typeRaw || "").toLowerCase();
  if (t.includes("hotel") || t === "hotel") return "hotel";
  if (t.includes("vacation") || t.includes("rental") || t.includes("apartment") || t.includes("resort")) return "apartment";
  if (t.includes("guest") || t.includes("bed_and_breakfast")) return "guesthouse";
  if (t.includes("hostel")) return "hostel";
  return "hotel";
};

/** Map a provider amenity string to a Yathrao label, or null. */
export const amenityLabel = (raw) => {
  if (!raw) return null;
  const a = String(raw).toLowerCase();
  const map = {
    "air conditioning": "AC",
    wifi: "Wi-Fi",
    "free wifi": "Wi-Fi",
    pool: "Swimming pool",
    "swimming pool": "Swimming pool",
    kitchen: "Kitchen",
    parking: "Parking",
    "free parking": "Parking",
    breakfast: "Breakfast",
    pet: "Pets welcome",
    "pets allowed": "Pets welcome",
    "family friendly": "Family friendly",
    "family": "Family friendly",
    accessible: "Step-free access",
    "step-free": "Step-free access",
    smoke: "Non-smoking",
    "non-smoking": "Non-smoking",
    "fitness": "Gym",
    gym: "Gym",
    spa: "Spa",
  };
  return map[a] || null;
};
