import { ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import cx from "../../lib/cx";

export default function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  index,
  className,
  align = "left",
}) {
  return (
    <div
      className={cx(
        "flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between",
        align === "center" && "sm:flex-col sm:items-center sm:text-center",
        className,
      )}
    >
      <div className="max-w-2xl">
        {eyebrow ? (
          <p className={cx("geo-label mb-3", align === "center" && "justify-center")}>
            {index ? <span className="section-no mr-2 not-italic">{index}</span> : null}
            {eyebrow}
          </p>
        ) : null}
        <h2 className="h-section text-ink">{title}</h2>
        {description ? (
          <p className={cx("lede mt-3 max-w-xl", align === "center" && "mx-auto")}>{description}</p>
        ) : null}
      </div>
      {action?.to && (
        <Link
          to={action.to}
          className="group inline-flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-forest"
        >
          <span className="border-b border-transparent pb-0.5 transition-colors group-hover:border-forest/40">
            {action.label}
          </span>
          <ArrowUpRight
            size={15}
            className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      )}
    </div>
  );
}
