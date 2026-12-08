import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  Loader2,
  Map as MapIcon,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import StayCard from "../components/stays/StayCard";
import StayDetail from "../components/stays/StayDetail";
import TravelMap from "../components/map/TravelMap";
import { toStayView } from "../components/stays/stayView";
import { cities } from "../data/cities";
import {
  haversineKm,
  inr,
  nightsBetween,
  plural,
  todayISO,
} from "../lib/format";
import { readStore, writeStore } from "../lib/storage";
import { apiGet } from "../lib/api";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import cx from "../lib/cx";
import PageHeaderMarks from "../components/ui/PageHeaderMarks";

const FILTERS = [
  { slug: "ac", label: "AC" },
  { slug: "attached_bathroom", label: "Attached bathroom" },
  { slug: "wifi", label: "Wi-Fi" },
  { slug: "family", label: "Family friendly" },
];

const MAX_SLIDER = 20000;

export default function Stays() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { trip, setStay } = useTrip();
  const toast = useToast();
  const mapRef = useRef(null);

  const initial = useMemo(
    () => ({
      location: searchParams.get("dest") || "Fort Kochi",
      checkIn: searchParams.get("checkIn") || todayISO(21),
      checkOut: searchParams.get("checkOut") || todayISO(24),
      adults: Number(searchParams.get("guests")) || 2,
      children: 0,
      rooms: 1,
      maxPrice: MAX_SLIDER,
      amenities: [],
      propertyType: "any",
      sort: "price",
    }),
    // Read the URL once on mount; later changes go through the form state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [form, setForm] = useState(initial);
  const [applied, setApplied] = useState(initial);
  const [status, setStatus] = useState("loading");
  const [results, setResults] = useState([]);
  const [meta, setMeta] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [highlighted, setHighlighted] = useState(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [shortlist, setShortlist] = useState(() => readStore("savedStays", []));

  const nights = nightsBetween(applied.checkIn, applied.checkOut);

  const itineraryStops = useMemo(() => {
    const seen = new Set();
    return trip.days
      .flatMap((day) => day.stops || [])
      .filter(
        (stop) =>
          stop.lat != null && stop.lng != null && !stop.isMeal && !stop.isRest,
      )
      .filter((stop) => {
        const key = `${stop.name}-${stop.lat}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [trip.days]);

  const fitFor = (stay) => {
    if (!itineraryStops.length || stay.lat == null || stay.lng == null)
      return null;
    const distances = itineraryStops.map((stop) => haversineKm(stay, stop));
    const avg =
      distances.reduce((sum, value) => sum + value, 0) / distances.length;
    const near = distances.filter((value) => value <= 2).length;
    const score = Math.max(
      20,
      Math.min(
        100,
        Math.round(100 - avg * 14 - (itineraryStops.length - near) * 3),
      ),
    );
    const reason =
      avg <= 1.2
        ? `walkable to most of the plan · avg ${avg.toFixed(1)} km`
        : near
          ? `${near}/${itineraryStops.length} planned stops within 2 km · avg ${avg.toFixed(1)} km`
          : `avg ${avg.toFixed(1)} km from the plan — plan on transport`;
    return { score, reason, avgKm: avg, near };
  };

  const toggleShortlist = (stay) => {
    const exists = shortlist.some((item) => item.id === stay.id);
    const next = exists
      ? shortlist.filter((item) => item.id !== stay.id)
      : [stay, ...shortlist].slice(0, 6);
    setShortlist(next);
    writeStore("savedStays", next);
    toast(
      exists
        ? `${stay.name} removed from the shortlist.`
        : `${stay.name} shortlisted for comparison.`,
    );
  };

  // When the map is open, plot the attractions around the same centre so a
  // traveller can see what a stay is actually near (Leaflet + OSM only).
  useEffect(() => {
    const centre = meta?.centre;
    if (!mapOpen || !centre) return undefined;
    const controller = new AbortController();
    let retry;
    const load = (attempt) => {
      apiGet(
        "/places/nearby",
        {
          lat: centre.lat,
          lng: centre.lng,
          radius: 3000,
          categories: "attraction,museum,historic,beach,park",
          limit: 40,
        },
        controller.signal,
      )
        .then((data) => {
          const places = data.places || [];
          setNearbyPlaces(places);
          // Overpass occasionally answers slowly on a cold mirror; one retry
          // is enough to avoid an empty layer on first open.
          if (!places.length && attempt < 1)
            retry = setTimeout(() => load(attempt + 1), 1500);
        })
        .catch((err) => {
          if (err.name === "AbortError") return;
          if (attempt < 1) retry = setTimeout(() => load(attempt + 1), 1500);
          else setNearbyPlaces([]);
        });
    };
    load(0);
    return () => {
      controller.abort();
      clearTimeout(retry);
    };
  }, [mapOpen, meta]);

  useEffect(() => {
    const controller = new AbortController();
    setStatus("loading");
    setError("");
    apiGet(
      "/accommodations/search",
      {
        destination: applied.location || undefined,
        checkIn: applied.checkIn,
        checkOut: applied.checkOut,
        adults: applied.adults,
        children: applied.children,
        rooms: applied.rooms,
        maxPrice: applied.maxPrice < MAX_SLIDER ? applied.maxPrice : undefined,
        amenities: applied.amenities,
        propertyType:
          applied.propertyType !== "any" ? applied.propertyType : undefined,
        sort: applied.sort,
        radiusKm: 10,
      },
      controller.signal,
    )
      .then((data) => {
        setMeta(data.meta);
        setResults((data.accommodations || []).map(toStayView));
        setStatus("ready");
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "We could not load stays just now.");
        setStatus("error");
      });
    return () => controller.abort();
  }, [applied]);

  const update = (key) => (event) => {
    const numeric = ["maxPrice", "adults", "children", "rooms"];
    const value = numeric.includes(key)
      ? Number(event.target.value)
      : event.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
    setError("");
  };

  const toggleAmenity = (slug) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(slug)
        ? prev.amenities.filter((a) => a !== slug)
        : [...prev.amenities, slug],
    }));
  };

  const apply = (event) => {
    event?.preventDefault();
    if (nightsBetween(form.checkIn, form.checkOut) < 1) {
      setError("Check-out needs to be at least one night after check-in.");
      return;
    }
    if (!form.location.trim()) {
      setError("Choose a destination — any Indian town or city works.");
      return;
    }
    setApplied(form);
    setSearchParams(
      {
        dest: form.location,
        checkIn: form.checkIn,
        checkOut: form.checkOut,
        guests: String(form.adults),
      },
      { replace: true },
    );
  };

  const changeSort = (event) => {
    const sort = event.target.value;
    setForm((prev) => ({ ...prev, sort }));
    setApplied((prev) => ({ ...prev, sort }));
  };

  const reset = () => {
    const fresh = {
      location: "Fort Kochi",
      checkIn: todayISO(21),
      checkOut: todayISO(24),
      adults: 2,
      children: 0,
      rooms: 1,
      maxPrice: MAX_SLIDER,
      amenities: [],
      propertyType: "any",
      sort: "price",
    };
    setForm(fresh);
    setApplied(fresh);
    setSearchParams({}, { replace: true });
    setError("");
    setHighlighted(null);
  };

  const addToTrip = (stay) => {
    setStay(stay);
    toast(
      stay.pricePerNight
        ? `${stay.name} added. ${stay.priceStatus === "estimated" ? "This is a curated estimate —" : ""} open the planner to see the budget.`
        : `${stay.name} added to your itinerary. No rate was published, so your budget is unchanged.`,
    );
  };

  const locate = (stay) => {
    setMapOpen(true);
    setHighlighted(stay.id);
    setTimeout(
      () =>
        mapRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "nearest",
        }),
      60,
    );
  };

  const pricedCount = results.filter((r) => r.pricePerNight).length;
  const unknownCount = results.length - pricedCount;

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-shell/50">
        <PageHeaderMarks />
        <div className="relative mx-auto max-w-[1560px] px-5 pt-9 pb-12 lg:px-8 lg:pt-12 lg:pb-14">
          <p className="eyebrow mb-2.5">Accommodation finder</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="max-w-[22ch] text-[30px] leading-[1.08] font-extrabold tracking-[-0.035em] text-ink sm:text-[38px]">
                A good room, at a price you can see.
              </h1>
              <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-muted">
                Real properties from OpenStreetMap, plus curated shortlists.
                Every card tells you whether a rate is live, cached, estimated
                or not published at all.
              </p>
            </div>
            <Badge tone="demo" className="self-start sm:self-auto">
              {meta?.providersUsed?.length
                ? `${meta.providersUsed.length} live provider`
                : "No booking API connected"}
            </Badge>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1560px] px-5 py-7 lg:px-8">
        <form
          onSubmit={apply}
          className="rounded-[12px] border border-line bg-surface p-4 shadow-soft"
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_0.8fr_0.7fr_0.7fr]">
            <div>
              <label
                className="label flex items-center gap-1.5"
                htmlFor="stay-location"
              >
                <MapPin size={11} className="text-sage" /> Where
              </label>
              <input
                id="stay-location"
                className="input"
                list="stay-cities"
                placeholder="Any town or city in India"
                value={form.location}
                onChange={update("location")}
              />
              <datalist id="stay-cities">
                {cities.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
            </div>
            <div>
              <label
                className="label flex items-center gap-1.5"
                htmlFor="stay-checkin"
              >
                <CalendarDays size={11} className="text-sage" /> Check-in
              </label>
              <input
                id="stay-checkin"
                type="date"
                className="input"
                min={todayISO()}
                value={form.checkIn}
                onChange={update("checkIn")}
              />
            </div>
            <div>
              <label
                className="label flex items-center gap-1.5"
                htmlFor="stay-checkout"
              >
                <CalendarDays size={11} className="text-sage" /> Check-out
              </label>
              <input
                id="stay-checkout"
                type="date"
                className="input"
                min={form.checkIn}
                value={form.checkOut}
                onChange={update("checkOut")}
              />
            </div>
            <div>
              <label
                className="label flex items-center gap-1.5"
                htmlFor="stay-guests"
              >
                <Users size={11} className="text-sage" /> Adults
              </label>
              <select
                id="stay-guests"
                className="input"
                value={form.adults}
                onChange={update("adults")}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="stay-children">
                Children
              </label>
              <select
                id="stay-children"
                className="input"
                value={form.children}
                onChange={update("children")}
              >
                {[0, 1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="stay-rooms">
                Rooms
              </label>
              <select
                id="stay-rooms"
                className="input"
                value={form.rooms}
                onChange={update("rooms")}
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 grid gap-4 border-t border-line pt-4 lg:grid-cols-[1.1fr_1.3fr_auto] lg:items-end">
            <div>
              <div className="mb-1.5 flex items-baseline justify-between">
                <label className="label mb-0" htmlFor="stay-price">
                  Max per night
                </label>
                <span className="text-[12px] font-bold text-forest">
                  {form.maxPrice >= MAX_SLIDER ? "Any" : inr(form.maxPrice)}
                </span>
              </div>
              <input
                id="stay-price"
                type="range"
                min="1000"
                max={MAX_SLIDER}
                step="500"
                value={form.maxPrice}
                onChange={update("maxPrice")}
                className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-line accent-forest"
                aria-valuetext={
                  form.maxPrice >= MAX_SLIDER
                    ? "Any price"
                    : `Up to ${inr(form.maxPrice)} a night`
                }
              />
              <div className="mt-1 flex justify-between text-[10px] text-muted">
                <span>₹1,000</span>
                <span>Any price</span>
              </div>
              <p className="mt-1 text-[10px] text-muted">
                Applies to published rates only. Properties without a published
                rate are hidden when a limit is set.
              </p>
            </div>

            <fieldset>
              <legend className="label mb-1.5 flex items-center gap-1.5">
                <SlidersHorizontal size={11} className="text-sage" /> Must have
              </legend>
              <div className="flex flex-wrap gap-1.5">
                {FILTERS.map((f) => {
                  const active = form.amenities.includes(f.slug);
                  return (
                    <button
                      key={f.slug}
                      type="button"
                      onClick={() => toggleAmenity(f.slug)}
                      aria-pressed={active}
                      className={cx("chip", active && "chip-active")}
                    >
                      {f.label}
                    </button>
                  );
                })}
              </div>
              <p className="mt-1 text-[10px] text-muted">
                Only properties whose source actually lists the amenity will
                match.
              </p>
              <div className="mt-2.5">
                <label className="label mb-1" htmlFor="stay-type">
                  Property type
                </label>
                <select
                  id="stay-type"
                  className="input input-sm"
                  value={form.propertyType}
                  onChange={update("propertyType")}
                >
                  <option value="any">Any type</option>
                  <option value="hotel">Hotel</option>
                  <option value="homestay">Homestay</option>
                  <option value="guesthouse">Guesthouse</option>
                  <option value="hostel">Hostel</option>
                  <option value="resort">Resort</option>
                </select>
              </div>
            </fieldset>

            <div className="flex items-center gap-2">
              <Button type="submit" size="md" className="flex-1 lg:flex-none">
                <Search size={15} />
                Search stays
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="md"
                onClick={reset}
                aria-label="Reset filters"
              >
                <RotateCcw size={15} />
              </Button>
            </div>
          </div>

          {error && (
            <p
              className="mt-3 text-[12px] font-semibold text-[#a4471f]"
              role="alert"
            >
              {error}
            </p>
          )}
        </form>

        <div className="mt-7 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-bold text-ink">
              {status === "ready" ? (
                <>
                  {meta?.total ?? results.length}{" "}
                  {(meta?.total ?? results.length) === 1 ? "stay" : "stays"}
                  {meta?.destination
                    ? ` near ${meta.destination.name}`
                    : applied.location
                      ? ` near ${applied.location}`
                      : " across India"}
                </>
              ) : status === "error" ? (
                "Could not load stays"
              ) : (
                "Finding stays…"
              )}
            </h2>
            <p className="mt-1 text-[12px] text-muted">
              {nights > 0
                ? `${nights} ${plural(nights, "night")}`
                : "No dates selected"}{" "}
              · {applied.adults + applied.children}{" "}
              {plural(applied.adults + applied.children, "guest")} ·{" "}
              {applied.rooms} {plural(applied.rooms, "room")}
              {meta?.hiddenForUnknownPrice
                ? ` · ${meta.hiddenForUnknownPrice} hidden (no published rate)`
                : ""}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant={mapOpen ? "soft" : "secondary"}
              size="sm"
              onClick={() => setMapOpen((v) => !v)}
              aria-pressed={mapOpen}
            >
              <MapIcon size={13} /> Map
            </Button>
            <label
              htmlFor="stay-sort"
              className="text-[11.5px] font-semibold text-muted"
            >
              Sort by
            </label>
            <select
              id="stay-sort"
              className="input input-sm w-auto py-1.5"
              value={form.sort}
              onChange={changeSort}
            >
              <option value="price">Lowest price</option>
              <option value="rating">Highest rating</option>
              <option value="distance">Closest to centre</option>
            </select>
          </div>
        </div>

        {mapOpen && (
          <div ref={mapRef} className="mt-4">
            <TravelMap
              points={[
                ...results.map((s) => ({
                  id: s.id,
                  name: s.name,
                  category: s.isCurated ? "guesthouse" : "hotel",
                  lat: s.lat,
                  lng: s.lng,
                  distanceM: Math.round(s.distanceKm * 1000),
                })),
                ...nearbyPlaces.map((p) => ({
                  id: `place-${p.id}`,
                  name: p.name,
                  category: p.category || "attraction",
                  lat: p.lat,
                  lng: p.lng,
                  distanceM: p.distanceM ?? null,
                })),
              ]}
              selectedId={highlighted}
              onSelect={(point) => {
                const stay = results.find((s) => s.id === point.id);
                if (stay) setSelected(stay);
              }}
              centre={meta?.centre}
              height="340px"
              emptyLabel="No stays to plot yet"
              onSearch={(q) =>
                toast(
                  `Searching stays for “${q}” — use the Where field above.`,
                  "info",
                )
              }
            />
            <p className="mt-1.5 text-[10.5px] text-muted">
              {results.length} properties and {nearbyPlaces.length} attractions
              nearby · coordinates from{" "}
              {meta?.providersUsed?.length ? "the booking provider and " : ""}
              OpenStreetMap. Click a stay pin for details.
            </p>
          </div>
        )}

        {shortlist.length ? (
          <section className="mt-4 rounded-[12px] border border-line bg-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[13.5px] font-bold text-ink">
                  Shortlist · {shortlist.length}
                </h2>
                <p className="mt-0.5 text-[10.5px] text-muted">
                  Compared on the same nights, with taxes only where a provider
                  states them.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShortlist([]);
                  writeStore("savedStays", []);
                }}
                className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-muted hover:text-[#a4471f]"
              >
                <X size={11} /> Clear
              </button>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {shortlist.map((stay) => {
                const fit = fitFor(stay);
                const total =
                  stay.pricePerNight && nights
                    ? stay.pricePerNight * nights
                    : null;
                return (
                  <article
                    key={stay.id}
                    className="rounded-[8px] border border-line bg-cream/40 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[12px] font-bold text-ink">
                          {stay.name}
                        </p>
                        <p className="text-[10px] text-muted">
                          {stay.type} · {stay.distanceKm} km from centre
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleShortlist(stay)}
                        aria-label={`Remove ${stay.name}`}
                        className="text-muted hover:text-[#a4471f]"
                      >
                        <X size={11} />
                      </button>
                    </div>
                    <p className="mt-2 text-[15px] font-extrabold text-forest">
                      {total
                        ? inr(total)
                        : stay.pricePerNight
                          ? `${inr(stay.pricePerNight)} / night`
                          : "Rate not published"}
                    </p>
                    <p className="text-[9.5px] text-muted">
                      {total
                        ? `${nights} ${plural(nights, "night")} total`
                        : "No total can be shown without a rate"}
                      {stay.taxesIncluded
                        ? " · taxes included"
                        : " · taxes may be extra"}
                    </p>
                    <p className="mt-1.5 text-[10px] leading-snug text-muted">
                      {fit
                        ? `Fit ${fit.score}/100 · ${fit.reason}`
                        : "Build an itinerary to score the location."}
                    </p>
                    <p className="mt-1 text-[9.5px] text-muted">
                      Cancellation:{" "}
                      {stay.cancellation
                        ? stay.cancellation
                        : "not supplied by the source"}
                      .
                    </p>
                    <div className="mt-2 flex gap-2">
                      <Button
                        size="xs"
                        variant="secondary"
                        onClick={() => setSelected(stay)}
                      >
                        Details
                      </Button>
                      <Button size="xs" onClick={() => addToTrip(stay)}>
                        Add to trip
                      </Button>
                    </div>
                  </article>
                );
              })}
            </div>
            {!itineraryStops.length ? (
              <p className="mt-2 text-[10px] text-muted">
                Itinerary fit appears once the trip has stops with coordinates.
              </p>
            ) : null}
          </section>
        ) : null}

        <div className="mt-4 space-y-3">
          {status === "loading" &&
            [0, 1, 2].map((i) => (
              <div
                key={i}
                className="grid gap-0 overflow-hidden rounded-[12px] border border-line bg-surface sm:grid-cols-[240px_1fr]"
              >
                <Skeleton className="h-44 rounded-none sm:h-full" />
                <div className="space-y-3 p-4">
                  <Skeleton className="h-5 w-2/5" />
                  <Skeleton className="h-3.5 w-1/3" />
                  <div className="flex gap-2 pt-2">
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-24 rounded-full" />
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </div>
                  <div className="flex items-end justify-between pt-4">
                    <Skeleton className="h-8 w-32" />
                    <Skeleton className="h-9 w-28" />
                  </div>
                </div>
              </div>
            ))}

          {status === "error" && (
            <EmptyState
              icon={Loader2}
              title="Something went wrong"
              action={
                <Button variant="secondary" size="sm" onClick={() => apply()}>
                  Try again
                </Button>
              }
            >
              {error}
            </EmptyState>
          )}

          {status === "ready" && meta?.total > results.length && (
            <p className="mb-2 text-[11.5px] text-muted">
              Showing the first {results.length} of {meta.total} matches. Narrow
              the filters to see the rest.
            </p>
          )}

          {status === "ready" && results.length === 0 && (
            <EmptyState
              icon={BedDouble}
              title="No stays match those filters"
              action={
                <Button variant="secondary" size="sm" onClick={reset}>
                  Clear filters
                </Button>
              }
            >
              {meta?.osmNotice
                ? meta.osmNotice.message
                : "Try raising the nightly budget, removing a must-have, or searching a nearby town."}
            </EmptyState>
          )}

          <div className="grid gap-3 2xl:grid-cols-2">
            {status === "ready" &&
              results.map((stay) => (
                <StayCard
                  key={stay.id}
                  stay={stay}
                  nights={nights}
                  selected={highlighted === stay.id}
                  onView={setSelected}
                  onSelect={addToTrip}
                  onLocate={locate}
                  onShortlist={toggleShortlist}
                  shortlisted={shortlist.some((item) => item.id === stay.id)}
                  fit={fitFor(stay)}
                  comparable
                />
              ))}
          </div>
        </div>

        {status === "ready" && results.length > 0 && (
          <div className="mt-5 space-y-2">
            <div className="rounded-[8px] border border-line bg-surface px-3.5 py-3">
              <p className="text-[11.5px] leading-relaxed text-muted">
                <span className="font-semibold text-ink">
                  Where these come from.
                </span>{" "}
                {meta?.providersUsed?.length
                  ? `Live offers via ${meta.providersUsed.join(", ")}. `
                  : "No hotel booking API is connected, so no property here shows a live rate. "}
                {unknownCount > 0
                  ? `${unknownCount} ${plural(unknownCount, "property", "properties")} come from OpenStreetMap, which publishes location and amenities but no prices. `
                  : ""}
                {results.some((r) => r.isCurated)
                  ? "Curated stays show an editorial estimate, clearly labelled and never presented as a live offer."
                  : ""}
              </p>
              {meta?.osmNotice && (
                <p className="mt-1.5 text-[11px] text-muted">
                  {meta.osmNotice.message}
                </p>
              )}
              <p className="mt-1.5 text-[10px] text-muted">
                Coordinates and place data © OpenStreetMap contributors (ODbL).
                Taxes and fees are shown only when a provider returns them.
              </p>
            </div>
            <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
              <ArrowUpRight size={13} /> Choose a stay to carry it into your
              trip budget.
            </p>
          </div>
        )}
      </section>

      <StayDetail
        stay={selected}
        nights={nights}
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        onSelect={(stay) => {
          addToTrip(stay);
          setSelected(null);
        }}
      />
    </>
  );
}
