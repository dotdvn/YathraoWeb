import { ArrowDown, Check } from "lucide-react";
import SearchPanel from "./SearchPanel";

const trust = [
  "No sign-up to plan",
  "Every cost in one place",
  "Rates labelled live, cached or estimated",
];

const sources = [
  { label: "Hotel rates", value: "Google Hotels" },
  { label: "Places & maps", value: "OpenStreetMap" },
  { label: "Your trips", value: "Private to you" },
];

const legend = [
  { label: "Live", tone: "bg-[#3f7d58]" },
  { label: "Cached", tone: "bg-gold" },
  { label: "Estimated", tone: "bg-terra" },
];

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line/70">
      {/* Backdrop: soft colour washes over a faint paper grid. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="paper-grid absolute inset-0 opacity-70" />
        <div className="absolute -top-56 -right-32 h-[620px] w-[620px] rounded-full bg-sage-soft/80 blur-3xl" />
        <div className="absolute -top-32 -left-40 h-[420px] w-[420px] rounded-full bg-terra-soft/70 blur-3xl" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-cream" />
      </div>

      <div className="relative mx-auto max-w-[1560px] px-5 pt-9 pb-10 lg:px-8 lg:pt-14 lg:pb-14">
        <div className="grid items-center gap-10 lg:grid-cols-[1.04fr_0.96fr] lg:gap-16">
          <div className="animate-rise">
            <p className="inline-flex items-center gap-2.5 rounded-full border border-sage/35 bg-cream/80 py-1.5 pr-4 pl-3 text-[10.5px] font-bold tracking-[0.18em] text-sage-strong uppercase backdrop-blur">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sage opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-sage-strong" />
              </span>
              Kerala · Karnataka · Goa
            </p>

            <h1 className="mt-5 max-w-[13ch] text-[42px] leading-[0.98] font-extrabold tracking-[-0.045em] text-ink sm:text-[54px] lg:text-[62px]">
              Your next{" "}
              <span className="font-serif font-normal text-forest italic tracking-[-0.02em]">
                journey
              </span>{" "}
              starts here.
            </h1>

            <p className="mt-6 max-w-[38ch] text-[15px] leading-[1.68] text-muted text-pretty sm:text-[16px]">
              Real rooms, real rates and one running total — so you know what a trip costs before you
              commit to it.
            </p>

            <ul className="mt-7 flex flex-wrap items-center gap-2">
              {trust.map((item) => (
                <li
                  key={item}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/70 px-3 py-1.5 text-[11.5px] font-medium text-ink/80 backdrop-blur-sm"
                >
                  <Check size={12} strokeWidth={3} className="text-sage-strong" />
                  {item}
                </li>
              ))}
            </ul>

            <dl className="mt-8 grid max-w-lg grid-cols-3 divide-x divide-line border-y border-line">
              {sources.map((source) => (
                <div key={source.label} className="px-4 py-3.5 first:pl-0 last:pr-0">
                  <dt className="text-[9.5px] font-bold tracking-[0.16em] text-muted uppercase">
                    {source.label}
                  </dt>
                  <dd className="mt-1 text-[12.5px] leading-snug font-semibold text-forest">
                    {source.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <figure className="relative animate-rise">
            {/* Offset frame gives the photo a printed, editorial feel. */}
            <div
              aria-hidden="true"
              className="absolute -top-3 -right-3 bottom-8 left-8 rounded-[160px_160px_14px_14px] border border-sage/30"
            />
            <div className="relative overflow-hidden rounded-[160px_160px_14px_14px] border border-line bg-shell shadow-soft">
              <img
                src="/images/hero.jpg"
                alt="A wooden houseboat moving through the palm-lined backwaters of Kerala"
                className="aspect-[4/3] w-full object-cover sm:aspect-[5/4]"
                width="1600"
                height="1069"
                fetchPriority="high"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-forest-deep/35 via-transparent to-transparent"
              />
              <span className="absolute bottom-4 left-4 rounded-full bg-forest/85 px-2.5 py-1 text-[9.5px] font-bold tracking-[0.12em] text-cream uppercase backdrop-blur">
                Alappuzha, Kerala
              </span>
            </div>

            <div className="absolute -left-4 bottom-2 hidden rounded-[12px] border border-line bg-surface/95 p-3.5 shadow-lift backdrop-blur-sm sm:block">
              <p className="text-[9.5px] font-bold tracking-[0.14em] text-muted uppercase">
                Every price carries a label
              </p>
              <div className="mt-2 flex items-center gap-3">
                {legend.map((item) => (
                  <span key={item.label} className="inline-flex items-center gap-1.5">
                    <span className={`h-1.5 w-1.5 rounded-full ${item.tone}`} />
                    <span className="text-[10.5px] font-semibold text-ink/75">{item.label}</span>
                  </span>
                ))}
              </div>
            </div>

            <figcaption className="mt-3 flex items-center justify-between pl-1 text-[10.5px] text-muted">
              <span>Vembanad Lake, before the afternoon rain</span>
              <span className="hidden sm:inline">Photo: Pexels</span>
            </figcaption>
          </figure>
        </div>

        <div className="relative z-10 mt-9 lg:mt-12">
          <SearchPanel />
          <p className="mt-3.5 flex items-center justify-center gap-2 text-[11px] font-medium text-muted">
            <ArrowDown size={12} className="text-sage" />
            Start with where you are going — the dates can change
          </p>
        </div>
      </div>
    </section>
  );
}
