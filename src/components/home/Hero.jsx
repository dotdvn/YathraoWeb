import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import SearchPanel from "./SearchPanel";

const promises = [
  "Look around without signing up",
  "Every price says where it came from",
  "We suggest. You decide.",
];

export default function Hero() {
  const [photoFailed, setPhotoFailed] = useState(false);

  return (
    <section className="paper relative overflow-hidden border-b border-line">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="paper-grid absolute inset-0 opacity-40" />
        <div className="absolute -top-48 -left-40 h-[480px] w-[480px] rounded-full bg-sage-soft/60 blur-3xl" />
        <div className="absolute top-24 -right-32 h-[400px] w-[400px] rounded-full bg-terra-soft/50 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[1560px] px-5 pt-3.5 pb-6 lg:px-8 lg:pt-4 lg:pb-7">
        <div className="flex items-center justify-between gap-4 border-b border-line/80 pb-3">
          <span className="geo-label">
            <MapPin size={11} className="text-terra" aria-hidden="true" />
            South India · field guide
          </span>
          <span className="caption hidden items-center gap-2 sm:flex">
            <span aria-hidden="true" className="inline-block h-1.5 w-1.5 rounded-full bg-terra" />
            Kerala · Karnataka · Goa
          </span>
        </div>

        <div className="mt-5 grid gap-6 lg:mt-6 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:gap-12">
          <div className="animate-rise order-1">
            <p className="font-serif text-[16px] text-sage-strong italic">Yathrao — est. on a train</p>
            <h1 className="h-hero mt-1.5 max-w-[12ch] text-ink">
              Every journey,{" "}
              <span className="text-forest italic">made easier.</span>
            </h1>

            <p className="lede mt-4 max-w-[44ch] text-[14.5px] leading-[1.65] text-ink/75">
              Look up the places worth your time. Compare rooms from real booking providers. Keep
              your cafés, the distances between them and the day plan in one place — and watch the
              total as you build it.
            </p>

            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5">
              {promises.map((promise) => (
                <li key={promise} className="flex items-center gap-1.5 text-[11.5px] font-medium text-ink/75">
                  <Check size={12} strokeWidth={3} className="text-sage-strong" aria-hidden="true" />
                  {promise}
                </li>
              ))}
            </ul>
          </div>

          <figure className="order-2 animate-rise">
            <div className="relative">
              <div
                aria-hidden="true"
                className="absolute -top-2.5 -right-2.5 bottom-8 left-7 rounded-[120px_120px_12px_12px] border border-sage/40"
              />
              <div className="photo-zoom tile-fallback relative overflow-hidden rounded-[120px_120px_12px_12px] border border-line bg-shell shadow-soft">
                {photoFailed ? (
                  <span className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 sm:aspect-[16/9] md:aspect-auto md:h-[320px] lg:h-[300px]">
                    <MapPin size={20} strokeWidth={1.5} className="text-sage-strong" aria-hidden="true" />
                    <span className="px-6 text-center text-[11px] font-semibold text-sage-strong">
                      Photograph not published — Vembanad Lake, Alappuzha
                    </span>
                  </span>
                ) : (
                  <img
                    src="/images/hero.jpg"
                    alt="A wooden houseboat moving through palm-lined backwaters in Kerala"
                    className="aspect-[16/10] w-full object-cover sm:aspect-[16/9] md:aspect-auto md:h-[320px] lg:h-[300px]"
                    width="1600"
                    height="1069"
                    fetchPriority="high"
                    onError={() => setPhotoFailed(true)}
                  />
                )}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-forest-deep/45 via-transparent to-transparent"
                />

                <Link
                  to="/explore/fort-kochi"
                  className="group absolute bottom-3 left-3 hidden w-[248px] rounded-[10px] border border-line/70 bg-surface/95 p-3 shadow-lift backdrop-blur-sm transition-transform duration-300 hover:-translate-y-0.5 sm:bottom-4 sm:left-4 sm:block"
                >
                  <div className="flex items-start gap-2.5">
                    <img
                      src="/images/street-kochi.jpg"
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="h-14 w-16 shrink-0 rounded-[6px] border border-line/60 object-cover"
                    />
                    <span className="min-w-0">
                      <span className="block text-[9px] font-bold tracking-[0.16em] text-terra-strong uppercase">
                        Editor&rsquo;s walk
                      </span>
                      <span className="mt-0.5 block font-serif text-[15px] leading-[1.15] text-ink">
                        Fort Kochi, end to end
                      </span>
                      <span className="mt-0.5 block text-[10px] font-medium text-muted">
                        About two hours on foot
                      </span>
                    </span>
                  </div>
                  <span className="mt-2 flex items-center justify-between border-t border-line/80 pt-2 text-[10px] font-semibold text-forest">
                    Open the walk
                    <ArrowUpRight
                      size={12}
                      className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>

                <span className="absolute top-3 right-3 rounded-full bg-forest/85 px-2.5 py-1 text-[9.5px] font-bold tracking-[0.12em] text-cream uppercase backdrop-blur">
                  Alappuzha, Kerala
                </span>
              </div>
            </div>

            <Link
              to="/explore/fort-kochi"
              className="mt-3 flex items-start gap-2.5 rounded-[10px] border border-line bg-surface/80 p-2.5 sm:hidden"
            >
              <img
                src="/images/street-kochi.jpg"
                alt=""
                loading="lazy"
                decoding="async"
                className="h-12 w-14 shrink-0 rounded-[5px] object-cover"
              />
              <span className="min-w-0">
                <span className="block text-[9px] font-bold tracking-[0.16em] text-terra-strong uppercase">
                  Editor&rsquo;s walk
                </span>
                <span className="mt-0.5 block font-serif text-[15px] leading-tight text-ink">
                  Fort Kochi, end to end
                </span>
              </span>
              <ArrowRight size={14} className="mt-1 ml-auto shrink-0 text-sage-strong" aria-hidden="true" />
            </Link>

            <figcaption className="mt-2 pl-1 text-[10px] text-muted-soft">
              Vembanad Lake, before the afternoon rain · Photo: Pexels
            </figcaption>
          </figure>

          <div className="relative z-10 order-3 lg:col-span-2">
            <SearchPanel />
          </div>
        </div>
      </div>
    </section>
  );
}
