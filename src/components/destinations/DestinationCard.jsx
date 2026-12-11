import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin } from "lucide-react";
import { inr } from "../../lib/format";
import cx from "../../lib/cx";

export default function DestinationCard({ destination, index, className }) {
  return (
    <article className={cx("group snap-start", className)}>
      <Link
        to={`/explore/${destination.slug}`}
        className="flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-sage/70 hover:shadow-lift active:scale-[0.99]"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-shell sm:aspect-[4/3]">
          <img
            src={destination.image}
            alt={destination.imageAlt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
          <span className="absolute inset-0 bg-gradient-to-t from-forest-deep/35 via-transparent to-transparent opacity-70" />

          <span className="geo-label absolute top-3 left-3 rounded-full bg-ground/92 px-2.5 py-1 text-[9.5px] text-forest backdrop-blur">
            {destination.state}
          </span>

          {index != null ? (
            <span className="absolute top-2.5 right-3 font-display text-[15px] leading-none text-cream/95 italic">
              {String(index + 1).padStart(2, "0")}
            </span>
          ) : null}

          <span className="absolute right-3 bottom-3 flex h-8 w-8 translate-y-1.5 items-center justify-center rounded-full bg-ground text-forest opacity-0 shadow-soft transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight size={15} />
          </span>
        </div>

        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[15.5px] font-bold tracking-[-0.01em] text-ink">{destination.name}</h3>
            <span className="shrink-0 text-[10.5px] font-medium text-muted">{destination.season}</span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-muted">{destination.blurb}</p>

          <p className="caption mt-2.5 flex items-center gap-1">
            <MapPin size={10} className="text-sage-strong" />
            {destination.tags.join(" · ")}
          </p>

          <div className="mt-3.5 flex items-center justify-between border-t border-line pt-3">
            <p className="text-[11.5px] text-muted">
              Stays from{" "}
              <span className="price text-[12.5px] font-bold text-ink">{inr(destination.fromPrice)}</span>
              <span className="text-muted-soft">/night*</span>
            </p>
            <ArrowUpRight
              size={15}
              className="text-sage-strong transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </div>
        </div>
      </Link>
    </article>
  );
}
