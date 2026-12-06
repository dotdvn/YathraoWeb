import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import cx from "../../lib/cx";

export default function SectionHeading({ eyebrow, title, description, action, className, align = "left" }) {
  return (
    <div
      className={cx(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center",
        className,
      )}
    >
      <div className="max-w-xl">
        {eyebrow && <p className="eyebrow mb-2.5">{eyebrow}</p>}
        <h2 className="text-[25px] leading-[1.2] font-bold tracking-[-0.025em] text-ink sm:text-[29px]">
          {title}
        </h2>
        {description && (
          <p className="mt-2.5 max-w-lg text-[13.5px] leading-relaxed text-muted text-pretty">{description}</p>
        )}
      </div>
      {action?.to && (
        <Link
          to={action.to}
          className="group inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-forest"
        >
          {action.label}
          <ArrowUpRight
            size={15}
            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      )}
    </div>
  );
}
