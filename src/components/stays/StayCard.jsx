import { BedDouble, MapPin, Star } from "lucide-react";
import Button from "../ui/Button";
import { Amenity } from "./amenities";
import PriceStatus from "./PriceStatus";
import { inr, plural } from "../../lib/format";
import cx from "../../lib/cx";

export default function StayCard({ stay, nights, onView, onSelect, onLocate, selected, className }) {
  const perNight = stay.pricePerNight;
  const total = perNight && nights > 0 ? perNight * nights : null;

  return (
    <article
      className={cx(
        "group grid gap-0 overflow-hidden rounded-[12px] border bg-surface transition-[border-color,box-shadow] duration-300 hover:shadow-soft sm:grid-cols-[240px_1fr]",
        selected ? "border-sage/70 shadow-soft" : "border-line hover:border-sage/50",
        className,
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-shell sm:aspect-auto sm:h-full sm:min-h-[178px]">
        {stay.image ? (
          <img
            src={stay.image}
            alt={stay.imageAlt || stay.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full min-h-[140px] w-full flex-col items-center justify-center gap-1.5 text-muted">
            <BedDouble size={22} strokeWidth={1.4} />
            <span className="text-[10.5px]">No photo published</span>
          </div>
        )}
        <span className="absolute top-2.5 left-2.5 rounded-full bg-cream/95 px-2 py-0.5 text-[9.5px] font-bold tracking-[0.08em] text-ink uppercase">
          {stay.type}
        </span>
      </div>

      <div className="flex min-w-0 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="truncate text-[15px] font-bold tracking-[-0.01em] text-ink">{stay.name}</h3>
            <p className="mt-1 flex items-center gap-1 text-[11.5px] text-muted">
              <MapPin size={11} className="shrink-0" />
              <span className="truncate">
                {stay.location || "Address not published"} · {stay.distanceKm} km from the centre
              </span>
              {onLocate && (
                <button
                  type="button"
                  onClick={() => onLocate(stay)}
                  className="ml-1 shrink-0 rounded text-[10.5px] font-semibold text-forest underline-offset-2 hover:underline"
                >
                  Locate
                </button>
              )}
            </p>
          </div>
          {stay.rating ? (
            <span className="flex shrink-0 items-center gap-1 rounded-[6px] bg-forest px-1.5 py-1 text-[11px] font-bold text-cream">
              <Star size={10} className="fill-terra text-terra" />
              {Number(stay.rating).toFixed(1)}
            </span>
          ) : (
            <span className="shrink-0 rounded-[6px] border border-line px-1.5 py-1 text-[9.5px] font-semibold text-muted">
              Not rated
            </span>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {stay.amenities.slice(0, 4).map((a) => (
            <Amenity key={a} name={a} />
          ))}
          {stay.amenities.length > 4 && (
            <span className="inline-flex items-center rounded-full border border-line bg-cream/60 px-2.5 py-1 text-[11px] font-medium text-muted">
              +{stay.amenities.length - 4} more
            </span>
          )}
          {stay.amenities.length === 0 && (
            <span className="text-[11px] text-muted">Amenities not published for this property.</span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <PriceStatus status={stay.priceStatus} />
              {stay.offers?.length > 1 && (
                <span className="text-[9.5px] font-semibold text-muted">
                  {stay.offers.length} provider offers
                </span>
              )}
            </div>
            {perNight ? (
              total ? (
                <p className="mt-1 text-[16px] leading-tight font-extrabold tracking-[-0.02em] text-forest">
                  {inr(total)}
                  <span className="ml-1.5 text-[10.5px] font-semibold tracking-normal text-muted">
                    total · {nights} {plural(nights, "night")}
                  </span>
                </p>
              ) : (
                <p className="mt-1 text-[13px] font-semibold text-ink">
                  {inr(perNight)} <span className="font-normal text-muted">a night</span>
                </p>
              )
            ) : (
              <p className="mt-1 text-[12.5px] font-semibold text-muted">
                Price not published — request a quote from the property
              </p>
            )}
            <p className="mt-0.5 text-[10.5px] text-muted">
              {stay.reviews
                ? `${stay.reviews.toLocaleString("en-IN")} reviews`
                : "No review data"}
              {perNight && nights > 0 ? ` · ${inr(perNight)} a night` : ""}
              {stay.priceNote ? ` · ${stay.priceNote}` : ""}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {onSelect && (
              <Button variant="ghost" size="sm" onClick={() => onSelect(stay)}>
                Add to trip
              </Button>
            )}
            <Button variant="secondary" size="sm" onClick={() => onView(stay)}>
              View details
            </Button>
          </div>
        </div>
      </div>
    </article>
  );
}
