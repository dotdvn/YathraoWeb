import { useEffect, useMemo, useState } from "react";
import {
  BedDouble,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Info,
  Loader2,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import DemoNote from "../ui/DemoNote";
import PriceStatus from "./PriceStatus";
import { Amenity } from "./amenities";
import TravelMap from "../map/TravelMap";
import { inr, plural } from "../../lib/format";
import { apiGet } from "../../lib/api";
import { toStayDetail } from "./stayView";
import cx from "../../lib/cx";

const ageLabel = (seconds) => {
  if (seconds == null) return null;
  if (seconds < 60) return "just now";
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
};

const nightsBetween = (a, b) => {
  if (!a || !b) return 0;
  const n = Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000);
  return n > 0 ? n : 0;
};

const SORTS = [
  { value: "total", label: "Lowest total" },
  { value: "nightly", label: "Lowest per night" },
  { value: "cancellation", label: "Free cancellation first" },
];

export default function StayDetail({ stay, query = {}, open, onClose, onSelect }) {
  const [detail, setDetail] = useState(null);
  const [state, setState] = useState("idle");
  const [error, setError] = useState("");
  const [sort, setSort] = useState("total");
  const [photo, setPhoto] = useState(0);
  const [around, setAround] = useState(null);
  const [aroundState, setAroundState] = useState("idle");
  const [aroundError, setAroundError] = useState("");

  const { destination, checkIn, checkOut, adults, children, rooms } = query;

  useEffect(() => {
    setDetail(null);
    setError("");
    setPhoto(0);
    setAround(null);
    setAroundState("idle");
    setAroundError("");
    if (!open || !stay?.id) {
      setState("idle");
      return undefined;
    }
    const controller = new AbortController();
    setState("loading");
    apiGet(
      `/accommodations/${stay.id}`,
      {
        destination: destination || undefined,
        checkIn: checkIn || undefined,
        checkOut: checkOut || undefined,
        adults,
        children,
        rooms,
      },
      controller.signal,
    )
      .then((data) => {
        if (!data?.accommodation) throw new Error("That stay could not be loaded.");
        setDetail(toStayDetail(data.accommodation, stay));
        setState("ready");
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "We could not load this stay just now.");
        setState("error");
      });
    return () => controller.abort();
  }, [open, stay?.id, destination, checkIn, checkOut, adults, children, rooms]);

  const view = detail || stay;
  const nights = nightsBetween(checkIn, checkOut) || 0;
  const images = useMemo(() => {
    const list = view?.images?.length ? view.images : [];
    return list.map((img) => (typeof img === "string" ? { url: img, alt: view?.name } : img));
  }, [view?.images, view?.name]);

  const offers = useMemo(() => (view?.offers || []).filter((o) => o), [view?.offers]);

  const sortedOffers = useMemo(() => {
    const rank = { live: 0, cached: 1, estimated: 2, unavailable: 3 };
    return [...offers].sort((a, b) => {
      if (sort === "nightly") {
        return (a.pricePerNight ?? Infinity) - (b.pricePerNight ?? Infinity);
      }
      if (sort === "cancellation") {
        const fc = (b.freeCancellation === true ? 1 : 0) - (a.freeCancellation === true ? 1 : 0);
        if (fc) return fc;
      }
      const at = a.total ?? Infinity;
      const bt = b.total ?? Infinity;
      if (at !== bt) return at - bt;
      return (rank[a.priceStatus] ?? 9) - (rank[b.priceStatus] ?? 9);
    });
  }, [offers, sort]);

  const cheapestTotal = useMemo(() => {
    const totals = offers.filter((o) => o.total != null).map((o) => o.total);
    return totals.length ? Math.min(...totals) : null;
  }, [offers]);

  const providerCount = useMemo(
    () => new Set(offers.map((o) => o.providerLabel || o.provider)).size,
    [offers],
  );

  // Extra places to check, so a property without a live offer still has links.
  const placeQuery = [view?.name, view?.address || view?.location, view?.city]
    .filter(Boolean)
    .join(", ");
  const mapsUrl = placeQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(placeQuery)}`
    : null;
  const hotelsUrl = placeQuery
    ? `https://www.google.com/travel/search?q=${encodeURIComponent(placeQuery)}&curr=INR`
    : null;
  const moreLinks = [
    view?.bookingUrl ? { url: view.bookingUrl, label: "Property site" } : null,
    hotelsUrl ? { url: hotelsUrl, label: "Google Hotels" } : null,
    mapsUrl ? { url: mapsUrl, label: "Google Maps" } : null,
  ].filter(Boolean);

  if (!stay) return null;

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

  const fetchedAge = view?.cache?.ageSeconds ?? null;
  const unavailable = state === "ready" && offers.length === 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={view?.name || "Stay details"}
      description={
        [view?.category || view?.type, view?.address || view?.location].filter(Boolean).join(" · ") ||
        "Property details"
      }
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {cheapestTotal != null ? (
              <>
                <p className="text-[10.5px] font-semibold tracking-[0.06em] text-muted uppercase">
                  Lowest total for this stay
                </p>
                <p className="text-[18px] leading-tight font-extrabold text-forest">
                  {inr(cheapestTotal)}
                  <span className="ml-1.5 text-[11px] font-medium text-muted">
                    {nights ? `for ${nights} ${plural(nights, "night")}` : "whole stay"}
                  </span>
                </p>
              </>
            ) : (
              <p className="text-[12.5px] font-semibold text-muted">
                {state === "loading" ? "Checking provider prices…" : "No published price yet"}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {view?.bookingUrl && (
              <Button
                variant="secondary"
                size="sm"
                href={view.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Property site <ExternalLink size={12} />
              </Button>
            )}
            <Button onClick={() => onSelect(view)}>Use this stay in my trip</Button>
          </div>
        </div>
      }
    >
      {/* Gallery */}
      <div className="relative h-[210px] overflow-hidden rounded-[10px] border border-line bg-shell sm:h-[320px]">
        {images.length ? (
          <img
            src={images[Math.min(photo, images.length - 1)]?.url}
            alt={images[Math.min(photo, images.length - 1)]?.alt || view.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-muted">
            <BedDouble size={26} strokeWidth={1.3} />
            <p className="text-[11.5px]">No photograph is published for this property.</p>
          </div>
        )}
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => setPhoto((p) => (p - 1 + images.length) % images.length)}
              aria-label="Previous photo"
              className="absolute top-1/2 left-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ground/90 text-ink shadow-soft hover:bg-ground"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              onClick={() => setPhoto((p) => (p + 1) % images.length)}
              aria-label="Next photo"
              className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-ground/90 text-ink shadow-soft hover:bg-ground"
            >
              <ChevronRight size={16} />
            </button>
            <span className="absolute right-2 bottom-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] font-semibold text-cream">
              {photo + 1} / {images.length}
            </span>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
          {images.slice(0, 8).map((img, index) => (
            <button
              key={`${img.url}-${index}`}
              type="button"
              onClick={() => setPhoto(index)}
              aria-label={`Show photo ${index + 1}`}
              aria-pressed={photo === index}
              className={cx(
                "h-14 w-20 shrink-0 overflow-hidden rounded-[6px] border-2",
                photo === index ? "border-forest" : "border-transparent opacity-80 hover:opacity-100",
              )}
            >
              <img src={img.thumb || img.url} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Facts */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[12px] text-muted">
        {view?.rating ? (
          <span className="flex items-center gap-1 font-semibold text-ink">
            <Star size={12} className="fill-gold text-gold" /> {Number(view.rating).toFixed(1)}
            <span className="font-normal text-muted">
              ({view.reviews ? `${view.reviews.toLocaleString("en-IN")} reviews` : "rating only"})
            </span>
          </span>
        ) : (
          <span>No rating published</span>
        )}
        {view?.category && <span>{view.category}</span>}
        {view?.distanceKm != null && <span>{view.distanceKm} km from the centre</span>}
        {view?.address && (
          <span className="flex items-center gap-1">
            <MapPin size={12} /> {view.address}
          </span>
        )}
      </div>

      {view?.description && (
        <p className="mt-3 text-[12.5px] leading-relaxed text-ink/85">{view.description}</p>
      )}

      <div className="mt-3 grid gap-2 rounded-[8px] border border-line bg-ground/50 px-3 py-2.5 text-[11.5px] text-muted sm:grid-cols-3">
        <p>
          <span className="font-semibold text-ink">Check-in</span>{" "}
          {checkIn ? new Date(`${checkIn}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "—"}
        </p>
        <p>
          <span className="font-semibold text-ink">Check-out</span>{" "}
          {checkOut ? new Date(`${checkOut}T12:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "—"}
        </p>
        <p>
          <span className="font-semibold text-ink">Stay</span> {nights || "—"}{" "}
          {nights ? plural(nights, "night") : ""} · {adults ?? 2}{" "}
          {plural(Number(adults ?? 2), "adult")}
          {Number(children) > 0 ? `, ${children} ${plural(Number(children), "child", "children")}` : ""}{" "}
          · {rooms ?? 1} {plural(Number(rooms ?? 1), "room")}
        </p>
      </div>

      {view?.isCurated && (
        <DemoNote className="mt-3">
          {view.priceNote ||
            "Curated sample property. The rate is an editorial estimate, not a live or bookable offer."}
        </DemoNote>
      )}

      {/* Price comparison */}
      <section className="mt-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-[14px] font-bold text-ink">Compare booking sites</h3>
            <p className="mt-0.5 text-[11px] text-muted">
              {state === "loading"
                ? "Asking Google Hotels for every offer on these dates…"
                : offers.length
                  ? `${offers.length} ${plural(offers.length, "offer")} from ${providerCount} ${plural(providerCount, "site")} · same dates and guests`
                  : "No offers for these dates"}
            </p>
          </div>
          {offers.length > 1 && (
            <div className="flex items-center gap-1.5">
              <label htmlFor="offer-sort" className="text-[10.5px] font-semibold text-muted">
                Sort
              </label>
              <select
                id="offer-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="input input-sm w-auto py-1.5"
              >
                {SORTS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {moreLinks.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-semibold tracking-[0.06em] text-muted uppercase">
              More links
            </span>
            {moreLinks.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-full border border-line bg-ground/60 px-2.5 py-1 text-[10.5px] font-semibold text-forest hover:border-sage hover:underline"
              >
                {link.label} <ExternalLink size={10} />
              </a>
            ))}
          </div>
        )}

        {state === "loading" && (
          <div className="mt-3 flex items-center gap-2 rounded-[8px] border border-line bg-ground/40 px-3 py-6 text-[12px] text-muted">
            <Loader2 size={14} className="animate-spin" /> Loading live offers…
          </div>
        )}

        {state === "error" && (
          <div className="mt-3 rounded-[8px] border border-terra/30 bg-terra-soft/50 px-3 py-2.5" role="alert">
            <p className="text-[12px] font-semibold text-terra-strong">Live offers could not load</p>
            <p className="mt-0.5 text-[11.5px] text-muted">{error}</p>
          </div>
        )}

        {state === "ready" && view?.detailsError && offers.length > 0 && (
          <p className="mt-2 rounded-[8px] border border-terra/25 bg-terra-soft/40 px-3 py-2 text-[11px] text-terra-strong">
            Live prices could not refresh ({view.detailsError.message}). The offers below were saved
            from an earlier search — confirm on the provider site.
          </p>
        )}

        {state === "ready" && view?.cache?.hit && fetchedAge != null && (
          <p className="mt-2 text-[10.5px] text-muted">
            Prices from the Yathrao cache, fetched {ageLabel(fetchedAge)}
            {view.cache.stale ? " — the provider did not answer just now, so this copy may be older." : ". Open the provider to confirm."}
          </p>
        )}

        {sortedOffers.length > 0 && (
          <ul className="mt-3 space-y-2">
            {sortedOffers.map((offer, index) => {
              const isCheapest = offer.total != null && offer.total === cheapestTotal;
              const label = offer.providerLabel || offer.provider;
              const cancelled =
                offer.freeCancellation === true
                  ? offer.cancellationUntil
                    ? `Free cancellation until ${offer.cancellationUntil}`
                    : "Free cancellation"
                  : offer.freeCancellation === false
                    ? "Non-refundable"
                    : "Cancellation terms not published";
              return (
                <li
                  key={`${label}-${offer.deepLink || index}`}
                  className={cx(
                    "rounded-[10px] border p-3 transition-colors",
                    isCheapest
                      ? "border-sage/60 bg-sage-soft/25"
                      : "border-line bg-surface hover:border-sage/40",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {offer.logo ? (
                        <img
                          src={offer.logo}
                          alt=""
                          loading="lazy"
                          className="h-7 w-7 shrink-0 rounded-[6px] border border-line bg-ground object-contain p-0.5"
                        />
                      ) : (
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-line bg-ground text-[10px] font-bold text-muted">
                          {String(label).slice(0, 1)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="flex flex-wrap items-center gap-1.5 text-[12.5px] font-bold text-ink">
                          {label}
                          {isCheapest && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-forest px-1.5 py-0.5 text-[9px] font-bold tracking-[0.05em] text-cream uppercase">
                              <Check size={9} /> Lowest total
                            </span>
                          )}
                          <PriceStatus status={offer.priceStatus} />
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10.5px] text-muted">
                          <span className="inline-flex items-center gap-1">
                            <ShieldCheck size={10} className={offer.freeCancellation ? "text-forest" : "text-muted"} />
                            {cancelled}
                          </span>
                          {offer.roomType ? <span>· {offer.roomType}</span> : null}
                          {offer.numGuests ? <span>· priced for {offer.numGuests} guests</span> : null}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 sm:gap-4">
                      <div className="text-right">
                        <p className="text-[15px] leading-tight font-extrabold text-forest">
                          {offer.total != null ? inr(offer.total) : "—"}
                        </p>
                        <p className="text-[10px] text-muted">
                          {offer.total != null ? "total" : "no total"}
                          {offer.pricePerNight != null
                            ? ` · ${offer.perNightDerived ? "≈ " : ""}${inr(offer.pricePerNight)}/night`
                            : ""}
                          {offer.taxes != null ? ` · ${inr(offer.taxes)} tax` : ""}
                        </p>
                      </div>
                      {offer.deepLink ? (
                        <Button
                          size="sm"
                          variant={isCheapest ? "primary" : "secondary"}
                          href={offer.deepLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Book ${view.name} on ${label} in a new tab`}
                        >
                          Book <ExternalLink size={11} />
                        </Button>
                      ) : (
                        <span className="text-[10px] text-muted">No link</span>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {unavailable && (
          <div className="mt-3 rounded-[8px] border border-line bg-ground/50 p-3">
            <p className="text-[12px] font-semibold text-ink">
              {view?.isCurated ? "Curated estimate only" : "No booking offers for these dates"}
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              {view?.isCurated
                ? "This sample property has an editorial estimate and no booking integration, so it is not part of a price comparison."
                : "Google Hotels returned no priced offer for this property on these dates. Try other dates, or check the property's own site. Yathrao does not invent a price."}
            </p>
            {view?.bookingUrl && (
              <a
                href={view.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-forest hover:underline"
              >
                Check the property's own site <ExternalLink size={11} />
              </a>
            )}
          </div>
        )}

        <div className="mt-2 rounded-[8px] border border-line bg-ground/40 px-3 py-2">
          <p className="flex items-start gap-1.5 text-[10.5px] leading-relaxed text-muted">
            <Info size={11} className="mt-0.5 shrink-0" />
            <span>
              Totals cover the same dates and guests. Room type, board and taxes are shown only
              when the provider states them — missing details are not filled in. Yathrao compares
              offers; the booking is completed with the provider.
            </span>
          </p>
          {offers.some((o) => o.taxes == null) && (
            <p className="mt-1 text-[10.5px] text-muted">
              Taxes and fees: not published for {offers.filter((o) => o.taxes == null).length} of{" "}
              {offers.length} offers, so compare with care.
            </p>
          )}
        </div>
      </section>

      {/* Amenities */}
      <section className="mt-5">
        <h3 className="text-[14px] font-bold text-ink">What this place offers</h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {view?.amenities?.length ? (
            view.amenities.map((a) => <Amenity key={a} name={a} />)
          ) : (
            <p className="text-[11.5px] text-muted">
              The source does not list amenities for this property.
            </p>
          )}
        </div>
      </section>

      {/* Times */}
      <div className="mt-4 grid gap-2 rounded-[8px] border border-line bg-ground/50 p-3 text-[12px] text-muted sm:grid-cols-3">
        <p>
          <span className="font-semibold text-ink">Check-in time</span>{" "}
          {view?.checkInTime || "Not published — ask the property"}
        </p>
        <p>
          <span className="font-semibold text-ink">Check-out time</span>{" "}
          {view?.checkOutTime || "Not published — ask the property"}
        </p>
        <p>
          <span className="font-semibold text-ink">Taxes</span>{" "}
          {offers.some((o) => o.taxes != null) ? "Shown per offer" : "Not published"}
        </p>
      </div>

      {/* Nearby */}
      {view?.nearby?.length ? (
        <section className="mt-5">
          <h3 className="text-[14px] font-bold text-ink">Nearby attractions</h3>
          <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
            {view.nearby.map((place) => (
              <li
                key={place.name}
                className="flex items-start gap-2 rounded-[8px] border border-line bg-surface px-2.5 py-2"
              >
                {place.thumbnail ? (
                  <img
                    src={place.thumbnail}
                    alt=""
                    loading="lazy"
                    className="h-10 w-10 shrink-0 rounded-[5px] object-cover"
                  />
                ) : null}
                <div className="min-w-0">
                  <p className="truncate text-[11.5px] font-semibold text-ink">{place.name}</p>
                  <p className="text-[10px] text-muted">
                    {place.transportations?.length
                      ? place.transportations
                          .map((t) => [t.duration, t.type].filter(Boolean).join(" "))
                          .join(" · ")
                      : "Travel time not published"}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {/* Map + place intelligence */}
      <section className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[14px] font-bold text-ink">Where it is</h3>
          <Button
            size="xs"
            variant="secondary"
            onClick={loadAround}
            disabled={aroundState === "loading"}
          >
            {aroundState === "loading" ? <Loader2 size={12} className="animate-spin" /> : null}
            {aroundState === "ready" ? "Refresh places" : "Show places nearby"}
          </Button>
        </div>

        {aroundState === "error" && (
          <p className="mt-2 text-[11.5px] font-medium text-[#a4471f]" role="alert">
            {aroundError}
          </p>
        )}

        {view?.lat != null && view?.lng != null ? (
          <div className="mt-2">
            <TravelMap
              points={[
                {
                  id: view.id,
                  name: view.name,
                  category: "hotel",
                  lat: Number(view.lat),
                  lng: Number(view.lng),
                },
                ...(around?.places || []).slice(0, 40).map((p) => ({
                  id: p.id,
                  name: p.name,
                  category: p.category,
                  lat: p.lat,
                  lng: p.lng,
                  distanceM: p.distanceM,
                })),
              ]}
              centre={{ lat: Number(view.lat), lng: Number(view.lng) }}
              selectedId={view.id}
              height="260px"
              emptyLabel="No map position published"
            />
            <p className="mt-1 text-[9.5px] text-muted">
              Places within 5 km · OpenStreetMap contributors (ODbL)
            </p>
          </div>
        ) : (
          <p className="mt-2 text-[11.5px] text-muted">No coordinates are published for this stay.</p>
        )}

        {aroundState === "ready" && around && (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Attractions < 1 km", value: around.counts.attractions1km },
                { label: "Attractions < 3 km", value: around.counts.attractions3km },
                { label: "Food < 1 km", value: around.counts.restaurants1km },
                { label: "Transport < 1 km", value: around.counts.transport1km },
              ].map((stat) => (
                <div key={stat.label} className="rounded-[8px] border border-line bg-ground/50 px-2.5 py-2">
                  <p className="text-[9px] tracking-[0.06em] text-muted uppercase">{stat.label}</p>
                  <p className="text-[15px] font-extrabold text-ink">{stat.value ?? "—"}</p>
                </div>
              ))}
            </div>
            <div className="rounded-[8px] border border-line bg-surface p-3">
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
              <p className="mt-1.5 text-[9.5px] leading-relaxed text-muted">{around.method}</p>
            </div>
          </div>
        )}
      </section>

      <p className="mt-4 text-[10px] text-muted">
        Hotel data and rates via SerpApi (Google Hotels). Prices change; the provider's page is the
        source of truth.
      </p>
    </Modal>
  );
}
