import { useState } from "react";
import { BedDouble, Bookmark, ExternalLink, MapPin, Star } from "lucide-react";
import Button from "../ui/Button";
import CompareButton from "../compare/CompareButton";
import { Amenity } from "./amenities";
import PriceStatus from "./PriceStatus";
import { inr, plural } from "../../lib/format";
import { useProtectedAction } from "../../lib/useProtectedAction";
import cx from "../../lib/cx";

export default function StayCard({
  stay,
  nights,
  onView,
  onSelect,
  onLocate,
  onShortlist,
  shortlisted,
  fit,
  selected,
  hovered = false,
  onHover,
  comparable = false,
  dense = false,
  className,
}) {
  const protect = useProtectedAction();
  // Provider photo links expire. A dead link must not leave a broken image icon.
  const [imageFailed, setImageFailed] = useState(false);
  const perNight = stay.pricePerNight;
  const total = perNight && nights > 0 ? perNight * nights : null;
  const offerCount = stay.offerCount || 0;
  const shownAmenities = dense ? stay.amenities.slice(0, 3) : stay.amenities.slice(0, 4);

  return (
    <article
      id={`stay-${stay.id}`}
      data-selected={selected ? "true" : "false"}
      onMouseEnter={onHover ? () => onHover(stay.id) : undefined}
      onMouseLeave={onHover ? () => onHover(null) : undefined}
      className={cx(
        "group relative grid overflow-hidden rounded-[11px] border bg-surface transition-[border-color,box-shadow,transform] duration-200 focus-within:ring-2 focus-within:ring-forest/30",
        dense ? "grid-cols-[124px_1fr] sm:grid-cols-[160px_1fr]" : "sm:grid-cols-[260px_1fr]",
        selected
          ? "border-forest shadow-soft ring-1 ring-forest/25"
          : hovered
            ? "border-sage shadow-soft"
            : "border-line hover:border-sage hover:shadow-soft",
        className,
      )}
    >
      <div
        className={cx(
          "relative overflow-hidden bg-shell",
          dense ? "h-full min-h-[132px]" : "aspect-[16/10] sm:aspect-auto sm:h-full sm:min-h-[196px]",
        )}
      >
        {stay.image && !imageFailed ? (
          <img
            src={stay.image}
            alt={stay.imageAlt || stay.name}
            loading="lazy"
            decoding="async"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full min-h-[110px] w-full flex-col items-center justify-center gap-1.5 text-muted">
            <BedDouble size={dense ? 17 : 22} strokeWidth={1.4} />
            <span className="px-2 text-center text-[9.5px]">No photo</span>
          </div>
        )}
        <span className="absolute top-2 left-2 z-[2] max-w-[calc(100%-16px)] truncate rounded-full bg-ground/95 px-1.5 py-0.5 text-[8.5px] font-bold tracking-[0.06em] text-ink uppercase">
          {stay.category || stay.type}
        </span>
        <div className="absolute top-2 right-2 z-[2] flex items-center gap-1">
          {comparable && !dense ? (
            <CompareButton kind="hotel" item={stay} compact className="shadow-soft" />
          ) : null}
          {onShortlist ? (
            <button
              type="button"
              onClick={() =>
                protect(
                  {
                    title: "Sign in to save this stay",
                    description:
                      "Create an account to keep your favourite stays and use them while planning trips.",
                  },
                  () => onShortlist(stay),
                )
              }
              aria-pressed={Boolean(shortlisted)}
              aria-label={
                shortlisted ? `Remove ${stay.name} from the shortlist` : `Shortlist ${stay.name}`
              }
              className={cx(
                "relative flex items-center justify-center rounded-full border shadow-soft transition-colors",
                "after:absolute after:-inset-2 after:content-['']",
                dense ? "h-8 w-8" : "h-11 w-11",
                shortlisted
                  ? "border-forest bg-forest text-cream"
                  : "border-line bg-ground/95 text-forest hover:border-sage",
              )}
            >
              <Bookmark size={dense ? 10 : 13} />
            </button>
          ) : null}
        </div>
      </div>

      <div className={cx("flex min-w-0 flex-col", dense ? "p-2.5" : "p-4")}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3
              className={cx(
                "truncate font-bold tracking-[-0.01em] text-ink",
                dense ? "text-[13px]" : "text-[15.5px]",
              )}
            >
              {onView ? (
                <button
                  type="button"
                  onClick={() => onView(stay)}
                  className="max-w-full truncate text-left hover:text-forest focus-visible:underline focus-visible:outline-none"
                >
                  {stay.name}
                </button>
              ) : (
                stay.name
              )}
            </h3>
            <p
              className={cx(
                "mt-0.5 flex items-center gap-1 text-muted",
                dense ? "text-[10px]" : "mt-1 text-[11.5px]",
              )}
            >
              <MapPin size={10} className="shrink-0" />
              <span className="truncate">
                {stay.location || "Address not published"}
                {stay.distanceKm != null
                  ? ` · ${Number(stay.distanceKm).toFixed(1)} km`
                  : ""}
              </span>
              {onLocate && !dense && (
                <button
                  type="button"
                  onClick={() => onLocate(stay)}
                  aria-label={`Show ${stay.name} on the map`}
                  className="relative z-[2] ml-1 shrink-0 rounded text-[10.5px] font-semibold text-forest underline-offset-2 hover:underline"
                >
                  Map
                </button>
              )}
              {stay.bookingUrl && !dense && (
                <a
                  href={stay.bookingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Site: open the booking page for ${stay.name} in a new tab`}
                  className="relative z-[2] ml-1 inline-flex shrink-0 items-center gap-0.5 rounded text-[10.5px] font-semibold text-forest underline-offset-2 hover:underline"
                >
                  Site <ExternalLink size={9} />
                </a>
              )}
            </p>
          </div>
          {stay.rating ? (
            <span
              className={cx(
                "flex shrink-0 items-center gap-1 rounded-[5px] bg-forest font-bold text-cream",
                dense ? "px-1 py-0.5 text-[10.5px]" : "px-1.5 py-1 text-[11.5px]",
              )}
            >
              <Star size={9} className="fill-terra text-terra" />
              {Number(stay.rating).toFixed(1)}
            </span>
          ) : (
            <span className="shrink-0 rounded-[5px] border border-line px-1.5 py-1 text-[9px] font-semibold text-muted">
              Not rated
            </span>
          )}
        </div>

        <p className={cx("text-muted", dense ? "mt-0.5 text-[9.5px]" : "mt-1 text-[10.5px]")}>
          {stay.reviews
            ? `${stay.reviews.toLocaleString("en-IN")} reviews`
            : "No review count"}
          {stay.freeCancellation ? " · free cancellation" : ""}
        </p>

        {fit && !dense ? (
          <p className="mt-2 flex flex-wrap items-center gap-1.5 rounded-[7px] border border-sage/25 bg-sage-soft/45 px-2 py-1 text-[10.5px] text-forest">
            <span className="font-bold text-forest">Itinerary fit {fit.score}/100</span>
            <span>· {fit.reason}</span>
          </p>
        ) : null}

        <div className={cx("flex flex-wrap gap-1", dense ? "mt-1.5" : "mt-2.5 gap-1.5")}>
          {shownAmenities.map((a) => (
            <Amenity key={a} name={a} />
          ))}
          {stay.amenities.length > shownAmenities.length && (
            <span className="inline-flex items-center rounded-full border border-line bg-ground/60 px-2 py-1 text-[10px] font-medium text-muted">
              +{stay.amenities.length - shownAmenities.length}
            </span>
          )}
          {stay.amenities.length === 0 && (
            <span className="text-[10px] text-muted">Amenities not published.</span>
          )}
        </div>

        <div
          className={cx(
            "mt-auto flex flex-wrap items-end justify-between gap-2 border-t border-line",
            dense ? "pt-2" : "pt-3",
          )}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <PriceStatus status={stay.priceStatus} />
              {offerCount > 1 ? (
                <span className="text-[9px] font-semibold text-muted">
                  {offerCount} booking sites
                </span>
              ) : null}
            </div>
            {perNight ? (
              <>
                <p
                  className={cx(
                    "leading-tight font-extrabold tracking-[-0.02em] text-forest",
                    dense ? "mt-0.5 text-[16px]" : "mt-1 text-[19px]",
                  )}
                >
                  {inr(perNight)}
                  <span className="ml-1 text-[9.5px] font-semibold tracking-normal text-muted">
                    a night
                  </span>
                </p>
                <p className={cx("text-muted", dense ? "text-[9.5px]" : "text-[10.5px]")}>
                  {total
                    ? `${inr(total)} total · ${nights} ${plural(nights, "night")}`
                    : "Choose dates for a total"}
                </p>
              </>
            ) : (
              <p className="mt-0.5 text-[11px] font-semibold text-muted">
                Price not published — ask the property
              </p>
            )}
            {stay.priceNote ? (
              <p className="mt-0.5 text-[9px] text-muted">{stay.priceNote}</p>
            ) : null}
          </div>
          <div className="relative z-[2] flex shrink-0 items-center gap-1.5">
            {!dense && onSelect && (
              <Button variant="ghost" size="sm" onClick={() => onSelect(stay)}>
                Add to trip
              </Button>
            )}
            <Button
              variant={dense ? "primary" : "secondary"}
              size="xs"
              onClick={() => onView(stay)}
            >
              {dense ? "Details" : "Compare"}
            </Button>
          </div>
        </div>
      </div>

      {/* Whole card opens the details, except the controls above. */}
      {onView ? (
        <button
          type="button"
          onClick={() => onView(stay)}
          onFocus={onHover ? () => onHover(stay.id) : undefined}
          onBlur={onHover ? () => onHover(null) : undefined}
          aria-label={`Open details and prices for ${stay.name}`}
          className="absolute inset-0 z-[1] cursor-pointer rounded-[11px] focus-visible:ring-2 focus-visible:ring-forest/40 focus-visible:outline-none"
        />
      ) : null}
    </article>
  );
}
