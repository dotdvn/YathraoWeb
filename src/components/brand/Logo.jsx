import cx from "../../lib/cx";

export default function Logo({ className, tone = "dark", compact = false }) {
  const ink = tone === "light" ? "#FAF9F5" : "#214C3B";
  const dot = "#D88B62";

  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <svg width="30" height="30" viewBox="0 0 32 32" fill="none" aria-hidden="true" className="shrink-0">
        <rect width="32" height="32" rx="9" fill={ink} />
        <path
          d="M9 23.4c0-4.1 2.2-6 5.2-7.3 2.6-1.1 4.3-2.2 4.3-4.1"
          stroke={tone === "light" ? "#214C3B" : "#FAF9F5"}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="2.4 2.9"
        />
        <circle cx="9" cy="23.4" r="2.3" fill={dot} />
        <circle cx="19.4" cy="10.2" r="3.2" stroke={tone === "light" ? "#214C3B" : "#FAF9F5"} strokeWidth="1.6" />
      </svg>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span
            className={cx(
              "text-[20px] font-extrabold tracking-[-0.035em]",
              tone === "light" ? "text-cream" : "text-forest",
            )}
          >
            Yathrao
          </span>
        </span>
      )}
    </span>
  );
}
