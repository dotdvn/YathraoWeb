import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Compass, Search } from "lucide-react";
import DestinationCard from "../components/destinations/DestinationCard";
import PlaceDiscovery from "../components/discover/PlaceDiscovery";
import EmptyState from "../components/ui/EmptyState";
import Badge from "../components/ui/Badge";
import { destinations } from "../data/destinations";
import { inr } from "../lib/format";
import cx from "../lib/cx";

export default function Explore() {
  const [state, setState] = useState("All");
  const [term, setTerm] = useState("");

  const states = useMemo(() => ["All", ...new Set(destinations.map((d) => d.state))], []);

  const filtered = destinations.filter((destination) => {
    const matchesState = state === "All" || destination.state === state;
    const needle = term.trim().toLowerCase();
    const matchesTerm =
      !needle ||
      `${destination.name} ${destination.state} ${destination.blurb} ${destination.tags.join(" ")}`
        .toLowerCase()
        .includes(needle);
    return matchesState && matchesTerm;
  });

  return (
    <>
      <section className="border-b border-line bg-shell/50">
        <div className="mx-auto max-w-[1560px] px-5 py-9 lg:px-8 lg:py-12">
          <p className="eyebrow mb-2.5">Explore</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="max-w-[26ch] text-[30px] leading-[1.07] font-extrabold tracking-[-0.035em] text-ink sm:text-[38px]">
                Somewhere in India, worth the trip.
              </h1>
              <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-muted">
                Search any city, town or village and see what is actually there — then read the six places we
                would send a friend to, with the season, the going rate and the reason to bother.
              </p>
            </div>
            <Badge tone="demo" className="self-start sm:self-auto">
              Live places + estimates
            </Badge>
          </div>
        </div>
      </section>

      <PlaceDiscovery />

      <section className="mx-auto max-w-[1560px] px-5 py-7 lg:px-8">
        <div className="mb-4 border-t border-line pt-7">
          <p className="eyebrow mb-1.5">Editor's shortlist</p>
          <h2 className="text-[20px] leading-tight font-bold tracking-[-0.02em] text-ink sm:text-[24px]">
            Six places we know well.
          </h2>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {states.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setState(item)}
                aria-pressed={state === item}
                className={cx("chip", state === item && "chip-active")}
              >
                {item}
                <span className={cx("text-[10px]", state === item ? "text-cream/75" : "text-muted")}>
                  {item === "All" ? destinations.length : destinations.filter((d) => d.state === item).length}
                </span>
              </button>
            ))}
          </div>
          <div className="relative sm:w-64">
            <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <input
              className="input pl-8"
              placeholder="Search a place or a mood"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              aria-label="Search destinations"
            />
          </div>
        </div>

        <p className="mt-4 text-[11.5px] text-muted" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "destination" : "destinations"}
          {state !== "All" ? ` in ${state}` : ""}
          {term ? ` matching “${term}”` : ""}
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((destination) => (
            <DestinationCard key={destination.slug} destination={destination} />
          ))}
        </div>

        {!filtered.length && (
          <div className="mt-4">
            <EmptyState
              icon={Compass}
              title="Nothing matches that yet"
              action={
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    setState("All");
                    setTerm("");
                  }}
                >
                  Clear filters
                </button>
              }
            >
              Our demo list is small on purpose. Try “beach”, “tea” or “heritage”, or clear the search.
            </EmptyState>
          </div>
        )}

        <div className="mt-10 grid gap-6 border-t border-line pt-8 sm:grid-cols-3">
          <div>
            <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">If you have three days</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Fort Kochi. Everything worth seeing is within a 20-minute walk, and the ferry is the best value
              sightseeing in Kerala.
            </p>
            <Link to="/explore/fort-kochi" className="link-quiet mt-2 inline-block">
              Fort Kochi guide
            </Link>
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">If you have a week</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Land in Kochi, take the train to Varkala, then fly out of Thiruvananthapuram. Two bases, very little
              packing and unpacking.
            </p>
            <Link to="/explore/varkala" className="link-quiet mt-2 inline-block">
              Varkala guide
            </Link>
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">If you are on a budget</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Munnar and Wayanad are cheapest in the shoulder weeks of September and March. Rooms are around{" "}
              {inr(1800)} a night and the tea is the same.
            </p>
            <Link to="/plan" className="link-quiet mt-2 inline-block">
              Build the budget
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
