import { Link } from "react-router-dom";
import cx from "../../lib/cx";

/**
 * The page opener shared by every page: a small breadcrumb, an editorial title
 * and an optional action area. It keeps the header rhythm identical across the
 * site instead of every page inventing its own.
 */
export default function PageHeader({
  eyebrow,
  title,
  accent,
  description,
  action,
  breadcrumb = [],
  className,
  contained = true,
}) {
  return (
    <section className={cx("border-b border-line bg-shell/45", className)}>
      <div
        className={cx(
          contained && "mx-auto max-w-[1560px] px-5 lg:px-8",
          "pt-7 pb-7 lg:pt-9 lg:pb-9",
        )}
      >
        {breadcrumb.length ? (
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted">
            {breadcrumb.map((item, index) => (
              <span key={`${item.label}-${index}`} className="flex items-center gap-1.5">
                {item.to ? (
                  <Link to={item.to} className="transition-colors hover:text-forest">
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-ink">{item.label}</span>
                )}
                {index < breadcrumb.length - 1 ? <span aria-hidden="true">/</span> : null}
              </span>
            ))}
          </nav>
        ) : null}

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            {eyebrow ? <p className="eyebrow mb-2.5">{eyebrow}</p> : null}
            <h1 className="page-title max-w-[24ch] text-ink">
              {title}
              {accent ? (
                <>
                  {" "}
                  <span className="display text-forest italic">{accent}</span>
                </>
              ) : null}
            </h1>
            {description ? (
              <p className="mt-3.5 max-w-2xl text-[13.5px] leading-relaxed text-muted text-pretty">
                {description}
              </p>
            ) : null}
          </div>
          {action ? <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div> : null}
        </div>
      </div>
    </section>
  );
}
