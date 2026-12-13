import cx from "../../lib/cx";

/**
 * The Yathrao mark: a hollow route that draws a Y. The left arm is a tapered
 * wedge, the right arm runs into a ring, and a terracotta dot marks the start
 * of the trip. The tile, the line and the dot use the theme tokens, so the mark
 * keeps its contrast in both appearances.
 */
export default function Logo({ className, tone = "dark", compact = false }) {
  const light = tone === "light";
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <svg width="24" height="24" viewBox="0 0 32 32" fill="none" aria-hidden="true" className="logo-mark shrink-0">
        <rect width="32" height="32" rx="9" fill="var(--color-forest)" />
        <g
          stroke="var(--color-forest-deep)"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M8.8 11.4 11.9 11.5 15.9 17.9Z" />
          <path d="M15.9 17.9 20.7 11.3" />
          <circle cx="22.2" cy="9.4" r="2.5" />
          <path d="M14.8 18.4V23.2H17V18.4" />
        </g>
        <circle cx="15.9" cy="20.9" r="1.55" fill="var(--color-terra)" />
      </svg>
      {!compact && (
        <span
          className={cx(
            "text-[15px] leading-none font-extrabold tracking-[-0.04em]",
            light ? "text-cream" : "text-ink",
          )}
        >
          Yathrao
        </span>
      )}
    </span>
  );
}
