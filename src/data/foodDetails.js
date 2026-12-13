/**
 * Extra, clearly-labelled details for curated food places.
 *
 * Every field here is derived from the curated record already in the repo
 * (name, summary, fee). Nothing is invented: `status: "curated"` means it came
 * from that text, not from a live restaurant feed. Rating, review count,
 * precise price and atmosphere stay absent unless a provider supplies them.
 */
export const foodDetails = {
  "cafe-princess": {
    images: ["/images/area-princess.jpg", "/images/food-kerala.jpg"],
    cuisine: ["Kerala", "Malabar"],
    diet: ["vegetarian"],
    priceRange: "moderate",
    foodTypes: ["full-meals"],
    atmosphere: [],
    status: "curated",
    note: "Cuisine and diet come from the curated summary: “Traditional Malabar food … veg-friendly”.",
  },
  "cafe-swagat": {
    images: ["/images/area-mattancherry.jpg", "/images/food-kerala.jpg"],
    cuisine: ["South Indian", "Chinese"],
    diet: ["vegetarian"],
    priceRange: "moderate",
    foodTypes: ["full-meals"],
    atmosphere: [],
    status: "curated",
    note: "Cuisine and diet come from the curated summary: “Vegetarian restaurant with South Indian thalis and Chinese options”.",
  },
  "cafe-nath": {
    images: ["/images/street-kochi.jpg", "/images/food-kerala.jpg"],
    cuisine: ["South Indian"],
    diet: ["vegetarian"],
    priceRange: "cheap",
    foodTypes: ["snacks"],
    atmosphere: [],
    status: "curated",
    note: "Cuisine and diet come from the curated summary: “Budget vegetarian cafe”.",
  },
  "bakery-fort": {
    images: ["/images/area-princess.jpg", "/images/food-kerala.jpg"],
    cuisine: ["Café"],
    diet: ["vegetarian"],
    priceRange: "cheap",
    foodTypes: ["bakery", "snacks", "desserts"],
    atmosphere: [],
    status: "curated",
    note: "Food types come from the curated summary: “Fresh bakery items, sandwiches and cookies”.",
  },
  "street-food": {
    images: ["/images/street-kochi.jpg", "/images/food-kerala.jpg"],
    cuisine: ["Kerala"],
    diet: [],
    priceRange: "cheap",
    foodTypes: ["snacks"],
    atmosphere: [],
    status: "curated",
    note: "Cuisine and food type come from the curated summary: “Local street food stalls — snacks, bondas and fresh juice”.",
  },
  "blr-food": {
    images: ["/images/food-kerala.jpg"],
    cuisine: ["South Indian"],
    diet: ["vegetarian"],
    priceRange: "cheap",
    foodTypes: ["snacks", "full-meals"],
    atmosphere: [],
    status: "curated",
    note: "Cuisine and diet come from the curated summary: “Dosa, idli and holige”.",
  },
};

export const CUISINE_OPTIONS = [
  "Kerala",
  "South Indian",
  "North Indian",
  "Chinese",
  "Italian",
  "Arabic",
  "Continental",
  "Café",
];

export const DIET_OPTIONS = ["vegetarian", "vegan", "non-vegetarian", "jain-friendly"];
export const BUDGET_OPTIONS = ["cheap", "moderate", "premium"];
export const ATMOSPHERE_OPTIONS = [
  "quiet",
  "aesthetic",
  "heritage",
  "family-friendly",
  "outdoor-seating",
  "casual",
];
export const FOOD_TYPE_OPTIONS = ["full-meals", "snacks", "desserts", "coffee", "bakery"];

export const EMPTY_FOOD_PREFERENCES = {
  cuisine: [],
  diet: [],
  budget: [],
  atmosphere: [],
  foodType: [],
};

export function foodPreferenceCount(preferences) {
  if (!preferences) return 0;
  return Object.values(preferences).reduce((sum, list) => sum + (list?.length || 0), 0);
}

/** How well a food place matches the traveller's optional preferences (0–1). */
export function foodPreferenceMatch(place, preferences) {
  if (!preferences) return { ratio: 0, matches: [] };
  const dimensions = [
    ["cuisine", place.cuisine || []],
    ["diet", place.diet || []],
    ["budget", place.priceRange ? [place.priceRange] : []],
    ["atmosphere", place.atmosphere || []],
    ["foodType", place.foodTypes || []],
  ];
  const matches = [];
  let chosen = 0;
  let hit = 0;
  for (const [key, values] of dimensions) {
    const wanted = preferences[key] || [];
    if (!wanted.length) continue;
    chosen += wanted.length;
    const overlap = wanted.filter((w) => values.includes(w));
    if (overlap.length) {
      hit += overlap.length;
      matches.push(...overlap);
    }
  }
  return { ratio: chosen ? hit / chosen : 0, matches };
}
