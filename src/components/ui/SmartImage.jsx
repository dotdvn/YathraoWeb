import { useEffect, useState } from "react";
import cx from "../../lib/cx";

/**
 * A photograph with a graceful fallback. Curated records and live provider rows
 * do not always publish a photo, so the frame keeps its shape and offers a label
 * instead of a broken image.
 */
export default function SmartImage({
  src,
  alt = "",
  className,
  fallbackClassName,
  label,
  icon: Icon,
  loading = "lazy",
  fetchPriority,
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // A card slot can be reused for a different record (next search results).
  // Reset the load state so a new, valid photo is not hidden behind the old
  // fallback.
  useEffect(() => {
    setFailed(false);
    setLoaded(false);
  }, [src]);

  const usable = src && !failed;

  return (
    <span className={cx("smart-image-shell block h-full w-full", fallbackClassName)}>
      {!loaded && usable ? (
        <span aria-hidden="true" className="absolute inset-0 shimmer" />
      ) : null}

      {usable ? (
        <img
          src={src}
          alt={alt}
          loading={loading}
          decoding="async"
          fetchPriority={fetchPriority}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={cx("smart-image transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0", className)}
        />
      ) : (
        <span
          className={cx(
            "tile-fallback absolute inset-0 flex flex-col items-center justify-center gap-1.5",
            className,
          )}
        >
          {Icon ? (
            <Icon size={20} strokeWidth={1.5} className="text-sage-strong" />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 64 48"
              className="h-8 w-10 text-sage-strong/80"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.4"
            >
              <path d="M2 42 L18 22 L30 34 L44 14 L62 42" />
              <circle cx="50" cy="12" r="4" />
              <path d="M2 42 H62" />
            </svg>
          )}
          {label ? (
            <span className="px-3 text-center text-[10px] leading-snug font-semibold text-sage-strong">
              {label}
            </span>
          ) : null}
        </span>
      )}
    </span>
  );
}
