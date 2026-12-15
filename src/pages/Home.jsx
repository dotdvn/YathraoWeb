import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

/**
 * On the home page: PC (desktop) is dark, mobile is light.
 * Apply it while mounted and keep it in sync with the viewport.
 */
function useHomeTheme() {
  useEffect(() => {
    const root = document.documentElement;
    const wasLight = root.classList.contains("light");
    const mq = window.matchMedia("(min-width: 768px)");
    const apply = () => {
      if (mq.matches) {
        root.classList.remove("light");
        root.classList.add("dark");
        root.dataset.theme = "dark";
        root.style.colorScheme = "dark";
      } else {
        root.classList.add("light");
        root.classList.remove("dark");
        root.dataset.theme = "light";
        root.style.colorScheme = "light";
      }
    };
    apply();
    mq.addEventListener("change", apply);
    return () => {
      mq.removeEventListener("change", apply);
      if (wasLight) {
        root.classList.add("light");
        root.classList.remove("dark");
        root.dataset.theme = "light";
        root.style.colorScheme = "light";
      } else {
        root.classList.remove("light");
        root.classList.add("dark");
        root.dataset.theme = "dark";
        root.style.colorScheme = "dark";
      }
    };
  }, []);
}
import { ArrowUpRight, X } from "lucide-react";
import Hero from "../components/home/Hero";
import {
  Why,
  DestinationRail,
  PlannerSection,
  HowItWorks,
  Features,
  Journal,
  Faq,
  ClosingCta,
} from "../components/home/Sections";
import SearchPanel from "../components/home/SearchPanel";
import SmartImage from "../components/ui/SmartImage";
import { destinationBySlug } from "../data/destinations";
import Reveal from "../components/ui/Reveal";
import { readRecentDestinations, clearRecentDestinations } from "../lib/recent";
import { useSeo } from "../lib/seo";

export default function Home() {
  useHomeTheme();
  useSeo({
    title: "Every Journey, Made Easier",
    description:
      "Discover destinations, explore stays and plan your next journey with Yathrao. Six honest field guides, real stay rates and one running total.",
  });
  return <HomePage />;
}

function HomePage() {
  return (
    <>
      <Hero />
      <Reveal><HomeSearch /></Reveal>
      <Reveal><Why /></Reveal>
      <Reveal><DestinationRail /></Reveal>
      <Reveal><PlannerSection /></Reveal>
      <Reveal><HowItWorks /></Reveal>
      <Reveal><RecentlyExplored /></Reveal>
      <Reveal><Features /></Reveal>
      <Reveal><Journal /></Reveal>
      <Reveal><Faq /></Reveal>
      <Reveal><ClosingCta /></Reveal>
    </>
  );
}

function RecentlyExplored() {
  const [recent, setRecent] = useState(() => readRecentDestinations());

  useEffect(() => {
    setRecent(readRecentDestinations());
  }, []);

  const places = recent
    .map(destinationBySlug)
    .filter(Boolean)
    .filter((destination, index, list) => list.findIndex((item) => item.slug === destination.slug) === index)
    .slice(0, 5);

  if (!places.length) return null;

  return (
    <section className="border-t border-line px-5 py-6 lg:px-10 lg:py-8">
      <div className="mx-auto max-w-[1460px]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <p className="flex items-center gap-2.5 text-[10px] font-bold tracking-[0.22em] text-muted-soft uppercase">
            <span aria-hidden="true" className="h-px w-6 bg-current opacity-40" />
            Pick up where you left off
          </p>
          <button
            type="button"
            onClick={() => {
              clearRecentDestinations();
              setRecent([]);
            }}
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-muted-soft transition-colors hover:text-ink"
          >
            <X size={11} /> Clear history
          </button>
        </div>

        <div className="rail mt-4">
          {places.map((destination) => (
            <Link
              key={destination.slug}
              to={`/explore/${destination.slug}`}
              className="group flex w-[240px] items-center gap-3 rounded-full border border-line bg-surface p-1.5 pr-4 transition-colors hover:border-sage/60"
            >
              <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full bg-shell">
                <SmartImage src={destination.image} alt="" />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[12.5px] font-semibold text-ink">{destination.name}</span>
                <span className="block truncate text-[10px] text-muted">{destination.state}</span>
              </span>
              <ArrowUpRight size={12} className="ml-auto shrink-0 text-sage" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function HomeSearch() {
  return (
    <section
      aria-labelledby="home-search-title"
      className="border-b border-line bg-ground px-4 py-5 sm:px-5 lg:px-10 lg:py-7"
    >
      <div className="mx-auto max-w-[1460px]">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow">Start here</p>
            <h2
              id="home-search-title"
              className="mt-1.5 font-display text-[23px] leading-tight tracking-[-0.02em] text-ink sm:text-[30px]"
            >
              Where are you going?
            </h2>
          </div>
          <p className="hidden text-[11.5px] text-muted sm:block">
            Any Indian town or city. Look around without an account.
          </p>
        </div>
        <div className="mt-4">
          <SearchPanel compact />
        </div>
      </div>
    </section>
  );
}

