import cx from "../../lib/cx";

/**
 * The Yathrao mark: a green chip with a dotted route and a rising sun.
 * Colours come from the design tokens, so the mark follows the theme.
 */
export default function Logo({ className, tone = "dark", compact = false }) {
  const light = tone === "light";
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
        <rect width="32" height="32" rx="10" fill="var(--color-forest)" />
        <path
          d="M9 23.4c0-4.1 2.2-6 5.2-7.3 2.6-1.1 4.3-2.2 4.3-4.1"
          stroke="var(--color-forest-deep)"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeDasharray="2.4 2.9"
        />
        <circle cx="9" cy="23.4" r="2.3" fill="var(--color-forest-deep)" />
        <circle cx="19.4" cy="10.2" r="3.2" stroke="var(--color-forest-deep)" strokeWidth="1.7" />
      </svg>
      {!compact && (
        <span
          className={cx(
            "text-[17px] leading-none font-extrabold tracking-[-0.04em]",
            light ? "text-cream" : "text-ink",
          )}
        >
          Yathrao
        </span>
      )}
    </span>
  );
}
