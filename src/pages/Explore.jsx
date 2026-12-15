import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowUpRight, Bookmark, CalendarPlus, Compass, Map as MapIcon, Search, SlidersHorizontal, X } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import FilterDrawer from "../components/ui/FilterDrawer";
import DestinationCard from "../components/destinations/DestinationCard";
import CompareButton from "../components/compare/CompareButton";
import PlaceDiscovery from "../components/discover/PlaceDiscovery";
import TravelMap from "../components/map/TravelMap";
import { destinations, destinationBySlug } from "../data/destinations";
import { inr } from "../lib/format";
import { readRecentDestinations } from "../lib/recent";
import { readStore, writeStore } from "../lib/storage";
import { useToast } from "../context/ToastContext";
import { apiGet } from "../lib/api";
import cx from "../lib/cx";
import { useSeo, breadcrumbJsonLd } from "../lib/seo";

const BUDGETS = [
  { id: "all", label: "Any budget", test: () => true },
  { id: "under-2500", label: "Under ₹2,500", test: (d) => d.fromPrice < 2500 },
  { id: "2500-3000", label: "₹2,500 – 3,000", test: (d) => d.fromPrice >= 2500 && d.fromPrice <= 3000 },
  { id: "over-3000", label: "Above ₹3,000", test: (d) => d.fromPrice > 3000 },
];

const INTERESTS = ["Heritage", "Nature", "Food", "Architecture", "Beaches", "Museums"];

const SORTS = [
  { id: "recommended", label: "Recommended" },
  { id: "price-low", label: "Nightly rate: low to high" },
  { id: "price-high", label: "Nightly rate: high to low" },
  { id: "name", label: "Name A–Z" },
];

const MOODS = {
  slow: { q: "café" },
  coast: { interest: "Beaches" },
  hills: { interest: "Nature" },
  food: { interest: "Food" },
  heritage: { interest: "Heritage" },
  city: { q: "city" },
};

const matchesInterest = (destination, interest) => {
  const haystack = `${destination.tags.join(" ")} ${destination.blurb} ${destination.name}`.toLowerCase();
  if (interest === "Beaches") return /beach|cliff|coast|sea/.test(haystack);
  if (interest === "Food") return /food|café|cafe|cuisine|shack|tea/.test(haystack);
  if (interest === "Architecture") return /architecture|colonial|portuguese|church|fort|heritage/.test(haystack);
  if (interest === "Heritage") return /heritage|historic|colonial|fort|church|portuguese/.test(haystack);
  if (interest === "Museums") return /museum|gallery|art/.test(haystack);
  if (interest === "Nature") return /nature|wildlife|tea|hill|forest|trek|garden/.test(haystack);
  return haystack.includes(interest.toLowerCase());
};

export default function Explore() {
  useSeo({
    title: "Explore: Six Places Worth the Trip",
    description:
      "Six curated field guides for India — Fort Kochi, Munnar, Wayanad, Varkala, Bengaluru and Goa — with seasons, going rates and honest planning notes.",
    path: "/explore",
    jsonLd: breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Explore", path: "/explore" },
    ]),
  });
  const toast = useToast();
  const [params, setSearchParams] = useSearchParams();
  const initialMood = MOODS[params.get("mood")] || null;
  const [state, setState] = useState(params.get("state") || "All");
  const [budget, setBudget] = useState(params.get("budget") || "all");
  const [interest, setInterest] = useState(params.get("interest") || initialMood?.interest || "All");
  const [term, setTerm] = useState(params.get("q") || initialMood?.q || "");
  const [sort, setSort] = useState(params.get("sort") || "recommended");
  const [view, setView] = useState(params.get("view") === "map" ? "map" : "grid");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [mapCentre, setMapCentre] = useState(null);
  const [saved, setSaved] = useState(() => readStore("savedDestinations", []));
  const [recent, setRecent] = useState(() => readRecentDestinations());

  useEffect(() => {
    const nextMood = MOODS[params.get("mood")] || null;
    if (params.get("state")) setState(params.get("state"));
    if (params.get("budget")) setBudget(params.get("budget"));
    if (params.get("interest") || nextMood?.interest) {
      setInterest(params.get("interest") || nextMood?.interest || "All");
    }
    if (params.get("q") || nextMood?.q) setTerm(params.get("q") || nextMood?.q || "");
    if (params.get("sort")) setSort(params.get("sort"));
    if (params.get("view") === "map") setView("map");
  }, [params]);

  // Mirror the visible filters back into the URL, so a reload, a back step or
  // a shared link opens the same shortlist. Defaults stay out of the URL.
  useEffect(() => {
    const next = new URLSearchParams(params);
    const put = (key, value, fallback) => {
      if (!value || value === fallback) next.delete(key);
      else next.set(key, value);
    };
    put("state", state, "All");
    put("budget", budget, "all");
    put("interest", interest, "All");
    put("q", term, "");
    put("sort", sort, "recommended");
    put("view", view, "grid");
    if (next.toString() === params.toString()) return;
    setSearchParams(next, { replace: true });
  }, [state, budget, interest, term, sort, view, params, setSearchParams]);

  const states = useMemo(() => ["All", ...new Set(destinations.map((item) => item.state))], []);
  const budgetRule = BUDGETS.find((entry) => entry.id === budget) || BUDGETS[0];

  const filtered = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return destinations.filter((destination) => {
      const matchesState = state === "All" || destination.state === state;
      const matchesText =
        !needle ||
        `${destination.name} ${destination.state} ${destination.blurb} ${destination.tags.join(" ")}`
          .toLowerCase()
          .includes(needle);
      const matchesBudget = budgetRule.test(destination);
      const matchesTag = interest === "All" || matchesInterest(destination, interest);
      return matchesState && matchesText && matchesBudget && matchesTag;
    });
  }, [state, term, budget, interest, budgetRule]);

  const sorted = useMemo(() => {
    const list = [...filtered];
    if (sort === "price-low") return list.sort((a, b) => a.fromPrice - b.fromPrice);
    if (sort === "price-high") return list.sort((a, b) => b.fromPrice - a.fromPrice);
    if (sort === "name") return list.sort((a, b) => a.name.localeCompare(b.name));
    return list;
  }, [filtered, sort]);

  const mapPoints = filtered.map((destination) => ({
    id: destination.slug,
    name: destination.name,
    category: destination.tags.some((tag) => /beach/i.test(tag))
      ? "beach"
      : destination.tags.some((tag) => /hill|nature|wildlife|tea/i.test(tag))
        ? "park"
        : "historic",
    lat: destination.lat,
    lng: destination.lng,
    meta: `${destination.state} · from ${inr(destination.fromPrice)}`,
    summary: destination.blurb,
  }));

  const toggleSave = (destination) => {
    const next = saved.includes(destination.slug)
      ? saved.filter((slug) => slug !== destination.slug)
      : [...saved, destination.slug];
    setSaved(next);
    writeStore("savedDestinations", next);
    toast(
      next.includes(destination.slug)
        ? `${destination.name} saved. Find it on My Trips.`
        : `${destination.name} removed from saved destinations.`,
    );
  };

  const reset = () => {
    setState("All");
    setBudget("all");
    setInterest("All");
    setTerm("");
  };

  // Move the map to a searched place. A curated destination is used first, so
  // its exact pin is shown; anything else is looked up by name.
  const focusMap = async (value) => {
    const query = String(value ?? "").trim();
    if (query.length < 2) return;
    const local = destinations.find((destination) =>
      destination.name.toLowerCase().includes(query.toLowerCase()),
    );
    if (local) {
      setMapCentre({ lat: local.lat, lng: local.lng });
      setSelectedId(local.slug);
      toast(`Map moved to ${local.name}.`);
      return;
    }
    try {
      const found = await apiGet("/destinations/search", { q: query, limit: 1 });
      const first = found.suggestions?.[0];
      if (!first?.lat) {
        toast(`No Indian place matched “${query}”.`);
        return;
      }
      setMapCentre({ lat: first.lat, lng: first.lng });
      toast(`Map moved to ${first.name}.`);
    } catch {
      toast("Place search is unavailable right now.");
    }
  };

  const selected = filtered.find((destination) => destination.slug === selectedId) || null;
  const active = [state !== "All", budget !== "all", interest !== "All", Boolean(term)].filter(Boolean).length;

  const renderFilters = (prefix) => (
    <>
      <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <label className="label flex items-center gap-1.5" htmlFor={`${prefix}-search`}>
            <Search size={11} className="text-sage" /> Search
          </label>
          <input
            id={`${prefix}-search`}
            className="input"
            list={`${prefix}-suggestions`}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                focusMap(term);
              }
            }}
            placeholder="A place, a mood or a season"
            autoComplete="off"
          />
          <datalist id={`${prefix}-suggestions`}>
            {destinations.map((destination) => (
              <option key={destination.slug} value={destination.name}>
                {destination.state}
              </option>
            ))}
          </datalist>
        </div>
        <div>
          <label className="label flex items-center gap-1.5" htmlFor={`${prefix}-state`}>
            <SlidersHorizontal size={11} className="text-sage" /> State
          </label>
          <select
            id={`${prefix}-state`}
            className="input"
            value={state}
            onChange={(event) => setState(event.target.value)}
          >
            {states.map((item) => (
              <option key={item} value={item}>
                {item === "All" ? "All states" : item}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label" htmlFor={`${prefix}-budget`}>
            Starting nightly rate
          </label>
          <select
            id={`${prefix}-budget`}
            className="input"
            value={budget}
            onChange={(event) => setBudget(event.target.value)}
          >
            {BUDGETS.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
            Interest
          </span>
          <button
            type="button"
            onClick={() => setInterest("All")}
            aria-pressed={interest === "All"}
            className={cx("chip", interest === "All" && "chip-active")}
          >
            Everything
          </button>
          {INTERESTS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setInterest(item)}
              aria-pressed={interest === item}
              className={cx("chip", interest === item && "chip-active")}
            >
              {item}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={reset}
          className="text-[10.5px] font-semibold text-forest hover:underline disabled:text-muted"
          disabled={!active}
        >
          Clear {active ? `(${active})` : ""}
        </button>
      </div>
    </>
  );

  return (
    <>
      <PageHeader
        index="01"
        motif="Field guide · six places, honestly costed"
        eyebrow="Explore"
        title="Somewhere in India,"
        accent="worth the trip"
        description="Six places we know well, plus live place search for anywhere else. Read the season, the going rate and the reason to bother, then save it or turn it into a trip."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Explore" }]}
        action={<Badge tone="demo">Curated guides · honest estimates</Badge>}
        stats={[
          { label: "Guides", value: destinations.length },
          { label: "Matching", value: `${filtered.length} of ${destinations.length}` },
          { label: "Saved", value: saved.length },
        ]}
      />

      <PlaceDiscovery />

      <section className="mx-auto max-w-[1460px] px-5 py-8 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-line pt-7">
          <div>
            <p className="eyebrow mb-1.5">Editor&rsquo;s shortlist</p>
            <h2 className="font-display text-[25px] leading-tight text-ink sm:text-[29px]">
              Six places we would send a friend
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="sr-only" htmlFor="explore-sort">
              Sort destinations
            </label>
            <select
              id="explore-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="input input-sm w-auto py-1.5 text-[11.5px]"
            >
              {SORTS.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
            <div className="segmented">
              {[
                { id: "grid", label: "List", icon: Compass },
                { id: "map", label: "Map", icon: MapIcon },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  data-active={view === option.id}
                  onClick={() => setView(option.id)}
                  className="inline-flex items-center gap-1.5"
                >
                  <option.icon size={12} />
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 lg:hidden">
          <button
            type="button"
            onClick={() => setFiltersOpen(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-[12.5px] font-semibold text-ink transition-colors active:border-sage"
          >
            <SlidersHorizontal size={13} /> Filters
            {active ? (
              <span className="rounded-full bg-forest px-1.5 py-0.5 text-[9.5px] font-bold text-cream">
                {active}
              </span>
            ) : null}
          </button>
          <span className="text-[11px] text-muted">
            {filtered.length} {filtered.length === 1 ? "place" : "places"}
          </span>
        </div>

        <div className="surface mt-4 hidden p-4 lg:block">{renderFilters("desktop")}</div>

        <FilterDrawer
          open={filtersOpen}
          onClose={() => setFiltersOpen(false)}
          activeCount={active}
          onClear={reset}
          footer="The shortlist is deliberately small. Live search above covers the rest of India."
        >
          {renderFilters("mobile")}
        </FilterDrawer>

        {active ? (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
              Applied
            </span>
            {[
              state !== "All" && { key: "state", label: state, clear: () => setState("All") },
              budget !== "all" && {
                key: "budget",
                label: budgetRule.label,
                clear: () => setBudget("all"),
              },
              interest !== "All" && {
                key: "interest",
                label: interest,
                clear: () => setInterest("All"),
              },
              Boolean(term) && {
                key: "term",
                label: `“${term}”`,
                clear: () => setTerm(""),
              },
            ]
              .filter(Boolean)
              .map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  aria-label={`Remove ${chip.label} filter`}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink transition-colors hover:border-sage hover:text-forest"
                >
                  {chip.label}
                  <X size={11} className="text-muted" />
                </button>
              ))}
          </div>
        ) : null}

        <p className="mt-3 text-[11px] text-muted" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? "destination" : "destinations"}
          {state !== "All" ? ` in ${state}` : ""}
          {budget !== "all" ? ` · ${budgetRule.label.toLowerCase()}` : ""}
          {interest !== "All" ? ` · ${interest.toLowerCase()}` : ""}
          {term ? ` · “${term}”` : ""}
          {saved.length ? ` · ${saved.length} saved` : ""}
        </p>

        {view === "map" ? (
          <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_0.8fr]">
            <TravelMap
              points={mapPoints}
              height="480px"
              selectedId={selectedId}
              onSelect={(point) => setSelectedId(point.id)}
              fitKey={`${state}-${interest}-${budget}-${term}`}
              centre={mapCentre}
              searchLocally={false}
              onSearch={focusMap}
              searchPlaceholder="Search a destination on the map"
              emptyLabel="No destination matches these filters."
            />
            {selected ? (
              <div className="surface overflow-hidden">
                <img src={selected.image} alt={selected.imageAlt} className="h-40 w-full object-cover" />
                <div className="p-4">
                  <p className="eyebrow">{selected.state} · {selected.season}</p>
                  <h3 className="mt-1 font-display text-[23px] leading-tight text-ink">{selected.name}</h3>
                  <p className="mt-2 text-[12px] leading-relaxed text-muted">{selected.blurb}</p>
                  <p className="mt-2 text-[11px] text-muted">
                    From {inr(selected.fromPrice)} a night · {selected.idealNights} nights suggested
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button to={`/explore/${selected.slug}`} size="sm" variant="secondary">
                      Read the guide
                    </Button>
                    <Button to={`/start?destination=${encodeURIComponent(selected.name)}`} size="sm">
                      <CalendarPlus size={12} /> Plan it
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="surface flex flex-col justify-center p-5">
                <p className="text-[13px] font-bold text-ink">Pick a pin</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  Select a destination to open its short guide. The map only shows the destinations that
                  pass the current filters.
                </p>
                <p className="mt-3 text-[10px] text-muted">Map © OpenStreetMap contributors.</p>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sorted.map((destination, cardIndex) => {
              const isSaved = saved.includes(destination.slug);
              return (
                <div
                  key={destination.slug}
                  className="relative animate-rise"
                  style={{ animationDelay: `${Math.min(cardIndex, 8) * 40}ms` }}
                >
                  <DestinationCard destination={destination} />
                  <div className="absolute top-3 right-3 z-10 flex gap-1.5">
                    <CompareButton kind="destination" item={destination} compact />
                    <button
                      type="button"
                      onClick={() => toggleSave(destination)}
                      aria-pressed={isSaved}
                      aria-label={isSaved ? `Remove ${destination.name} from saved` : `Save ${destination.name}`}
                      className={cx(
                        "flex h-10 w-10 items-center justify-center rounded-full border shadow-soft transition-colors sm:h-7 sm:w-7",
                        isSaved
                          ? "border-forest bg-forest text-cream"
                          : "border-line bg-ground/95 text-forest hover:border-sage",
                      )}
                    >
                      <Bookmark size={12} />
                    </button>
                  </div>
                  <Link
                    to={`/start?destination=${encodeURIComponent(destination.name)}`}
                    className="touch-always-visible absolute right-3 bottom-3 z-10 inline-flex items-center gap-1 rounded-full border border-line bg-ground/95 px-2.5 py-1 text-[10px] font-bold text-forest shadow-soft transition-opacity duration-300 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  >
                    <CalendarPlus size={10} /> Add to a trip
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        {!filtered.length ? (
          <div className="mt-4">
            <EmptyState
              icon={Compass}
              title="Nothing matches that yet"
              action={
                <Button variant="secondary" size="sm" onClick={reset}>
                  Clear filters
                </Button>
              }
            >
              The curated list is small on purpose. Try “beach”, “tea” or “heritage”, widen the nightly
              budget, or search any place above.
            </EmptyState>
          </div>
        ) : null}

        {recent.length ? (
          <section className="mt-10 border-t border-line pt-8">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="eyebrow mb-1.5">On this device</p>
                <h2 className="font-display text-[23px] leading-tight text-ink">Recently viewed</h2>
              </div>
              <Link to="/" className="text-[11px] font-semibold text-forest hover:underline">
                Back home
              </Link>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {recent
                .map(destinationBySlug)
                .filter(Boolean)
                .filter((destination, index, list) => list.findIndex((item) => item.slug === destination.slug) === index)
                .slice(0, 4)
                .map((destination) => (
                  <Link
                    key={destination.slug}
                    to={`/explore/${destination.slug}`}
                    className="group flex items-center gap-3 rounded-[9px] border border-line bg-surface p-2 transition-colors hover:border-sage/60"
                  >
                    <span className="relative h-12 w-14 shrink-0 overflow-hidden rounded-[6px] bg-shell">
                      <img
                        src={destination.image}
                        alt=""
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.05]"
                      />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-[12px] font-bold text-ink">{destination.name}</span>
                      <span className="block truncate text-[10px] text-muted">{destination.state}</span>
                    </span>
                    <ArrowUpRight size={12} className="ml-auto shrink-0 text-sage" />
                  </Link>
                ))}
            </div>
          </section>
        ) : null}

        <div className="mt-10 grid gap-6 border-t border-line pt-8 sm:grid-cols-3">
          {[
            {
              kicker: "If you have three days",
              copy: "Fort Kochi. Everything worth seeing is within a 20-minute walk, and the ferry is the best value sightseeing in Kerala.",
              to: "/explore/fort-kochi",
              link: "Fort Kochi guide",
            },
            {
              kicker: "If you have a week",
              copy: "Land in Kochi, take the train to Varkala, then fly out of Thiruvananthapuram. Two bases, very little packing and unpacking.",
              to: "/explore/varkala",
              link: "Varkala guide",
            },
            {
              kicker: "If you are on a budget",
              copy: "Munnar and Wayanad are cheapest in the shoulder weeks of September and March. Rooms start near ₹1,800 and the tea is the same.",
              to: "/budget",
              link: "Build the budget",
            },
          ].map((entry) => (
            <div key={entry.kicker}>
              <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">
                {entry.kicker}
              </p>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">{entry.copy}</p>
              <Link to={entry.to} className="link-quiet mt-2 inline-flex items-center gap-1">
                {entry.link} <ArrowUpRight size={11} />
              </Link>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
