import { amenityLabel } from "./amenities";

/** API accommodation -> the view model the stay cards expect. */
export function toStayView(a) {
  const offers = a.offers || [];
  const providerNames = new Set(
    offers.map((o) => o.sourceLabel || o.providerLabel || o.provider).filter(Boolean),
  );
  return {
    id: a.id,
    name: a.name,
    type: a.type || "Stay",
    category: a.category || null,
    hotelClass: a.hotelClass ?? null,
    providerToken: a.providerToken || null,
    location: a.location,
    address: a.address,
    city: a.city,
    lat: a.lat,
    lng: a.lng,
    distanceKm: a.distanceKm,
    rating: a.rating,
    reviews: a.reviews,
    amenities: [...new Set((a.amenities || []).map(amenityLabel))],
    image: a.images?.[0]?.url || a.images?.[0] || null,
    imageAlt: a.images?.[0]?.alt || a.name,
    images: a.images || [],
    pricePerNight: a.price?.perNight ?? null,
    priceStatus: a.price?.status || "unavailable",
    priceNote: a.isCurated ? "curated estimate" : null,
    offers,
    offerCount: providerNames.size,
    freeCancellation: offers.some((o) => o.freeCancellation === true),
    isCurated: Boolean(a.isCurated),
    bookingUrl: a.bookingUrl,
    totalForStay: a.price?.total ?? null,
    currency: a.price?.currency || "INR",
  };
}

const AMENITY_KEYS = [
  "AC",
  "Attached bathroom",
  "Wi-Fi",
  "Family friendly",
  "Breakfast",
  "Parking",
  "Kitchen",
];

/** Detail payload -> the drawer view model, keeping list data as fallback. */
export function toStayDetail(d, fallback = {}) {
  const offers = d.offers || [];
  const images = (d.images || []).length
    ? d.images
    : fallback.images?.length
      ? fallback.images
      : fallback.image
        ? [{ url: fallback.image, alt: fallback.imageAlt || d.name }]
        : [];

  return {
    ...fallback,
    id: d.id,
    name: d.name || fallback.name,
    category: d.category || fallback.category || null,
    hotelClass: d.hotelClass ?? fallback.hotelClass ?? null,
    description: d.description || null,
    address: d.address || fallback.address || null,
    location: d.address || fallback.location || "",
    lat: d.lat ?? fallback.lat,
    lng: d.lng ?? fallback.lng,
    rating: d.rating ?? fallback.rating,
    reviews: d.reviews ?? fallback.reviews,
    amenities: [...new Set((d.amenities || []).map(amenityLabel))],
    images,
    nearby: d.nearby || [],
    checkInTime: d.checkInTime || null,
    checkOutTime: d.checkOutTime || null,
    offers,
    offersStatus: d.offersStatus || (offers.length ? "live" : "none"),
    offersFetchedAt: d.offersFetchedAt || null,
    detailsError: d.detailsError || null,
    cache: d.cache || null,
    dates: d.dates || null,
    guests: d.guests || null,
    bookingUrl: d.bookingUrl || fallback.bookingUrl || null,
    isCurated: Boolean(d.isCurated),
    priceNote: d.priceNote || fallback.priceNote || null,
    priceStatus: offers.length ? offers[0].priceStatus : fallback.priceStatus,
  };
}

export { AMENITY_KEYS };
