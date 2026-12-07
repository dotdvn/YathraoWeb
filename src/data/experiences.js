/**
 * Curated experiences built around places already in the repo.
 *
 * Nothing here invents a vendor, a live price or a timetable. Each experience
 * points at a real attraction id so the planner and the map can use its exact
 * coordinates, and its price is explicitly a planning estimate.
 */
export const experiences = [
  {
    id: "exp-kathakali",
    title: "An evening of Kathakali",
    destination: "Fort Kochi",
    attractionId: "kochi-kathakali",
    category: "Performance",
    durationMins: 90,
    priceFrom: 400,
    priceStatus: "estimated",
    image: "/images/story-palace.jpg",
    imageAlt: "A dimly lit heritage hall prepared for a performance",
    summary:
      "Make-up from late afternoon, drums before the curtain. Book a seat earlier in the day rather than turning up at the door.",
    tags: ["Culture", "Heritage", "Evening"],
  },
  {
    id: "exp-heritage-walk",
    title: "Colonial streets on foot",
    destination: "Fort Kochi",
    attractionId: "kochi-princess",
    category: "Walk",
    durationMins: 120,
    priceFrom: 0,
    priceStatus: "estimated",
    image: "/images/street-kochi.jpg",
    imageAlt: "A quiet colonial street with whitewashed walls in Fort Kochi",
    summary:
      "Princess Street, St Francis and the lanes between them. Start before nine to have the light and the quiet.",
    tags: ["Architecture", "Photography", "Morning"],
  },
  {
    id: "exp-fishing-nets",
    title: "Sunset at the Chinese fishing nets",
    destination: "Fort Kochi",
    attractionId: "kochi-nets",
    category: "Viewpoint",
    durationMins: 45,
    priceFrom: 0,
    priceStatus: "estimated",
    image: "/images/nets-sunset.jpg",
    imageAlt: "Chinese fishing nets silhouetted against a Kochi sunset",
    summary:
      "The nets are worked through the late afternoon. Stay for the light, and walk back along the beach rather than taking an auto.",
    tags: ["Photography", "Sunset", "Free"],
  },
  {
    id: "exp-spice-walk",
    title: "Jew Town and the spice lanes",
    destination: "Fort Kochi",
    attractionId: "kochi-jew-town",
    category: "Market",
    durationMins: 75,
    priceFrom: 0,
    priceStatus: "estimated",
    image: "/images/area-mattancherry.jpg",
    imageAlt: "A narrow spice-trading lane in Mattancherry",
    summary:
      "Go early for the synagogue queue, then wander the spice warehouses behind it. Most shops close on Fridays.",
    tags: ["Heritage", "Shopping", "Food"],
  },
  {
    id: "exp-palace",
    title: "Murals at the Dutch Palace",
    destination: "Fort Kochi",
    attractionId: "kochi-mattancherry",
    category: "Museum",
    durationMins: 60,
    priceFrom: 5,
    priceStatus: "estimated",
    image: "/images/story-palace.jpg",
    imageAlt: "Ochre walls and wooden shutters of a heritage palace",
    summary:
      "The Ramayana murals are the reason to come. Palace timings change, so confirm before crossing the harbour.",
    tags: ["Museums", "Heritage", "Indoor"],
  },
  {
    id: "exp-tea",
    title: "A morning in the tea terraces",
    destination: "Munnar",
    attractionId: null,
    category: "Nature",
    durationMins: 180,
    priceFrom: 0,
    priceStatus: "estimated",
    image: "/images/dest-munnar.jpg",
    imageAlt: "Terraced tea gardens disappearing into mist",
    summary:
      "Walk the estate roads before the tour buses arrive. The mist usually clears by ten and returns after three.",
    tags: ["Nature", "Walking", "Morning"],
  },
  {
    id: "exp-backwater",
    title: "A slow backwater crossing",
    destination: "Alappuzha",
    attractionId: null,
    category: "Water",
    durationMins: 180,
    priceFrom: 0,
    priceStatus: "estimated",
    image: "/images/story-backwater.jpg",
    imageAlt: "A canoe moving through palm-lined backwater channels",
    summary:
      "The public ferry is the honest way to see the backwaters. Private houseboats are priced per night, not per seat.",
    tags: ["Backwaters", "Slow travel", "Photography"],
  },
  {
    id: "exp-cliff",
    title: "The cliff walk at Varkala",
    destination: "Varkala",
    attractionId: null,
    category: "Beach",
    durationMins: 90,
    priceFrom: 0,
    priceStatus: "estimated",
    image: "/images/dest-varkala.jpg",
    imageAlt: "Palms leaning over the red laterite cliff at Varkala",
    summary:
      "Walk north to south before the cliff cafés open, then swim at Papanasam and climb back for breakfast.",
    tags: ["Beach", "Sunrise", "Walking"],
  },
];

export const experienceById = (id) => experiences.find((item) => item.id === id) || null;

export const experiencesFor = (destination) =>
  experiences.filter((item) => item.destination === destination);
