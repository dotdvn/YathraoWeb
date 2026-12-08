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
