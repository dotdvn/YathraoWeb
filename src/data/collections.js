/** Editorial collections. Each one links only to destinations already in the app. */
export const collections = [
  {
    id: "slow-south",
    title: "The slow south",
    kicker: "Nine days, two bases",
    description:
      "Land in Kochi, take the coast road south, and end on the cliff at Varkala. Very little packing and unpacking.",
    image: "/images/dest-varkala.jpg",
    imageAlt: "Palms above the red cliff at Varkala",
    slugs: ["fort-kochi", "varkala"],
    tone: "forest",
  },
  {
    id: "hill-air",
    title: "Hill air",
    kicker: "For a long weekend",
    description:
      "Tea terraces, rain on a tin roof and roads that take longer than the map says. Munnar and Wayanad.",
    image: "/images/dest-munnar.jpg",
    imageAlt: "Mist over tea terraces near Munnar",
    slugs: ["munnar", "wayanad"],
    tone: "sage",
  },
  {
    id: "city-then-sea",
    title: "City, then sea",
    kicker: "Bengaluru to Goa",
    description:
      "A few days of coffee and bookshops, then a flight west for the coast. The easiest first trip in the south.",
    image: "/images/dest-goa.jpg",
    imageAlt: "A green Goan coastline meeting the sea",
    slugs: ["bengaluru", "goa"],
    tone: "terra",
  },
  {
    id: "one-week-kerala",
    title: "One week in Kerala",
    kicker: "The classic loop",
    description:
      "Fort Kochi's heritage streets, the backwaters, then the beach. This is the trip most people mean when they say Kerala.",
    image: "/images/dest-kochi.jpg",
    imageAlt: "Colonial buildings and palms in Fort Kochi",
    slugs: ["fort-kochi", "varkala"],
    tone: "forest",
  },
];

export const collectionById = (id) => collections.find((item) => item.id === id) || null;
