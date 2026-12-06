import cx from "../../lib/cx";

export default function EmptyState({ icon: Icon, title, children, action, className, compact = false }) {
  return (
    <div
      className={cx(
        "flex flex-col items-center justify-center rounded-[12px] border border-dashed border-line-strong bg-shell/50 px-6 text-center",
        compact ? "py-8" : "py-14",
        className,
      )}
    >
      {Icon && (
        <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-surface text-sage">
          <Icon size={18} strokeWidth={1.7} />
        </span>
      )}
      <h3 className="text-[14.5px] font-bold text-ink">{title}</h3>
      {children && <div className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-muted">{children}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
