/**
 * Extra planning metadata that the base attraction records do not carry.
 *
 * Nothing here invents verified facts: opening hours are explicitly marked
 * `unverified` and the engine only enforces them when a record is marked
 * `verified`. Dietary tags come from the curated summaries already in the
 * repo and are also marked unverified.
 */

/** Interest keywords per place, on top of name / category / summary matching. */
export const interestTags = {
  "kochi-nets": ["photography", "heritage", "local-culture", "landmark"],
  "kochi-st-francis": ["architecture", "heritage", "photography"],
  "kochi-princess": ["architecture", "photography", "local-culture", "shopping", "cafes"],
  "kochi-beach": ["photography", "outdoors", "local-culture"],
  "kochi-kathakali": ["culture", "heritage", "local-culture"],
  "kochi-fort": ["heritage", "architecture"],
  "sikh-temple": ["religious", "heritage", "local-culture"],
  "kochi-jew-town": ["heritage", "architecture", "museums", "local-culture", "shopping"],
  "kochi-mattancherry": ["museums", "heritage", "architecture"],
  "indian-naval-museum": ["museums", "heritage"],
  "folklore-museum": ["museums", "local-culture", "heritage"],
  "jain-temple": ["religious", "architecture", "heritage"],
  "cafe-princess": ["cafes", "local-culture"],
  "cafe-swagat": ["cafes"],
  "cafe-nath": ["cafes"],
  "bakery-fort": ["cafes"],
  "street-food": ["local-culture", "cafes"],
};

/**
 * Opening hours. `status: "unverified"` means: do not block the schedule,
 * but tell the traveller to confirm. Only `status: "verified"` records are
 * enforced as hard constraints by the engine.
 */
export const openingHours = {
  "kochi-mattancherry": { status: "unverified", note: "Palace timings change — confirm before travelling." },
  "kochi-jew-town": { status: "unverified", note: "Synagogue visiting hours are restricted on some days." },
  "indian-naval-museum": { status: "unverified", note: "Museum hours and closure days are not live in this build." },
  "folklore-museum": { status: "unverified", note: "Museum hours are not live in this build." },
  "kochi-kathakali": { status: "unverified", note: "Make-up demo usually from 5pm; book a seat earlier in the day." },
  "jain-temple": { status: "unverified", note: "Temple hours and entry rules are not live in this build." },
  "sikh-temple": { status: "unverified", note: "Temple hours are not live in this build." },
  "kochi-st-francis": { status: "unverified", note: "Church hours are not live in this build." },
};

/** Food metadata used for meal scheduling. Suitability is curated, not verified. */
export const foodMeta = {
  "cafe-princess": {
    dietary: ["vegetarian"],
    mealTypes: ["breakfast", "lunch", "snack", "dinner"],
    dietaryStatus: "unverified",
  },
  "cafe-swagat": {
    dietary: ["vegetarian"],
    mealTypes: ["lunch", "dinner"],
    dietaryStatus: "unverified",
  },
  "cafe-nath": {
    dietary: ["vegetarian"],
    mealTypes: ["breakfast", "lunch", "snack"],
    dietaryStatus: "unverified",
  },
  "bakery-fort": {
    dietary: ["vegetarian"],
    mealTypes: ["breakfast", "snack"],
    dietaryStatus: "unverified",
  },
  "street-food": {
    dietary: [],
    mealTypes: ["snack"],
    dietaryStatus: "unverified",
  },
};
