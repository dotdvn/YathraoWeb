import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { inr } from "../../lib/format";
import cx from "../../lib/cx";

export default function DestinationCard({ destination, className }) {
  return (
    <article className={cx("group snap-start", className)}>
      <Link
        to={`/explore/${destination.slug}`}
        className="flex h-full flex-col overflow-hidden rounded-[12px] border border-line bg-surface transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-sage/60 hover:shadow-lift"
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-shell">
          <img
            src={destination.image}
            alt={destination.imageAlt}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
          />
          <span className="absolute top-3 left-3 rounded-full bg-cream/95 px-2.5 py-1 text-[10px] font-bold tracking-[0.06em] text-ink uppercase">
            {destination.state}
          </span>
          <span className="absolute right-3 bottom-3 flex h-8 w-8 translate-y-1.5 items-center justify-center rounded-full bg-cream text-forest opacity-0 shadow-soft transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <ArrowUpRight size={15} />
          </span>
          <span className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-ink/25 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        </div>
        <div className="flex flex-1 flex-col p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-[15.5px] font-bold tracking-[-0.01em] text-ink">{destination.name}</h3>
            <span className="shrink-0 text-[10.5px] font-medium text-muted">{destination.season}</span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-muted">{destination.blurb}</p>
          <div className="mt-3.5 flex items-center justify-between border-t border-line pt-3">
            <p className="text-[11.5px] text-muted">
              Stays from{" "}
              <span className="text-[12.5px] font-bold text-ink">{inr(destination.fromPrice)}</span>
              <span>/night*</span>
            </p>
            <ArrowUpRight
              size={15}
              className="text-sage transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            />
          </div>
        </div>
      </Link>
    </article>
  );
}
