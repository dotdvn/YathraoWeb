import { amenityLabel } from "./amenities";

/** API accommodation -> the view model the stay cards expect. */
export function toStayView(a) {
  return {
    id: a.id,
    name: a.name,
    type: a.type || "Stay",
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
    pricePerNight: a.price?.perNight ?? null,
    priceStatus: a.price?.status || "unavailable",
    priceNote: a.isCurated ? "curated estimate" : null,
    offers: a.offers || [],
    isCurated: Boolean(a.isCurated),
    bookingUrl: a.bookingUrl,
    totalForStay: a.price?.total ?? null,
  };
}
