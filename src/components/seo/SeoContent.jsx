import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import Button from "../ui/Button";

/** Shared layout pieces for the public travel-planning pages. */

export function SeoSection({ id, eyebrow, title, lede, children, className = "" }) {
  return (
    <section
      id={id}
      className={`mx-auto max-w-[1180px] px-5 py-10 lg:px-8 lg:py-14 ${className}`}
    >
      <div className="max-w-[760px]">
        {eyebrow ? <p className="eyebrow mb-2">{eyebrow}</p> : null}
        {title ? (
          <h2 className="font-display text-[26px] leading-tight text-ink sm:text-[32px]">
            {title}
          </h2>
        ) : null}
        {lede ? (
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted text-pretty">
            {lede}
          </p>
        ) : null}
      </div>
      {children ? <div className="mt-6">{children}</div> : null}
    </section>
  );
}

export function Screenshot({ src, alt, caption, width, height, className = "", eager = false }) {
  return (
    <figure className={className}>
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        className="w-full rounded-[12px] border border-line bg-shell object-cover"
      />
      {caption ? (
        <figcaption className="mt-2 text-[11px] leading-relaxed text-muted">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}

export function FaqList({ items }) {
  return (
    <div className="divide-y divide-line overflow-hidden rounded-[12px] border border-line bg-surface">
      {items.map((item) => (
        <details key={item.q} className="group p-4 sm:p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[13.5px] font-semibold text-ink">
            <span>{item.q}</span>
            <span
              aria-hidden="true"
              className="shrink-0 text-[18px] leading-none text-sage transition-transform group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="mt-2.5 max-w-[72ch] text-[12.5px] leading-relaxed text-muted">
            {item.a}
          </p>
        </details>
      ))}
    </div>
  );
}

export function CtaBand({
  title = "Start with a draft, then make it yours.",
  copy = "Sign in with a free account, answer three questions and edit every stop afterwards. Browsing the guides and stays stays open to everyone.",
  primary = { to: "/start", label: "Start planning" },
  secondary = { to: "/explore", label: "Browse destinations" },
}) {
  return (
    <section className="mx-auto max-w-[1180px] px-5 pb-10 lg:px-8 lg:pb-14">
      <div className="surface flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div className="max-w-[54ch]">
          <h2 className="font-display text-[24px] leading-tight text-ink sm:text-[28px]">
            {title}
          </h2>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{copy}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">
          <Button to={primary.to} size="md">
            {primary.label} <ArrowRight size={14} />
          </Button>
          {secondary ? (
            <Button to={secondary.to} variant="secondary" size="md">
              {secondary.label}
            </Button>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function RelatedPages({ links, title = "Keep planning" }) {
  return (
    <section className="mx-auto max-w-[1180px] border-t border-line px-5 py-10 lg:px-8 lg:py-14">
      <p className="eyebrow mb-2">More from Yathrao</p>
      <h2 className="font-display text-[24px] leading-tight text-ink sm:text-[28px]">
        {title}
      </h2>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="group surface flex flex-col p-4 transition-colors hover:border-sage/60"
          >
            <span className="flex items-start justify-between gap-3">
              <span className="text-[13.5px] font-bold text-ink group-hover:text-forest">
                {link.title}
              </span>
              <ArrowUpRight size={13} className="mt-0.5 shrink-0 text-sage" />
            </span>
            <span className="mt-1.5 text-[12px] leading-relaxed text-muted">
              {link.copy}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
