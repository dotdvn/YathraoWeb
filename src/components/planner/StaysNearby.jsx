import { useState } from "react";
import { BedDouble, Check, ExternalLink, Heart, MapPin, Scale, Star } from "lucide-react";
import { inr } from "../../lib/format";
import cx from "../../lib/cx";

function priceLabel(stay) {
  if (stay.pricePerNight == null) return "Price not available";
  if (stay.priceStatus === "live") return `${inr(stay.pricePerNight)}/night`;
  return `${inr(stay.pricePerNight)}/night · estimated`;
}

export default function StaysNearby({
  items = [],
  currentStayId = null,
  compareIds = [],
  defaultOpen = false,
  onSelect,
  onCompare,
  onSave,
  onPreview,
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (!items.length) return null;

  return (
    <div className="mt-2 rounded-[8px] border border-dashed border-line-strong/70 bg-ground/20 px-2 py-1.5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-[10.5px] font-semibold text-forest"
      >
        <span className="flex items-center gap-1.5">
          <BedDouble size={11} /> Stays Nearby
          <span className="font-normal text-muted">({items.length})</span>
        </span>
        <span className="text-[9.5px] text-muted">{open ? "Hide" : "Show"}</span>
      </button>

      {open ? (
        <ul className="mt-1.5 space-y-1.5">
          {items.map((stay) => {
            const selected = currentStayId && stay.id === currentStayId;
            const comparing = compareIds.includes(stay.id);
            const photo = Array.isArray(stay.photos) ? stay.photos[0] : stay.image || null;
            return (
              <li
                key={stay.id}
                className={cx(
                  "rounded-[8px] border bg-surface p-2 transition-colors",
                  selected ? "border-forest ring-1 ring-sage/40" : "border-line",
                )}
              >
                <div className="flex items-start gap-2">
                  {photo ? (
                    <img src={photo} alt="" className="h-12 w-14 shrink-0 rounded-[5px] object-cover" loading="lazy" />
                  ) : (
                    <span className="flex h-12 w-14 shrink-0 items-center justify-center rounded-[5px] bg-ground text-sage">
                      <BedDouble size={15} />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="truncate text-[11.5px] font-bold text-ink">{stay.name}</p>
                      {selected ? (
                        <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-forest px-1.5 py-0.5 text-[8.5px] font-bold text-cream uppercase">
                          <Check size={8} /> Your stay
                        </span>
                      ) : null}
                    </div>
                    <p className="truncate text-[9px] tracking-[0.05em] text-muted uppercase">
                      {stay.type || stay.category || "Stay"} · {stay.location || stay.address || "location unverified"}
                    </p>
                    <p className="mt-0.5 text-[10px] font-semibold text-ink">
                      {priceLabel(stay)}
                      {stay.priceStatus === "live" ? (
                        <span className="ml-1 rounded-full bg-sage-soft px-1 py-0.5 text-[8px] font-bold text-forest uppercase">
                          live
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9.5px] text-muted">
                  <span>{stay.walkMins} min walk · {stay.distanceM} m</span>
                  {stay.driveMins ? <span>{stay.driveMins} min drive</span> : null}
                  {stay.rating ? (
                    <span className="flex items-center gap-0.5 font-semibold">
                      <Star size={9} className="fill-current text-[#c9a227]" />
                      {stay.rating}
                      {stay.reviews ? <span className="font-normal">({stay.reviews})</span> : null}
                    </span>
                  ) : (
                    <span>No rating yet</span>
                  )}
                  <span>{stay.ac ? "AC" : "AC not verified"}</span>
                  <span>{stay.attachedBathroom ? "Attached bathroom" : "Bathroom not verified"}</span>
                </div>

                {stay.amenities?.length ? (
                  <p className="mt-1 flex flex-wrap gap-1">
                    {stay.amenities.slice(0, 5).map((amenity) => (
                      <span
                        key={amenity}
                        className="rounded-full bg-sage-soft/60 px-1.5 py-0.5 text-[8.5px] font-semibold text-forest"
                      >
                        {amenity}
                      </span>
                    ))}
                  </p>
                ) : null}

                <p className="mt-1 text-[9px] leading-snug text-muted">{stay.why}</p>
                {stay.priceStatus !== "live" ? (
                  <p className="text-[9px] leading-snug text-muted">
                    Availability is not confirmed. Check the booking provider before relying on this room.
                  </p>
                ) : null}

                <div className="mt-1.5 flex flex-wrap gap-1">
                  <button
                    type="button"
                    onClick={() => onSelect(stay)}
                    className={cx(
                      "flex items-center gap-0.5 rounded-[5px] px-1.5 py-0.5 text-[9px] font-semibold transition-colors",
                      selected
                        ? "border border-line text-muted"
                        : "bg-forest text-cream hover:bg-forest/90",
                    )}
                  >
                    {selected ? "Selected stay" : "Set as my stay"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onCompare(stay)}
                    className={cx(
                      "flex items-center gap-0.5 rounded-[5px] border px-1.5 py-0.5 text-[9px] font-semibold transition-colors",
                      comparing ? "border-forest bg-sage-soft text-forest" : "border-line text-muted hover:border-sage",
                    )}
                  >
                    <Scale size={9} /> {comparing ? "Comparing" : "Compare"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSave(stay)}
                    className="flex items-center gap-0.5 rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest"
                  >
                    <Heart size={9} /> Save
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreview(stay)}
                    className="flex items-center gap-0.5 rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-forest transition-colors hover:border-sage"
                  >
                    <MapPin size={9} /> Map
                  </button>
                  {stay.bookingUrl ? (
                    <a
                      href={stay.bookingUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="flex items-center gap-0.5 rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-forest transition-colors hover:border-sage"
                    >
                      <ExternalLink size={9} /> Booking page
                    </a>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
