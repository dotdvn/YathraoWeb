import { useEffect, useState } from "react";
import { BedDouble, ExternalLink, Loader2, MapPin, Star } from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import DemoNote from "../ui/DemoNote";
import PriceStatus from "./PriceStatus";
import { Amenity } from "./amenities";
import TravelMap from "../map/TravelMap";
import { inr, plural } from "../../lib/format";
import { apiGet } from "../../lib/api";

const when = (iso) => {
  if (!iso) return "";
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  if (mins < 60 * 24) return `${Math.round(mins / 60)} h ago`;
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export default function StayDetail({ stay, nights, open, onClose, onSelect }) {
  const [around, setAround] = useState(null);
  const [aroundState, setAroundState] = useState("idle");
  const [aroundError, setAroundError] = useState("");

  useEffect(() => {
    setAround(null);
    setAroundState("idle");
    setAroundError("");
  }, [stay?.id]);

  if (!stay) return null;

  const perNight = stay.pricePerNight;
  const total = perNight && nights > 0 ? perNight * nights : null;
  const offers = stay.offers || [];

  const loadAround = () => {
    if (aroundState === "loading") return;
    setAroundState("loading");
    setAroundError("");
    apiGet(`/accommodations/${stay.id}/around`)
      .then((data) => {
        setAround(data);
        setAroundState("ready");
      })
      .catch((err) => {
        setAroundState("error");
        setAroundError(err.message || "Could not load places around this stay.");
      });
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={stay.name}
      description={`${stay.type} · ${stay.location || "Location not published"}`}
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <PriceStatus status={stay.priceStatus} />
              {perNight ? (
                <p className="text-[11px] text-muted">
                  {inr(perNight)} a night
                  {nights > 0 ? ` × ${nights} ${plural(nights, "night")}` : ""}
                </p>
              ) : (
                <p className="text-[11px] text-muted">No published rate</p>
              )}
            </div>
            {total ? (
              <p className="text-[17px] font-extrabold text-forest">
                {inr(total)} total
                <span className="ml-1.5 text-[11px] font-medium text-muted">for the whole stay</span>
              </p>
            ) : (
              <p className="text-[12.5px] font-semibold text-muted">
                {perNight ? "Choose dates to see the full stay cost" : "Ask the property for a rate"}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {stay.bookingUrl && (
              <Button variant="secondary" size="sm" href={stay.bookingUrl} target="_blank" rel="noreferrer">
                Property site <ExternalLink size={12} />
              </Button>
            )}
            <Button onClick={() => onSelect(stay)}>Use this stay in my trip</Button>
          </div>
        </div>
      }
    >
      {stay.image ? (
        <img
          src={stay.image}
          alt={stay.imageAlt || stay.name}
          className="aspect-[16/9] w-full rounded-[8px] border border-line object-cover"
        />
      ) : (
        <div className="flex aspect-[16/6] w-full flex-col items-center justify-center gap-2 rounded-[8px] border border-line bg-cream/60 text-muted">
          <BedDouble size={26} strokeWidth={1.3} />
          <p className="text-[11.5px]">No photograph is published for this property.</p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-muted">
        {stay.rating ? (
          <span className="flex items-center gap-1 font-semibold text-ink">
            <Star size={12} className="fill-gold text-gold" /> {Number(stay.rating).toFixed(1)}
            <span className="font-normal text-muted">
              ({stay.reviews ? `${stay.reviews.toLocaleString("en-IN")} reviews` : "rating source only"})
            </span>
          </span>
        ) : (
          <span>No rating published</span>
        )}
        {stay.address && (
          <span className="flex items-center gap-1">
            <MapPin size={12} /> {stay.address}
          </span>
        )}
        <span>{stay.distanceKm} km from the centre</span>
      </div>

      {stay.isCurated && (
        <DemoNote className="mt-4">
          {stay.priceNote ||
            "Curated sample property. The rate is an editorial estimate, not a live or bookable offer."}
        </DemoNote>
      )}

      <div className="mt-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="label mb-0">Prices and providers</h3>
          <p className="text-[10px] text-muted">
            {offers.some((o) => o.fetchedAt) ? `Updated ${when(offers.find((o) => o.fetchedAt)?.fetchedAt)}` : "No provider data"}
          </p>
        </div>

        {offers.length ? (
          <ul className="mt-2 divide-y divide-line rounded-[8px] border border-line">
            {offers.map((offer, index) => (
              <li key={`${offer.provider}-${index}`} className="flex flex-wrap items-center justify-between gap-2 p-2.5">
                <div className="min-w-0">
                  <p className="flex items-center gap-2 text-[12px] font-bold text-ink">
                    {offer.providerLabel || offer.provider}
                    <PriceStatus status={offer.priceStatus} />
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {offer.roomType ? `${offer.roomType} · ` : ""}
                    {offer.availability === "available"
                      ? "Available"
                      : offer.availability === "unavailable"
                        ? "Unavailable"
                        : "Availability unconfirmed"}
                    {offer.cancellationPolicy ? ` · ${offer.cancellationPolicy}` : ""}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[13px] font-extrabold text-forest">
                    {offer.total != null ? inr(offer.total) : "—"}
                  </p>
                  <p className="text-[10px] text-muted">
                    {offer.perNight != null ? `${inr(offer.perNight)}/night` : "no nightly rate"}
                    {offer.taxes != null ? ` · ${inr(offer.taxes)} tax` : ""}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-2 rounded-[8px] border border-line bg-cream/50 p-3">
            <p className="text-[12px] font-semibold text-ink">
              {stay.isCurated ? "Curated estimate only" : "No live offers for these dates"}
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              {stay.isCurated
                ? "This sample property has an editorial estimate and no booking integration, so it is not part of a price comparison."
                : "No hotel provider is connected, and OpenStreetMap does not publish rates. Connect Amadeus (or Booking.com / Expedia with partner access) to compare real offers here."}
            </p>
            {stay.bookingUrl && (
              <a
                href={stay.bookingUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-forest hover:underline"
              >
                Check the property's own site <ExternalLink size={11} />
              </a>
            )}
          </div>
        )}
      </div>

      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="label mb-0">Explore around this stay</h3>
          <Button size="xs" variant="secondary" onClick={loadAround} disabled={aroundState === "loading"}>
            {aroundState === "loading" ? <Loader2 size={12} className="animate-spin" /> : null}
            {aroundState === "ready" ? "Refresh nearby" : "Show what is nearby"}
          </Button>
        </div>

        {aroundState === "error" && (
          <p className="mt-2 text-[11.5px] font-medium text-[#a4471f]" role="alert">
            {aroundError}
          </p>
        )}

        {aroundState === "ready" && around && (
          <div className="mt-3">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                { label: "Attractions < 1 km", value: around.counts.attractions1km },
                { label: "Attractions < 3 km", value: around.counts.attractions3km },
                { label: "Food < 1 km", value: around.counts.restaurants1km },
                { label: "Transport < 1 km", value: around.counts.transport1km },
              ].map((stat) => (
                <div key={stat.label} className="rounded-[8px] border border-line bg-cream/50 px-2.5 py-2">
                  <p className="text-[9.5px] tracking-[0.06em] text-muted uppercase">{stat.label}</p>
                  <p className="text-[15px] font-extrabold text-ink">{stat.value ?? "—"}</p>
                </div>
              ))}
            </div>

            <div className="mt-2 rounded-[8px] border border-line bg-surface p-3">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-[11.5px] font-bold text-ink">Convenience score</p>
                <p className="text-[14px] font-extrabold text-forest">{around.score}/100</p>
              </div>
              <ul className="mt-1.5 space-y-1">
                {around.breakdown?.map((row) => (
                  <li key={row.key} className="flex items-center justify-between gap-2 text-[10.5px] text-muted">
                    <span>
                      {row.label}: <span className="font-semibold text-ink">{row.measured}</span>
                    </span>
                    <span>
                      {row.points}/{row.max}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[10px] leading-relaxed text-muted">{around.method}</p>
            </div>

            <div className="mt-2">
              <TravelMap
                points={(around.places || []).slice(0, 40).map((p) => ({
                  id: p.id,
                  name: p.name,
                  category: p.category,
                  lat: p.lat,
                  lng: p.lng,
                  distanceM: p.distanceM,
                }))}
                centre={{ lat: Number(stay.lat), lng: Number(stay.lng) }}
                height="260px"
                emptyLabel="No nearby places came back from OpenStreetMap"
              />
              <p className="mt-1 text-[9.5px] text-muted">
                Places within 5 km · OpenStreetMap contributors (ODbL)
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5">
        <h3 className="label">What is included</h3>
        <div className="flex flex-wrap gap-2">
          {stay.amenities.length ? (
            stay.amenities.map((a) => <Amenity key={a} name={a} />)
          ) : (
            <p className="text-[11.5px] text-muted">The source does not list amenities for this property.</p>
          )}
        </div>
      </div>

      <div className="mt-5 grid gap-2 rounded-[8px] border border-line bg-cream/50 p-3 text-[12px] text-muted sm:grid-cols-2">
        <p>
          <span className="font-semibold text-ink">Check-in</span> from 1:00 pm
        </p>
        <p>
          <span className="font-semibold text-ink">Check-out</span> by 11:00 am
        </p>
        <p>
          <span className="font-semibold text-ink">Cancellation</span>{" "}
          {offers.find((o) => o.cancellationPolicy)?.cancellationPolicy || "Ask the provider"}
        </p>
        <p>
          <span className="font-semibold text-ink">Taxes</span>{" "}
          {offers.some((o) => o.taxes != null) ? "Shown per offer" : "Not published"}
        </p>
      </div>
    </Modal>
  );
}
