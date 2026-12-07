/**
 * Packing and preparation templates. These are starting points only: every item
 * can be edited or removed, and nothing is added to a trip until the traveller
 * chooses a template. No quantities or weather claims are implied.
 */
export const checklistTemplates = [
  {
    id: "general",
    label: "General travel",
    description: "The checklist that suits almost any Indian trip.",
    items: [
      { label: "Photo ID (Aadhaar, passport or driving licence)", category: "Documents" },
      { label: "Booking confirmations saved offline", category: "Documents" },
      { label: "Cash and a working card", category: "Money" },
      { label: "Phone charger and power bank", category: "Tech" },
      { label: "Reusable water bottle", category: "Health" },
      { label: "Basic medicines and plasters", category: "Health" },
      { label: "Sunscreen and a hat", category: "Clothing" },
      { label: "Comfortable walking shoes", category: "Clothing" },
      { label: "A light layer for evenings", category: "Clothing" },
      { label: "Emergency contact written down", category: "Safety" },
    ],
  },
  {
    id: "family",
    label: "Family trip",
    description: "Extra items for travelling with children or elders.",
    items: [
      { label: "Children's ID and age proof", category: "Documents" },
      { label: "Snacks for the journey", category: "Food" },
      { label: "Refillable water bottles for everyone", category: "Health" },
      { label: "Child-friendly sunscreen", category: "Health" },
      { label: "Any prescription medicines", category: "Health" },
      { label: "A small first-aid kit", category: "Health" },
      { label: "Entertainment for travel time", category: "Comfort" },
      { label: "Light jackets for the group", category: "Clothing" },
      { label: "Hotel confirmation with extra-bed request", category: "Documents" },
    ],
  },
  {
    id: "beach",
    label: "Beach trip",
    description: "Sun, salt water and a dry bag.",
    items: [
      { label: "Swimwear", category: "Clothing" },
      { label: "Quick-dry towel", category: "Clothing" },
      { label: "Reef-safe sunscreen", category: "Health" },
      { label: "Sunglasses", category: "Clothing" },
      { label: "Flip-flops or sandals", category: "Clothing" },
      { label: "Dry bag for phone and documents", category: "Tech" },
      { label: "After-sun lotion", category: "Health" },
      { label: "Reusable water bottle", category: "Health" },
    ],
  },
  {
    id: "heritage",
    label: "Heritage trip",
    description: "For temples, palaces, walks and long days on foot.",
    items: [
      { label: "Modest clothing for places of worship", category: "Clothing" },
      { label: "Comfortable walking shoes", category: "Clothing" },
      { label: "Hat and sunglasses", category: "Clothing" },
      { label: "Small day bag", category: "Comfort" },
      { label: "Camera or phone with enough storage", category: "Tech" },
      { label: "Cash for entry tickets", category: "Money" },
      { label: "Reusable water bottle", category: "Health" },
    ],
  },
  {
    id: "weekend",
    label: "Weekend trip",
    description: "Two nights, one small bag.",
    items: [
      { label: "One change of clothes", category: "Clothing" },
      { label: "Toiletries in a small bag", category: "Comfort" },
      { label: "Phone charger", category: "Tech" },
      { label: "Photo ID", category: "Documents" },
      { label: "Booking confirmation", category: "Documents" },
      { label: "Cash and card", category: "Money" },
      { label: "A light layer", category: "Clothing" },
    ],
  },
];

export const checklistTemplateById = (id) =>
  checklistTemplates.find((template) => template.id === id) || null;
