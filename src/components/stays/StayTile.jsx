import { Link } from "react-router-dom";
import { ArrowUpRight, Star } from "lucide-react";
import { inr } from "../../lib/format";

export default function StayTile({ stay, nights = 3, to = "/stays" }) {
  return (
    <Link
      to={to}
      className="group flex h-full flex-col overflow-hidden rounded-[12px] border border-line bg-surface transition-[border-color,box-shadow] duration-300 hover:border-sage/60 hover:shadow-soft"
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-shell">
        <img
          src={stay.image}
          alt={stay.imageAlt}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
        <span className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-ground/95 px-2 py-1 text-[10.5px] font-bold text-ink">
          <Star size={10} className="fill-gold text-gold" /> {stay.rating.toFixed(1)}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-[14.5px] font-bold tracking-[-0.01em] text-ink">{stay.name}</h3>
        <p className="mt-1 text-[11.5px] text-muted">
          {stay.location} · {stay.distanceKm} km from centre
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <p className="text-[15px] font-extrabold tracking-[-0.02em] text-forest">
            {inr(stay.pricePerNight * nights)}
            <span className="block text-[10.5px] font-semibold tracking-normal text-muted">
              {nights} nights · {inr(stay.pricePerNight)}/night
            </span>
          </p>
          <ArrowUpRight
            size={15}
            className="mb-1 text-sage transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </div>
      </div>
    </Link>
  );
}
