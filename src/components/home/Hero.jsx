import { ArrowDown, Check, MapPin } from "lucide-react";
import SearchPanel from "./SearchPanel";

const promises = [
  "No sign-up to look",
  "Every price carries a label",
  "Recommendations, never decisions made for you",
];

export default function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-line">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="paper-grid absolute inset-0 opacity-60" />
        <div className="absolute -top-48 -left-40 h-[520px] w-[520px] rounded-full bg-sage-soft/80 blur-3xl" />
        <div className="absolute -right-32 top-24 h-[440px] w-[440px] rounded-full bg-terra-soft/70 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[1560px] px-5 pt-8 pb-9 lg:px-8 lg:pt-12 lg:pb-12">
        <div className="grid items-center gap-10 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14">
          <div className="animate-rise">
            <p className="inline-flex items-center gap-2 rounded-full border border-sage/35 bg-cream/80 py-1.5 pr-4 pl-3 text-[10px] font-bold tracking-[0.18em] text-sage-strong uppercase backdrop-blur">
              <MapPin size={11} /> Kerala · Karnataka · Goa
            </p>

            <p className="mt-6 font-serif text-[17px] text-sage-strong italic">Yatrao</p>
            <h1 className="display mt-1 max-w-[15ch] text-[48px] text-ink sm:text-[62px] lg:text-[72px]">
              Every journey,{" "}
              <span className="text-forest italic">made easier.</span>
            </h1>

            <p className="mt-6 max-w-[44ch] text-[15px] leading-[1.7] text-muted text-pretty">
              An Indian trip planned honestly: real rooms, walking distances that matter, food you
              actually chose, and one running total you can see from the first day.
            </p>

            <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2">
              {promises.map((promise) => (
                <li key={promise} className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink/75">
                  <Check size={12} strokeWidth={3} className="text-sage-strong" />
                  {promise}
                </li>
              ))}
            </ul>
          </div>

          <figure className="relative animate-rise">
            <div
              aria-hidden="true"
              className="absolute -top-3 -right-3 bottom-9 left-9 rounded-[150px_150px_12px_12px] border border-sage/30"
            />
            <div className="photo-zoom relative overflow-hidden rounded-[150px_150px_12px_12px] border border-line bg-shell shadow-soft">
              <img
                src="/images/hero.jpg"
                alt="A wooden houseboat moving through palm-lined backwaters in Kerala"
                className="aspect-[4/3] w-full object-cover sm:aspect-[5/4]"
                width="1600"
                height="1069"
                fetchPriority="high"
              />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-forest-deep/30 via-transparent to-transparent" />
              <span className="absolute bottom-4 left-4 rounded-full bg-forest/85 px-2.5 py-1 text-[9.5px] font-bold tracking-[0.12em] text-cream uppercase backdrop-blur">
                Alappuzha, Kerala
              </span>
            </div>

            <div className="absolute -bottom-4 right-4 hidden w-[228px] overflow-hidden rounded-[10px] border border-line bg-surface p-2.5 shadow-lift sm:block">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/street-kochi.jpg"
                  alt="A colonial street in Fort Kochi"
                  loading="lazy"
                  className="h-14 w-16 rounded-[6px] object-cover"
                />
                <div>
                  <p className="text-[9px] font-bold tracking-[0.14em] text-muted uppercase">This week&rsquo;s walk</p>
                  <p className="mt-0.5 text-[11.5px] leading-snug font-semibold text-ink">
                    Fort Kochi, end to end in an afternoon
                  </p>
                </div>
              </div>
            </div>

            <figcaption className="mt-3 pl-1 text-[10px] text-muted">
              Vembanad Lake, before the afternoon rain · Photo: Pexels
            </figcaption>
          </figure>
        </div>

        <div className="relative z-10 mt-8 lg:mt-10">
          <SearchPanel />
          <p className="mt-3 flex items-center justify-center gap-1.5 text-[10.5px] text-muted">
            <ArrowDown size={11} className="text-sage" />
            Start with a place and rough dates — every field stays editable
          </p>
        </div>
      </div>
    </section>
  );
}
