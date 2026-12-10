import { Link } from "react-router-dom";
import cx from "../../lib/cx";
import PageHeaderMarks from "./PageHeaderMarks";
import WordBlur from "./WordBlur";

/**
 * The page opener shared by every page. A small breadcrumb, an editorial serif
 * title, an optional section number and a quiet geographic motif. Keeping one
 * opener is what makes the whole site read as a single publication.
 */
export default function PageHeader({
  eyebrow,
  title,
  accent,
  description,
  action,
  breadcrumb = [],
  index,
  motif,
  className,
  contained = true,
}) {
  return (
    <section
      className={cx(
        "relative overflow-hidden border-b border-line bg-shell/40",
        className,
      )}
    >
      <PageHeaderMarks />

      <div
        className={cx(
          contained && "mx-auto max-w-[1460px] px-5 lg:px-10",
          "relative pt-14 pb-12 lg:pt-20 lg:pb-16",
        )}
      >
        {index ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-4 right-6 hidden text-[190px] leading-none font-extrabold tracking-[-0.06em] text-ink/5 select-none lg:block"
          >
            {index}
          </span>
        ) : null}

        {breadcrumb.length ? (
          <nav
            aria-label="Breadcrumb"
            className="mb-4 flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted"
          >
            {breadcrumb.map((item, itemIndex) => (
              <span
                key={`${item.label}-${itemIndex}`}
                className="flex items-center gap-1.5"
              >
                {item.to ? (
                  <Link
                    to={item.to}
                    className="transition-colors hover:text-forest"
                  >
                    {item.label}
                  </Link>
                ) : (
                  <span className="text-ink">{item.label}</span>
                )}
                {itemIndex < breadcrumb.length - 1 ? (
                  <span aria-hidden="true" className="text-line-strong">
                    /
                  </span>
                ) : null}
              </span>
            ))}
          </nav>
        ) : null}

        {index ? (
          <p className="mb-4 flex items-center gap-2 text-[10px] font-bold tracking-[0.22em] text-terra-strong uppercase">
            <span
              aria-hidden="true"
              className="inline-block h-px w-6 bg-current opacity-50"
            />
            {index}
          </p>
        ) : null}

        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0">
            {eyebrow ? <p className="geo-label mb-3">{eyebrow}</p> : null}
            <h1 className="page-title max-w-[22ch] text-ink">
              {typeof title === "string" ? (
                <WordBlur as="span" text={title} stagger={40} className="inline" />
              ) : (
                title
              )}
              {accent ? (
                <>
                  {" "}
                  <span className="display text-forest italic">{accent}</span>
                </>
              ) : null}
            </h1>
            {description ? (
              <p className="lede mt-4 max-w-2xl">{description}</p>
            ) : null}
          </div>
          {action ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {action}
            </div>
          ) : null}
        </div>

        {motif ? (
          <p className="caption mt-6 flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block h-1.5 w-1.5 rounded-full bg-terra"
            />
            {motif}
          </p>
        ) : null}
      </div>
    </section>
  );
}
