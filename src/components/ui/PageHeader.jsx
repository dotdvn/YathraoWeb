import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import cx from "../../lib/cx";
import WordBlur from "./WordBlur";

/**
 * The page opener shared by every page. It repeats the home hero: a framed
 * photograph, a warm wash over the left half, and dark editorial type on top.
 * Keeping one opener is what makes the whole site read as a single publication.
 *
 * The photograph is chosen from the route, so every page gets the same
 * treatment without each one passing its own image.
 */
const PHOTOS = {
  "/explore": {
    src: "/images/dest-munnar.jpg",
    alt: "Tea terraces disappearing into mist near Munnar",
  },
  "/eat": { src: "/images/food-kerala.jpg", alt: "A Kerala breakfast of parotta, curry and coffee" },
  "/stays": { src: "/images/stay-heritage.jpg", alt: "A heritage room with shuttered windows" },
  "/start": { src: "/images/dest-goa.jpg", alt: "A green Goan coastline meeting the sea" },
  "/budget": { src: "/images/street-kochi.jpg", alt: "A quiet colonial street in Fort Kochi" },
  "/trips": { src: "/images/dest-varkala.jpg", alt: "The red cliff and beach at Varkala" },
  "/command": { src: "/images/nets-sunset.jpg", alt: "Chinese fishing nets at sunset in Kochi" },
  "/variants": { src: "/images/dest-wayanad.jpg", alt: "Forested hills in Wayanad" },
  "/playback": { src: "/images/dest-kochi.jpg", alt: "The Kochi shoreline" },
  "/alerts": { src: "/images/story-backwater.jpg", alt: "Still backwater water at dusk" },
  "/calendar": { src: "/images/stay-backwater.jpg", alt: "A room looking over the backwaters" },
  "/checklist": { src: "/images/stay-room.jpg", alt: "A simple room with a made bed" },
  "/nearby": { src: "/images/area-ernakulam.jpg", alt: "A street in Ernakulam" },
  "/share": { src: "/images/story-family.jpg", alt: "A family on a Kerala beach" },
  "/cover": { src: "/images/stay-garden.jpg", alt: "A garden courtyard at a homestay" },
  "/offline": { src: "/images/story-palace.jpg", alt: "A dimly lit heritage hall" },
  "/profile": { src: "/images/stay-treehouse.jpg", alt: "A treehouse among tall trees" },
  "/journal": { src: "/images/story-palace.jpg", alt: "A dimly lit heritage hall" },
  "/legal": { src: "/images/street-kochi.jpg", alt: "A quiet colonial street in Fort Kochi" },
  "/travel-planner": { src: "/images/dest-wayanad.jpg", alt: "Forested hills in Wayanad" },
  "/travel-itinerary-planner": { src: "/images/dest-munnar.jpg", alt: "Tea terraces disappearing into mist near Munnar" },
  "/kerala-trip-planner": { src: "/images/dest-kochi.jpg", alt: "The Kochi shoreline" },
  "/india-trip-planner": { src: "/images/dest-varkala.jpg", alt: "The red cliff and beach at Varkala" },
  "/travel-planning-guide": { src: "/images/nets-sunset.jpg", alt: "Chinese fishing nets at sunset in Kochi" },
};

const STAMPS = {
  "/explore": "Field guide",
  "/eat": "Curated",
  "/stays": "Rooms",
  "/start": "Begin",
  "/budget": "Ledger",
  "/trips": "Journeys",
  "/command": "In order",
  "/variants": "Options",
  "/playback": "The route",
  "/alerts": "Notices",
  "/calendar": "Dates",
  "/checklist": "Packed",
  "/nearby": "Around you",
  "/share": "Pass it on",
  "/cover": "The cover",
  "/offline": "On paper",
  "/profile": "Yours",
  "/journal": "The record",
  "/travel-planner": "Plan",
  "/travel-itinerary-planner": "Itinerary",
  "/kerala-trip-planner": "Kerala",
  "/india-trip-planner": "India",
  "/travel-planning-guide": "Field notes",
};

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
  stats = [],
  stamp,
}) {
  const { pathname } = useLocation();
  const [failed, setFailed] = useState(false);
  const route = pathname.replace(/\/+$/, "") || "/";
  const photo = PHOTOS[route];
  const stampLabel = stamp ?? STAMPS[route];

  return (
    <section className={cx("bg-[#11120c] px-2 pt-2 pb-2 sm:px-3 sm:pt-3 sm:pb-3", className)}>
      <div className="relative isolate overflow-hidden rounded-[22px] bg-[#e8e0d0] sm:rounded-[28px]">
        {photo && !failed ? (
          <img
            src={photo.src}
            alt=""
            width="1600"
            height="1069"
            decoding="async"
            fetchPriority="high"
            onError={() => setFailed(true)}
            className="hero-photo absolute inset-0 h-full w-full object-cover brightness-[1.02] saturate-[0.86]"
          />
        ) : (
          <div aria-hidden="true" className="tile-fallback absolute inset-0" />
        )}

        {/* The wash is strong enough for dark type on the left and gives the
            photograph back its colour on the right. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(90deg,rgba(247,242,231,0.95)_0%,rgba(247,242,231,0.82)_34%,rgba(247,242,231,0.3)_66%,rgba(247,242,231,0)_92%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(247,242,231,0.6)_0%,rgba(247,242,231,0.04)_46%,rgba(20,20,15,0.1)_100%)]"
        />
        {/* Narrow screens cannot rely on a left-to-right wash: the copy runs
            across the whole frame, so the band stays pale behind it. */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(247,242,231,0.92)_0%,rgba(247,242,231,0.84)_58%,rgba(247,242,231,0.58)_100%)] sm:hidden"
        />
        <div aria-hidden="true" className="grain-overlay absolute inset-0 opacity-20" />

        <div
          className={cx(
            contained ? "mx-auto max-w-[1460px]" : "",
            "on-light relative flex min-h-[300px] flex-col justify-end px-5 py-10 sm:min-h-[340px] sm:px-8 lg:min-h-[400px] lg:px-8 lg:py-14",
          )}
        >
          {stampLabel ? (
            <span
              aria-hidden="true"
              className="trip-stamp right-6 bottom-6 hidden opacity-80 lg:flex"
            >
              <span className="text-[7.5px] font-bold tracking-[0.24em] text-[#54574b] uppercase">
                Yathrao
              </span>
              <span className="font-serif text-[16px] leading-none text-[#171913] italic">
                {stampLabel}
              </span>
              <span className="mt-1 text-[7px] tracking-[0.2em] text-[#54574b] uppercase">
                India
              </span>
            </span>
          ) : null}

          {index ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 right-6 hidden text-[170px] leading-none font-extrabold tracking-[-0.06em] text-[#171913]/10 select-none lg:block"
            >
              {index}
            </span>
          ) : null}

          {breadcrumb.length ? (
            <nav
              aria-label="Breadcrumb"
              className="mb-5 flex flex-wrap items-center gap-1.5 text-[11px] text-[#54574b]"
            >
              {breadcrumb.map((item, itemIndex) => (
                <span key={`${item.label}-${itemIndex}`} className="flex items-center gap-1.5">
                  {item.to ? (
                    <Link to={item.to} className="transition-colors hover:text-[#171913]">
                      {item.label}
                    </Link>
                  ) : (
                    <span className="text-[#171913]">{item.label}</span>
                  )}
                  {itemIndex < breadcrumb.length - 1 ? (
                    <span aria-hidden="true" className="text-[#171913]/30">
                      /
                    </span>
                  ) : null}
                </span>
              ))}
            </nav>
          ) : null}

          <div className="flex flex-col gap-5">
            <div className="min-w-0">
              {eyebrow ? (
                <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/55 px-3.5 py-1.5 text-[10px] font-bold tracking-[0.18em] text-[#272a22] uppercase backdrop-blur-md">
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#6e8a5e]" />
                  {eyebrow}
                </p>
              ) : null}
              <h1 className="max-w-[24ch] text-[clamp(2rem,4.4vw,3.6rem)] leading-[0.96] font-semibold tracking-[-0.045em] text-[#171913]">
                {typeof title === "string" ? (
                  <WordBlur as="span" text={title} stagger={40} className="inline" />
                ) : (
                  title
                )}
                {accent ? (
                  <>
                    {" "}
                    <span className="font-serif text-[#4d6b46] italic">{accent}</span>
                  </>
                ) : null}
              </h1>
              {description ? (
                <p className="mt-4 max-w-[52ch] text-[13px] leading-[1.7] text-[#3e4036] sm:text-[14px]">
                  {description}
                </p>
              ) : null}
            </div>
            {action ? (
              <div className="flex flex-wrap items-center gap-2">{action}</div>
            ) : null}
          </div>

          {stats.length ? (
            <dl className="stat-strip mt-7 max-w-[34rem] border-[#171913]/15">
              {stats.slice(0, 4).map((stat) => (
                <div key={stat.label}>
                  <dt className="text-[#54574b]">{stat.label}</dt>
                  <dd className="text-[#171913]">{stat.value}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          {motif ? (
            <p className="mt-6 flex items-center gap-2 text-[10.5px] text-[#54574b]">
              <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-[#c77959]" />
              {motif}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
