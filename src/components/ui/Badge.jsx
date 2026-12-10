import cx from "../../lib/cx";

const tones = {
  demo: "border-terra/25 bg-terra-soft text-[#8a4a28]",
  forest: "border-forest/15 bg-sage-soft text-forest",
  sage: "border-sage/30 bg-sage-soft/70 text-[#3d5a45]",
  neutral: "border-line bg-ground text-muted",
  ink: "border-ink/10 bg-ink text-cream",
  terra: "border-terra/30 bg-terra-soft text-[#8a4a28]",
};

export default function Badge({ tone = "neutral", className, children, ...props }) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-bold tracking-[0.04em] whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...props}
    >
      {children}
    </span>
  );
}
