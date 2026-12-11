import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  Check,
  Compass,
  Minus,
  Plus,
  ShieldCheck,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import Reveal from "../ui/Reveal";
import SmartImage from "../ui/SmartImage";
import CharFill from "../ui/CharFill";
import WordBlur from "../ui/WordBlur";
import Button from "../ui/Button";
import { destinations, destinationBySlug } from "../../data/destinations";
import { experiences } from "../../data/experiences";
import { inr } from "../../lib/format";
import cx from "../../lib/cx";

/* ------------------------------------------------------------ small shared */

function SectionLabel({ index, children, className }) {
  return (
    <p className={cx("flex items-center gap-2.5 text-[10px] font-bold tracking-[0.22em] text-muted-soft uppercase", className)}>
      {index ? <span className="index-no text-terra-strong">{index}</span> : null}
      <span aria-hidden="true" className="h-px w-6 bg-current opacity-40" />
      {children}
    </p>
  );
}

/* ------------------------------------------------------- editorial statement */

export function Statement() {
  return (
    <section id="statement" className="border-y border-line bg-shell/60 px-5 py-12 lg:px-10 lg:py-20">
      <div className="mx-auto max-w-[1200px]">
        <SectionLabel>Our promise</SectionLabel>
        <CharFill
          text="Find the places. Choose the stays. Plan the days. Make the journey yours."
          as="h2"
          className="statement mt-7 max-w-[24ch] text-ink"
        />
        <p className="mt-8 max-w-md text-[13px] leading-relaxed text-muted">
          Four steps, in the order you actually take them. Nothing is booked for you, and nothing is
          decided for you.
        </p>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- why section */

const principles = [
  {
    title: "We suggest",
    copy: "Guides, places and rooms come from what we know and what providers return — never from a paid placement.",
  },
  {
    title: "You decide",
    copy: "Every recommended stop is a draft. Remove it, reorder it, or add your own.",
  },
  {
    title: "Nothing invented",
    copy: "No made-up hotels, no invented ratings, no review we cannot point to.",
  },
  {
    title: "One running total",
    copy: "Rooms, food, entries and travel add up while you plan, so the bill never arrives as a surprise.",
  },
];

export function Why() {
  return (
    <section id="why" className="px-5 py-12 lg:px-10 lg:py-18">
      <div className="mx-auto grid max-w-[1460px] gap-10 lg:grid-cols-[1fr_0.8fr_0.9fr] lg:items-start lg:gap-12">
        <div className="lg:sticky lg:top-28">
          <SectionLabel index="01">Why Yathrao</SectionLabel>
          <WordBlur
            as="h2"
            text="Travel planning, on your terms."
            className="h-section mt-5 max-w-[14ch] text-ink"
          />
          <p className="mt-5 max-w-[36ch] text-[13.5px] leading-[1.75] text-muted">
            Discover recommendations, compare your options and build a journey around what matters
            to you. We suggest. You decide.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-2">
            <Button to="/explore" variant="secondary" size="sm">
              Explore the guides
            </Button>
            <Link to="/about" className="link-arrow">
              How we work <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <Reveal className="wipe-reveal relative aspect-[3/4] overflow-hidden rounded-[var(--radius-card)] bg-shell lg:aspect-auto lg:h-[520px]">
          <SmartImage
            src="/images/dest-munnar.jpg"
            alt="Tea terraces disappearing into mist near Munnar"
            label="Photograph not published"
          />
          <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-forest-deep/15 to-transparent" />
          <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
            <span className="text-[10px] font-bold tracking-[0.16em] text-cream/80 uppercase">
              Munnar, Kerala
            </span>
            <span className="text-[10px] text-cream/55">Tea country</span>
          </span>
        </Reveal>

        <div className="rounded-[var(--radius-card)] border border-line bg-surface p-6 lg:p-7">
          <p className="text-[10px] font-bold tracking-[0.2em] text-sage-strong uppercase">
            What stays true
          </p>
          <ul className="mt-5 divide-y divide-line">
            {principles.map((item, index) => (
              <li key={item.title} className="flex gap-4 py-4 first:pt-0 last:pb-0">
                <span className="index-no w-6 shrink-0 pt-0.5 text-terra-strong">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span>
                  <span className="block text-[13.5px] font-semibold text-ink">{item.title}</span>
                  <span className="mt-1 block text-[12px] leading-relaxed text-muted">{item.copy}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-5 border-t border-line pt-4 text-[11px] leading-relaxed text-muted-soft">
            No tour packages. No invented prices. Six curated places, plus live place search for the
            rest of India.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------ destination rail */

export function DestinationRail() {
  return (
    <section id="destinations" className="border-y border-line bg-shell/40 py-10 lg:py-16">
      <div className="mx-auto max-w-[1460px] px-5 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <SectionLabel index="02">Destinations</SectionLabel>
            <h2 className="h-section mt-4 max-w-[18ch] text-ink">Places worth slowing down for.</h2>
          </div>
          <Link to="/explore" className="link-arrow">
            All destinations <ArrowUpRight size={14} aria-hidden="true" />
          </Link>
        </div>

        <div className="rail -mx-5 mt-8 px-5 lg:mx-0 lg:px-0">
          {destinations.map((destination) => (
            <Link
              key={destination.slug}
              to={`/explore/${destination.slug}`}
              className="group w-[258px] sm:w-[300px]"
            >
              <div className="media-frame aspect-[3/4]">
                <SmartImage
                  src={destination.image}
                  alt={destination.imageAlt}
                  label="Photograph not published"
                />
                <span className="absolute top-3 left-3 rounded-full bg-cream/90 px-2.5 py-1 text-[9px] font-bold tracking-[0.1em] text-forest-deep uppercase backdrop-blur">
                  {destination.state}
                </span>
                <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4">
                  <span>
                    <span className="block text-[17px] leading-tight font-semibold tracking-[-0.02em] text-cream">
                      {destination.name}
                    </span>
                    <span className="mt-1 block text-[10.5px] text-cream/70">
                      {destination.season} · {destination.idealNights} nights suggested
                    </span>
                  </span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cream/15 text-cream transition-transform duration-300 group-hover:-translate-y-0.5">
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </span>
                </span>
              </div>
              <p className="mt-3 text-[11.5px] text-muted">
                Stays from{" "}
                <span className="font-semibold text-ink">{inr(destination.fromPrice)}</span> a night
                <span className="text-muted-soft"> — an estimate, not a quote</span>
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------- planner */

export function PlannerSection() {
  return (
    <section id="planner" className="px-5 py-12 lg:px-10 lg:py-18">
      <div className="mx-auto grid max-w-[1460px] gap-8 lg:grid-cols-[0.62fr_1.38fr] lg:items-start lg:gap-12">
        <div>
          <SectionLabel index="03">The planner</SectionLabel>
          <WordBlur
            as="h2"
            text="Tell us where and when."
            className="h-section mt-5 max-w-[12ch] text-ink"
          />
          <p className="mt-5 max-w-[34ch] text-[13.5px] leading-[1.75] text-muted">
            Bring your starting town, your destination, your dates and a budget. We build the first
            plan from places we actually hold, then you take it apart.
          </p>
          <ul className="mt-6 space-y-2.5">
            {[
              "A day plan with real distances",
              "Rooms from the providers you can compare",
              "Food stops you choose yourself",
              "A total that updates as you edit",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2 text-[12.5px] text-muted">
                <Check size={13} className="mt-0.5 shrink-0 text-sage-strong" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-6 text-[11px] leading-relaxed text-muted-soft">
            Dates are shown Indian style, prices in rupees. You can change every field later.
          </p>
        </div>

        <div className="grid gap-3">
          <Reveal className="wipe-reveal relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-shell sm:aspect-[16/10]">
            <SmartImage
              src="/images/dest-munnar.jpg"
              alt="Tea terraces disappearing into mist near Munnar"
              label="Photograph not published"
            />
            <span
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-forest-deep/85 via-forest-deep/25 to-transparent"
            />
            <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 p-5">
              <div>
                <p className="text-[10px] font-bold tracking-[0.18em] text-cream/70 uppercase">
                  About a minute
                </p>
                <p className="mt-1.5 max-w-[18ch] font-display text-[24px] leading-[1.05] text-cream">
                  A first plan you can edit.
                </p>
              </div>
              <Button
                to="/start"
                size="md"
                className="border border-cream/25 bg-cream/15 text-cream backdrop-blur-md hover:bg-cream/25 hover:text-cream"
              >
                Open the planner
                <ArrowUpRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </Reveal>
          <div className="grid grid-cols-2 gap-3">
            <Reveal className="wipe-reveal relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-shell">
              <SmartImage src="/images/stay-backwater.jpg" alt="A backwater houseboat at dusk" label="Photograph not published" />
            </Reveal>
            <Reveal className="wipe-reveal relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-shell">
              <SmartImage src="/images/food-kerala.jpg" alt="A Kerala breakfast spread" label="Photograph not published" />
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- discovery */

const categories = [
  {
    id: "heritage",
    label: "Heritage and architecture",
    copy: "Portuguese churches, Dutch palaces and lanes that hold four hundred years of trade.",
    image: "/images/street-kochi.jpg",
    alt: "A quiet colonial street with whitewashed walls in Fort Kochi",
    to: "/explore?interest=Heritage",
  },
  {
    id: "nature",
    label: "Nature and landscapes",
    copy: "Tea terraces in cloud, rainforest trails and hill roads that take longer than the map says.",
    image: "/images/dest-munnar.jpg",
    alt: "Terraced tea gardens rolling into the mist near Munnar",
    to: "/explore?interest=Nature",
  },
  {
    id: "beaches",
    label: "Beaches and islands",
    copy: "A red cliff above the Arabian Sea, and the long southern coast beyond it.",
    image: "/images/dest-varkala.jpg",
    alt: "Palms leaning over the red cliff and beach at Varkala",
    to: "/explore?interest=Beaches",
  },
  {
    id: "food",
    label: "Food and cafés",
    copy: "Parotta at seven, filter coffee at nine. Plan the day around lunch, then walk it off.",
    image: "/images/food-kerala.jpg",
    alt: "A Kerala breakfast spread of parotta, curry and coffee",
    to: "/eat",
  },
  {
    id: "art",
    label: "Art and museums",
    copy: "Kathakali make-up from late afternoon, murals, and small galleries with no queue.",
    image: "/images/story-palace.jpg",
    alt: "A dimly lit heritage hall prepared for a performance",
    to: "/explore?interest=Museums",
  },
  {
    id: "local",
    label: "Local experiences",
    copy: "Fishing nets at dusk, a spice walk, and the public ferry that costs less than a coffee.",
    image: "/images/nets-sunset.jpg",
    alt: "Chinese fishing nets silhouetted against a Kochi sunset",
    to: "/explore/fort-kochi",
  },
];

export function Discovery() {
  const [active, setActive] = useState(categories[0].id);
  const current = categories.find((item) => item.id === active) || categories[0];

  return (
    <section id="discover" className="border-y border-line bg-shell/40 py-10 lg:py-16">
      <div className="mx-auto max-w-[1460px] px-5 lg:px-10">
        <SectionLabel index="04">Ways to travel</SectionLabel>
        <h2 className="h-section mt-4 max-w-[20ch] text-ink">
          Pick the kind of trip, then narrow it down.
        </h2>

        <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_1fr] lg:items-center lg:gap-14">
          <div className="relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-shell sm:aspect-[5/4] lg:aspect-[4/5]">
            {categories.map((category) => (
              <img
                key={category.id}
                src={category.image}
                alt={category.alt}
                loading="lazy"
                decoding="async"
                aria-hidden={category.id !== active}
                className={cx(
                  "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
                  category.id === active ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-transparent to-transparent" />
            <p className="absolute inset-x-0 bottom-0 p-5 text-[11px] text-cream/80">
              {current.copy}
            </p>
          </div>

          <nav aria-label="Travel styles">
            <ul className="divide-y divide-line border-y border-line">
              {categories.map((category, index) => {
                const isActive = category.id === active;
                return (
                  <li key={category.id}>
                    <button
                      type="button"
                      onClick={() => setActive(category.id)}
                      onMouseEnter={() => setActive(category.id)}
                      onFocus={() => setActive(category.id)}
                      aria-current={isActive ? "true" : undefined}
                      className="group flex w-full items-center gap-4 py-4 text-left transition-colors"
                    >
                      <span className="index-no w-6 shrink-0 text-muted-soft">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={cx(
                          "flex-1 text-[19px] leading-tight font-semibold tracking-[-0.025em] transition-colors sm:text-[23px]",
                          isActive ? "text-ink" : "text-muted group-hover:text-ink",
                        )}
                      >
                        {category.label}
                      </span>
                      <ArrowRight
                        size={16}
                        aria-hidden="true"
                        className={cx(
                          "shrink-0 transition-all duration-300",
                          isActive ? "translate-x-0 text-forest opacity-100" : "-translate-x-2 text-muted opacity-0",
                        )}
                      />
                    </button>
                    {isActive ? (
                      <div className="pb-4 pl-10">
                        <p className="max-w-[38ch] text-[12px] leading-relaxed text-muted">{category.copy}</p>
                        <Link to={category.to} className="link-arrow mt-2">
                          See these places <ArrowUpRight size={12} aria-hidden="true" />
                        </Link>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- how it works */

const steps = [
  {
    no: "01",
    title: "Discover places worth visiting",
    copy: "Guides written from the road, with the season, the going rate and the reason to bother.",
    to: "/explore",
    link: "Browse the guides",
  },
  {
    no: "02",
    title: "Choose your stays, food and experiences",
    copy: "Compare rooms from providers, then add the cafés and performances you actually want.",
    to: "/stays",
    link: "Find a stay",
  },
  {
    no: "03",
    title: "Build an itinerary that works",
    copy: "Days, distances and a running total. Change any stop without starting again.",
    to: "/plan",
    link: "Open the planner",
  },
];

export function HowItWorks() {
  return (
    <section id="how" className="px-5 py-12 lg:px-10 lg:py-18">
      <div className="mx-auto grid max-w-[1460px] gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16">
        <div className="grid gap-3">
          <Reveal className="wipe-reveal relative aspect-[4/5] overflow-hidden rounded-[var(--radius-card)] bg-shell sm:aspect-[5/4] lg:aspect-[4/5]">
            <SmartImage
              src="/images/stay-heritage.jpg"
              alt="A heritage room with shuttered windows and dark wooden furniture"
              label="Photograph not published"
            />
          </Reveal>
          <div className="grid grid-cols-2 gap-3">
            <Reveal className="wipe-reveal relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-shell">
              <SmartImage src="/images/street-kochi.jpg" alt="A quiet colonial street in Fort Kochi" label="Photograph not published" />
            </Reveal>
            <Reveal className="wipe-reveal relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-shell">
              <SmartImage src="/images/nets-sunset.jpg" alt="Chinese fishing nets at sunset" label="Photograph not published" />
            </Reveal>
          </div>
        </div>

        <div>
          <SectionLabel index="05">How it works</SectionLabel>
          <h2 className="h-section mt-4 max-w-[16ch] text-ink">From a rough idea to a packed bag.</h2>
          <ol className="mt-8 border-t border-line">
            {steps.map((step) => (
              <li key={step.no} className="border-b border-line py-5">
                <div className="flex items-start gap-4">
                  <span className="index-no w-7 shrink-0 pt-1.5 text-terra-strong">{step.no}</span>
                  <div className="min-w-0">
                    <h3 className="text-[15px] leading-snug font-semibold tracking-[-0.02em] text-ink">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 max-w-[44ch] text-[12.5px] leading-relaxed text-muted">{step.copy}</p>
                    <Link to={step.to} className="link-arrow mt-2">
                      {step.link} <ArrowRight size={12} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- inspiration */

export function Inspiration() {
  const feature = destinationBySlug("varkala");

  return (
    <section className="px-5 py-8 lg:px-10 lg:py-10">
      <div className="relative mx-auto max-w-[1460px] overflow-hidden rounded-[calc(var(--radius-card)+8px)] bg-forest-deep">
        <img
          src="/images/dest-varkala.jpg"
          alt={feature.imageAlt}
          loading="lazy"
          decoding="async"
          className="h-[440px] w-full object-cover opacity-85 sm:h-[520px] lg:h-[600px]"
        />
        <div aria-hidden="true" className="hero-shade absolute inset-0" />
        <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10 lg:p-14">
          <p className="flex items-center gap-2.5 text-[10px] font-bold tracking-[0.22em] text-cream/60 uppercase">
            <span aria-hidden="true" className="h-px w-6 bg-current opacity-50" />
            Destination feature
          </p>
          <p className="pull-quote mt-4 max-w-[30ch] text-cream">
            “A red laterite cliff above the Arabian Sea, and the long walk down to Papanasam at
            sunset.”
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-cream/20 pt-4">
            <p className="text-[12px] text-cream/75">
              <span className="font-semibold text-cream">{feature.name}</span> · {feature.state} ·{" "}
              {feature.season}
            </p>
            <Link to={`/explore/${feature.slug}`} className="link-arrow text-cream">
              Read the guide <ArrowUpRight size={13} aria-hidden="true" />
            </Link>
            <p className="text-[10.5px] text-cream/50">
              From our own field notes — no traveller quotes were invented for this page.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- features */

const features = [
  {
    icon: BedDouble,
    title: "Hotel comparison",
    copy: "Rooms from every configured provider, side by side with a map of the same rooms.",
    to: "/stays",
  },
  {
    icon: CalendarDays,
    title: "Smart itinerary planning",
    copy: "A day plan built from real coordinates, with travel time between each stop.",
    to: "/plan",
  },
  {
    icon: UtensilsCrossed,
    title: "Restaurant selection",
    copy: "Breakfast, lunch and dinner picked from places near where you already are.",
    to: "/eat",
  },
  {
    icon: Compass,
    title: "Transport planning",
    copy: "Arrival and transfer notes for every destination, with estimates clearly marked.",
    to: "/explore",
  },
  {
    icon: Wallet,
    title: "Budget management",
    copy: "Planned against actual spending, with live rates and guesses kept apart.",
    to: "/budget",
  },
  {
    icon: ShieldCheck,
    title: "Saved trips",
    copy: "Your plans sit in your account, private, and can be shared with one read-only link.",
    to: "/trips",
  },
];

export function Features() {
  return (
    <section id="features" className="border-y border-line bg-shell/40 px-5 py-10 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-[1460px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <SectionLabel index="06">Inside the product</SectionLabel>
            <h2 className="h-section mt-4 max-w-[18ch] text-ink">Six parts, one plan.</h2>
          </div>
          <p className="max-w-sm text-[12.5px] leading-relaxed text-muted">
            Everything below is already built. Open any one of them; none of it is a mock-up.
          </p>
        </div>

        <div className="mt-9 grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-line sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <Link
              key={feature.title}
              to={feature.to}
              className="group flex flex-col gap-3 bg-ground p-6 transition-colors hover:bg-surface"
            >
              <feature.icon size={19} strokeWidth={1.6} className="text-forest" aria-hidden="true" />
              <h3 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">{feature.title}</h3>
              <p className="text-[12px] leading-relaxed text-muted">{feature.copy}</p>
              <span className="mt-auto inline-flex items-center gap-1 pt-2 text-[11.5px] font-semibold text-forest opacity-0 transition-opacity group-hover:opacity-100">
                Open <ArrowUpRight size={12} aria-hidden="true" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- principles */

const controls = [
  {
    title: "Your choices come first",
    copy: "A suggested stop is never locked. Change the order, drop a day, add a place we never mentioned.",
  },
  {
    title: "Transparent price sources",
    copy: "Every rate carries a provider and a status: live, cached or estimated. We add no markup.",
  },
  {
    title: "Practical, location-based planning",
    copy: "Distances and walk times come from real coordinates, not from a drawing of a map.",
  },
  {
    title: "Your trip, your budget",
    copy: "Set a ceiling and see where the money goes before you commit to anything.",
  },
];

export function Principles() {
  const example = experiences[1];

  return (
    <section id="control" className="px-5 py-12 lg:px-10 lg:py-18">
      <div className="mx-auto grid max-w-[1460px] gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16">
        <div className="relative overflow-hidden rounded-[var(--radius-card)] bg-shell">
          <SmartImage
            src="/images/street-kochi.jpg"
            alt="A quiet colonial street with whitewashed walls in Fort Kochi"
            label="Photograph not published"
            className="aspect-[4/3]"
          />
          <div className="border-t border-line bg-surface p-4">
            <p className="text-[10px] font-bold tracking-[0.18em] text-sage-strong uppercase">
              Example stop
            </p>
            <p className="mt-1.5 text-[14px] font-semibold text-ink">{example.title}</p>
            <p className="mt-1 text-[11.5px] text-muted">
              {example.destination} · {example.category} · free to do
            </p>
          </div>
        </div>

        <div>
          <SectionLabel index="07">Always in your control</SectionLabel>
          <h2 className="h-section mt-4 max-w-[16ch] text-ink">
            We hand you the plan, not a package.
          </h2>
          <ul className="mt-8 grid gap-px overflow-hidden rounded-[var(--radius-card)] bg-line sm:grid-cols-2">
            {controls.map((item, index) => (
              <li key={item.title} className="bg-ground p-5">
                <span className="index-no text-terra-strong">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-[13.5px] leading-snug font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{item.copy}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ journal */

const guides = destinations.slice(0, 3);

export function Journal() {
  return (
    <section id="guides" className="border-t border-line px-5 py-10 lg:px-10 lg:py-16">
      <div className="mx-auto max-w-[1460px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <SectionLabel index="08">Travel guides</SectionLabel>
            <h2 className="h-section mt-4 max-w-[18ch] text-ink">Written from the road.</h2>
          </div>
          <p className="max-w-xs text-[12px] leading-relaxed text-muted">
            We publish guides for the places we actually know. There are no placeholder articles
            waiting to be filled in.
          </p>
        </div>

        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          {guides.map((destination) => (
            <Link key={destination.slug} to={`/explore/${destination.slug}`} className="group">
              <div className="media-frame aspect-[4/3]">
                <SmartImage src={destination.image} alt={destination.imageAlt} />
              </div>
              <p className="mt-3 text-[10px] font-bold tracking-[0.18em] text-muted-soft uppercase">
                {destination.state} · {destination.season}
              </p>
              <h3 className="mt-1.5 text-[16px] font-semibold tracking-[-0.02em] text-ink">
                {destination.name}
              </h3>
              <p className="mt-1.5 line-clamp-3 text-[12px] leading-relaxed text-muted">
                {destination.blurb}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------------- faq */

const faqs = [
  {
    q: "Can I browse without signing in?",
    a: "Yes. Explore, the destination guides, stay search, food and this page are all public. Saving a place, starting a trip and anything that changes your data needs an account.",
  },
  {
    q: "How does hotel price comparison work?",
    a: "The stay finder asks the configured booking providers for your dates and area. Each result shows the provider that sent it and whether the rate is live, cached or estimated. Yathrao adds no markup and takes no payment.",
  },
  {
    q: "Can I choose my own restaurants?",
    a: "Yes. Browse cafés and restaurants by destination, then add them to a day yourself. The planner also suggests food stops near the places you have already picked, and you can remove any of them.",
  },
  {
    q: "Can I edit my itinerary?",
    a: "Every draft is editable. Reorder stops, remove a day, add your own place or compare the relaxed, balanced and explorer variants. Nothing is fixed once it is generated.",
  },
  {
    q: "How are trip budgets calculated?",
    a: "Your chosen rooms, food, entry tickets and travel add up in one total, with a buffer you set. Live provider rates and your own estimates are shown separately, so the total never pretends to be a quote.",
  },
  {
    q: "Where does accommodation pricing come from?",
    a: "From the booking providers connected to the stay search. When no provider is configured, the sample stays in this app are used and labelled as estimates — never as live availability.",
  },
];

export function Faq() {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="border-t border-line bg-shell/40 px-5 py-10 lg:px-10 lg:py-16">
      <div className="mx-auto grid max-w-[1460px] gap-10 lg:grid-cols-[0.7fr_1.3fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionLabel index="09">Straight answers</SectionLabel>
          <h2 className="h-section mt-4 max-w-[12ch] text-ink">Questions we get asked.</h2>
          <p className="mt-4 max-w-[34ch] text-[12.5px] leading-relaxed text-muted">
            If something is not answered here, the support address in the footer reaches a person.
          </p>
        </div>

        <ul className="divide-y divide-line border-y border-line">
          {faqs.map((item, index) => {
            const isOpen = open === index;
            return (
              <li key={item.q}>
                <h3>
                  <button
                    type="button"
                    onClick={() => setOpen(isOpen ? -1 : index)}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${index}`}
                    id={`faq-button-${index}`}
                    className="flex w-full items-center justify-between gap-6 py-5 text-left"
                  >
                    <span className="text-[14px] leading-snug font-semibold tracking-[-0.015em] text-ink">
                      {item.q}
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-line-strong text-muted">
                      {isOpen ? <Minus size={13} aria-hidden="true" /> : <Plus size={13} aria-hidden="true" />}
                    </span>
                  </button>
                </h3>
                <div
                  id={`faq-panel-${index}`}
                  role="region"
                  aria-labelledby={`faq-button-${index}`}
                  hidden={!isOpen}
                  className="pb-5"
                >
                  <p className="max-w-[62ch] text-[12.5px] leading-[1.75] text-muted">{item.a}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- closing CTA */

export function ClosingCta() {
  return (
    <section id="start" className="px-5 py-10 lg:px-10 lg:py-16">
      <div className="relative mx-auto max-w-[1460px] overflow-hidden rounded-[calc(var(--radius-card)+8px)]">
        <img
          src="/images/dest-goa.jpg"
          alt="A green Goan coastline meeting the sea"
          loading="lazy"
          decoding="async"
          className="h-[420px] w-full object-cover sm:h-[480px]"
        />
        <div aria-hidden="true" className="absolute inset-0 bg-forest-deep/55" />
        <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center">
          <h2 className="h-display max-w-[18ch] text-[clamp(32px,5vw,64px)] text-cream">
            Your next journey deserves a better plan.
          </h2>
          <p className="mt-4 max-w-[42ch] text-[13px] leading-relaxed text-cream/80 sm:text-[14px]">
            Bring your destination, dates and budget. We&rsquo;ll help you put the pieces together.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-2.5">
            <Link to="/start" className="nav-cta px-5 py-3 text-[13px]">
              Start planning
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
            <Link
              to="/stays"
              className="inline-flex items-center gap-1.5 rounded-full border border-cream/30 px-5 py-3 text-[13px] font-semibold text-cream transition-colors hover:border-cream/60 hover:bg-cream/10"
            >
              Find a stay
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
