import cx from "../../lib/cx";

export default function EmptyState({ icon: Icon, title, children, action, className, compact = false }) {
  return (
    <div
      className={cx(
        "paper flex flex-col items-center justify-center rounded-[var(--radius-card)] border border-dashed border-line-strong px-6 text-center",
        compact ? "py-8" : "py-14",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 140 88"
        className="mb-3 h-20 w-32 text-sage-strong/75"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {/* Sun, hills and a dashed route that ends in a pin. */}
        <circle cx="112" cy="20" r="8" strokeWidth="1.1" opacity="0.75" />
        <path d="M4 70 L30 44 L50 62 L74 34 L104 70" strokeWidth="1.2" />
        <path d="M4 70 H136" strokeWidth="1.2" />
        <path d="M16 78 q14 -4 28 0 q14 4 28 0 q14 -4 28 0 q14 4 28 0" strokeWidth="1" opacity="0.4" />
        <path
          d="M46 66 C 58 56 68 50 82 44"
          strokeWidth="1.1"
          strokeDasharray="3 5"
          opacity="0.7"
        />
        <g className="pin-bob" transform="translate(82 30)">
          <path d="M0 14 C -7 5 -8 -1 0 -9 C 8 -1 7 5 0 14 Z" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="2.4" strokeWidth="1" />
        </g>
      </svg>
      {Icon && (
        <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-sage-strong shadow-soft">
          <Icon size={18} strokeWidth={1.7} />
        </span>
      )}
      <h3 className="h-sub text-ink">{title}</h3>
      {children && <div className="mt-2 max-w-sm text-[13px] leading-relaxed text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
