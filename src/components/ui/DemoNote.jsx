import { Info } from "lucide-react";
import cx from "../../lib/cx";

export default function DemoNote({ children, className }) {
  return (
    <p
      className={cx(
        "flex items-start gap-2 rounded-[8px] border border-line bg-ground/70 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted",
        className,
      )}
    >
      <Info size={14} className="mt-px shrink-0 text-sage" />
      <span>{children}</span>
    </p>
  );
}
