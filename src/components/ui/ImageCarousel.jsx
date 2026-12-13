import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, UtensilsCrossed } from "lucide-react";
import cx from "../../lib/cx";

/**
 * A small, honest image carousel. It renders only the URLs it is given; when
 * none are supplied or all fail to load, it keeps the frame and shows a
 * placeholder instead of a broken image.
 */
export default function ImageCarousel({
  images = [],
  alt = "",
  icon: Icon = UtensilsCrossed,
  label = "No photo published for this business",
  className,
}) {
  const list = (images || []).filter(Boolean);
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState({});

  useEffect(() => {
    setIndex(0);
    setFailed({});
  }, [images]);

  const allFailed = list.length > 0 && list.every((_, i) => failed[i]);
  const showPlaceholder = list.length === 0 || allFailed;
  const src = showPlaceholder ? null : list[index];

  const go = (delta) => {
    if (list.length < 2) return;
    setIndex((prev) => (prev + delta + list.length) % list.length);
  };

  if (showPlaceholder) {
    return (
      <span className={cx("tile-fallback absolute inset-0 flex flex-col items-center justify-center gap-1.5", className)}>
        <Icon size={20} strokeWidth={1.5} className="text-sage-strong" />
        {label ? (
          <span className="px-3 text-center text-[10px] leading-snug font-semibold text-sage-strong">
            {label}
          </span>
        ) : null}
      </span>
    );
  }

  return (
    <span className={cx("relative block h-full w-full", className)}>
      <img
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        onError={() => setFailed((prev) => ({ ...prev, [index]: true }))}
        className="h-full w-full object-cover transition-opacity duration-500"
      />
      {list.length > 1 ? (
        <>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              go(-1);
            }}
            aria-label="Previous photo"
            className="absolute left-1.5 top-1/2 z-[3] flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-ground/95 text-ink shadow-soft transition-colors hover:text-forest"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              go(1);
            }}
            aria-label="Next photo"
            className="absolute right-1.5 top-1/2 z-[3] flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-line bg-ground/95 text-ink shadow-soft transition-colors hover:text-forest"
          >
            <ChevronRight size={14} />
          </button>
          <span className="absolute bottom-1.5 left-1/2 z-[3] flex -translate-x-1/2 gap-1">
            {list.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  setIndex(i);
                }}
                aria-label={`Show photo ${i + 1} of ${list.length}`}
                aria-current={i === index}
                className={cx(
                  "h-1.5 rounded-full transition-all",
                  i === index ? "w-4 bg-forest" : "w-1.5 bg-ground/80",
                )}
              />
            ))}
          </span>
        </>
      ) : null}
    </span>
  );
}