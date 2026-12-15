import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  Loader2,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Users,
  X,
} from "lucide-react";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import StayCard from "../components/stays/StayCard";
import StayDetail from "../components/stays/StayDetail";
import StaysMap from "../components/map/StaysMap";
import { toStayView } from "../components/stays/stayView";
import { cities } from "../data/cities";
import { haversineKm, inr, nightsBetween, plural, todayISO } from "../lib/format";
import { readStore, writeStore } from "../lib/storage";
import { apiGet } from "../lib/api";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import cx from "../lib/cx";
import { useSeo, breadcrumbJsonLd } from "../lib/seo";

const FILTERS = [
  { slug: "ac", label: "AC" },
  { slug: "attached_bathroom", label: "Attached bathroom" },
  { slug: "wifi", label: "Wi-Fi" },
  { slug: "breakfast", label: "Breakfast" },
  { slug: "family", label: "Family friendly" },
];

const MAX_SLIDER = 20000;

const shortDate = (iso) =>
  iso
    ? new Date(`${iso}T12:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
    : "";

const RATINGS = [
  { value: "", label: "Any rating" },
  { value: "3", label: "3.0 +" },
  { value: "4", label: "4.0 +" },
  { value: "4.5", label: "4.5 +" },
];

const DISTANCES = [
  { value: "", label: "Any distance" },
  { value: "1", label: "Within 1 km" },
  { value: "2", label: "Within 2 km" },
  { value: "5", label: "Within 5 km" },
];

const defaultForm = () => ({
  location: "Fort Kochi",
  checkIn: todayISO(21),
  checkOut: todayISO(24),
  adults: 2,
  children: 0,
  rooms: 1,
  maxPrice: MAX_SLIDER,
  amenities: [],
  propertyType: "any",
  minRating: "",
  maxDistanceKm: "",
  freeCancellation: false,
  sort: "price",
});

const SORT_VALUES = ["price", "rating", "distance"];
const TYPE_VALUES = ["hotel", "homestay", "guesthouse", "hostel", "resort"];
const RATING_VALUES = ["3", "4", "4.5"];
const DISTANCE_VALUES = ["1", "2", "5"];

const pick = (value, allowed) => (allowed.includes(value) ? value : "");

// The filters live in the URL, so a reload, a back step or a shared link opens
// the same search. Only values that differ from the defaults get a key.
const paramsFromForm = (next) => {
  const search = new URLSearchParams({
    dest: next.location,
    checkIn: next.checkIn,
    checkOut: next.checkOut,
    guests: String(next.adults),
  });
  if (next.children > 0) search.set("children", String(next.children));
  if (next.rooms > 1) search.set("rooms", String(next.rooms));
  if (next.sort !== "price") search.set("sort", next.sort);
  if (next.maxPrice < MAX_SLIDER) search.set("max", String(next.maxPrice));
  if (next.amenities.length) search.set("amenities", next.amenities.join(","));
  if (next.propertyType !== "any") search.set("type", next.propertyType);
  if (next.minRating) search.set("rating", next.minRating);
  if (next.maxDistanceKm) search.set("distance", next.maxDistanceKm);
  if (next.freeCancellation) search.set("cancel", "1");
  return search;
};

const formFromParams = (search) => {
  const price = Number(search.get("max"));
  const amenities = (search.get("amenities") || "")
    .split(",")
    .filter((slug) => FILTERS.some((filter) => filter.slug === slug));
  return {
    children: Number(search.get("children")) || 0,
    sort: pick(search.get("sort") || "", SORT_VALUES) || "price",
    maxPrice: price >= 1000 && price < MAX_SLIDER ? price : MAX_SLIDER,
    amenities,
    propertyType: pick(search.get("type") || "", TYPE_VALUES) || "any",
    minRating: pick(search.get("rating") || "", RATING_VALUES),
    maxDistanceKm: pick(search.get("distance") || "", DISTANCE_VALUES),
    freeCancellation: search.get("cancel") === "1",
  };
};

export default function Stays() {
  useSeo({
    title: "Find Stays with Real Rates",
    description:
      "Compare rooms, homestays and guesthouses across India. Rates show live, cached or estimated status, with cancellation terms and a total for your dates.",
    path: "/stays",
    jsonLd: breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Stays", path: "/stays" },
    ]),
    // The search params (dates, guests, filters) do not change the page's
    // subject, so the canonical stays on /stays and the page stays one URL.
  });

  const [searchParams, setSearchParams] = useSearchParams();
  const { trip, setStay } = useTrip();
  const toast = useToast();
  const initialStayId = useRef(searchParams.get("stay"));
  const listRef = useRef(null);

  const initial = useMemo(
    () => ({
      ...defaultForm(),
      ...formFromParams(searchParams),
      location: searchParams.get("dest") || "Fort Kochi",
      checkIn: searchParams.get("checkIn") || todayISO(21),
      checkOut: searchParams.get("checkOut") || todayISO(24),
      adults: Number(searchParams.get("guests")) || 2,
      rooms: Number(searchParams.get("rooms")) || 1,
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
  const [hovered, setHovered] = useState(null);
  const [previewId, setPreviewId] = useState(null);
  const [mobileView, setMobileView] = useState("hotels");
  const [filtersOpen, setFiltersOpen] = useState(false);
  // On a phone the search form is a full screen tall. After the first search it
  // folds into one summary line so the first hotel is visible.
  const [formOpen, setFormOpen] = useState(true);
  const [area, setArea] = useState(null);
  const [shortlist, setShortlist] = useState(() => readStore("savedStays", []));

  const nights = nightsBetween(applied.checkIn, applied.checkOut);

  const itineraryStops = useMemo(() => {
    const seen = new Set();
    return trip.days
      .flatMap((day) => day.stops || [])
      .filter(
        (stop) => stop.lat != null && stop.lng != null && !stop.isMeal && !stop.isRest,
      )
      .filter((stop) => {
        const key = `${stop.name}-${stop.lat}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
  }, [trip.days]);

  const fitFor = (stay) => {
    if (!itineraryStops.length || stay.lat == null || stay.lng == null) return null;
    const distances = itineraryStops.map((stop) => haversineKm(stay, stop));
    const avg = distances.reduce((sum, value) => sum + value, 0) / distances.length;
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
        minRating: applied.minRating || undefined,
        maxDistanceKm: applied.maxDistanceKm || undefined,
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

  // A shared link (?stay=<id>) opens that hotel once its list row is loaded.
  useEffect(() => {
    const wanted = initialStayId.current;
    if (!wanted || status !== "ready" || selected) return;
    initialStayId.current = null;
    const found = results.find((item) => item.id === wanted);
    if (found) {
      setSelected(found);
      setPreviewId(found.id);
    }
  }, [status, results, selected]);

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

  const toggleFreeCancellation = () => {
    setForm((prev) => ({ ...prev, freeCancellation: !prev.freeCancellation }));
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
    setArea(null);
    setPreviewId(null);
    setFiltersOpen(false);
    setApplied(form);
    setFormOpen(false);
    setSearchParams(paramsFromForm(form), { replace: true });
  };

  const changeSort = (event) => {
    const sort = event.target.value;
    setForm((prev) => ({ ...prev, sort }));
    setApplied((prev) => ({ ...prev, sort }));
    // Sort alone changes the URL here: filter edits still wait for Search.
    const next = paramsFromForm(applied);
    if (sort === "price") next.delete("sort");
    else next.set("sort", sort);
    setSearchParams(next, { replace: true });
  };

  const reset = () => {
    const fresh = defaultForm();
    setForm(fresh);
    setApplied(fresh);
    setSearchParams({}, { replace: true });
    setError("");
    setHovered(null);
    setPreviewId(null);
    setSelected(null);
    setArea(null);
    setFormOpen(true);
  };

  const openStay = (stay) => {
    if (!stay) return;
    setSelected(stay);
    setPreviewId(stay.id);
    const next = paramsFromForm(applied);
    next.set("stay", stay.id);
    setSearchParams(next, { replace: true });
  };

  const closeStay = () => {
    initialStayId.current = null;
    setSelected(null);
    const next = new URLSearchParams(searchParams);
    next.delete("stay");
    setSearchParams(next, { replace: true });
  };

  const addToTrip = (stay) => {
    setStay(stay);
    toast(
      stay.pricePerNight
        ? `${stay.name} added.${stay.priceStatus === "estimated" ? " This is a curated estimate —" : ""} Open the planner to see the budget.`
        : `${stay.name} added to your itinerary. No rate was published, so your budget is unchanged.`,
    );
  };

  const previewFromMap = (stay) => {
    if (!stay) {
      setPreviewId(null);
      return;
    }
    setPreviewId(stay.id);
    const node = document.getElementById(`stay-${stay.id}`);
    node?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  const locate = (stay) => {
    setPreviewId(stay.id);
    setMobileView("map");
  };

  const visibleResults = useMemo(() => {
    let list = results;
    if (applied.freeCancellation) {
      list = list.filter(
        (stay) =>
          stay.offerCount > 0 &&
          (stay.offers || []).some((offer) => offer.freeCancellation === true),
      );
    }
    if (area) {
      list = list.filter(
        (stay) =>
          Number.isFinite(Number(stay.lat)) &&
          Number.isFinite(Number(stay.lng)) &&
          Number(stay.lat) >= area.south &&
          Number(stay.lat) <= area.north &&
          Number(stay.lng) >= area.west &&
          Number(stay.lng) <= area.east,
      );
    }
    return list;
  }, [results, applied.freeCancellation, area]);

  const previewStay = useMemo(
    () => visibleResults.find((stay) => stay.id === previewId) || null,
    [visibleResults, previewId],
  );

  const pricedCount = visibleResults.filter((r) => r.pricePerNight).length;
  const unknownCount = visibleResults.length - pricedCount;
  const place = meta?.destination?.name || applied.location || "India";
  const detailsQuery = {
    destination: applied.location,
    checkIn: applied.checkIn,
    checkOut: applied.checkOut,
    adults: applied.adults,
    children: applied.children,
    rooms: applied.rooms,
  };
  // Key the map fit to the results, not the form. A new search keeps the old
  // list on screen while it loads, so a form-based key would fit the map to the
  // previous city and never move again.
  const mapFitKey = `${applied.location}|${results.length}|${results[0]?.id || ""}|${results[results.length - 1]?.id || ""}`;
  const activeFilterCount =
    applied.amenities.length +
    (applied.propertyType !== "any" ? 1 : 0) +
    (applied.minRating ? 1 : 0) +
    (applied.maxDistanceKm ? 1 : 0) +
    (applied.freeCancellation ? 1 : 0) +
    (form.maxPrice < MAX_SLIDER ? 1 : 0);

  const editingFilterCount =
    form.amenities.length +
    (form.propertyType !== "any" ? 1 : 0) +
    (form.minRating ? 1 : 0) +
    (form.maxDistanceKm ? 1 : 0) +
    (form.freeCancellation ? 1 : 0) +
    (form.maxPrice < MAX_SLIDER ? 1 : 0);

  const mapPanel = (
    <StaysMap
      stays={visibleResults}
      hoveredId={hovered}
      onHover={setHovered}
      preview={previewStay}
      onPreview={previewFromMap}
      onOpen={openStay}
      areaActive={Boolean(area)}
      onSearchArea={(bounds) => {
        setArea(bounds);
        setHovered(null);
        toast("Showing stays inside the map area.", "info");
      }}
      onClearArea={() => setArea(null)}
      fitKey={mapFitKey}
      height="100%"
      emptyLabel={
        status === "loading"
          ? "Finding stays…"
          : "No published coordinates match these filters."
      }
    />
  );

  return (
    <>
      <div className="lg:h-[calc(100dvh-68px)] lg:overflow-hidden">
        {/* Mobile Hotels / Map switch */}
        <div className="sticky top-[68px] z-40 border-b border-line bg-ground/95 backdrop-blur-md lg:hidden">
          <div className="flex items-center gap-2 px-4 py-2">
            <div className="segmented" role="group" aria-label="Show hotels or map">
              <button
                type="button"
                data-active={mobileView === "hotels"}
                aria-pressed={mobileView === "hotels"}
                onClick={() => setMobileView("hotels")}
              >
                Hotels
              </button>
              <button
                type="button"
                data-active={mobileView === "map"}
                aria-pressed={mobileView === "map"}
                onClick={() => setMobileView("map")}
              >
                Map
              </button>
            </div>
                              <p className="ml-auto truncate text-[11px] text-muted" aria-live="polite">
              {status === "ready"
                ? `${visibleResults.length} ${plural(visibleResults.length, "stay")} · ${place}`
                : "Finding stays…"}
            </p>
          </div>
        </div>

        <div className="lg:flex lg:h-full">
          {/* LEFT: results */}
          <section
            className={cx(
              "bg-ground lg:flex lg:h-full lg:w-[45%] lg:min-w-0 lg:flex-col lg:border-r lg:border-line",
              mobileView === "map" && "hidden lg:flex",
            )}
          >
            <div className="border-b border-line bg-surface/90 px-4 pt-3 pb-3 lg:shrink-0 lg:px-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="eyebrow">Stay finder</p>
                  <h1 className="mt-1 line-clamp-2 font-display text-[20px] leading-[1.12] text-ink sm:text-[23px]">
                    {status === "ready" ? (
                      <>
                        {visibleResults.length}{" "}
                        {plural(visibleResults.length, "stay")} near{" "}
                        <span className="text-forest">{place}</span>
                      </>
                    ) : status === "error" ? (
                      "Could not load stays"
                    ) : (
                      "Finding stays…"
                    )}
                  </h1>
                  <p className="mt-0.5 text-[11px] text-muted">
                    {nights > 0 ? `${nights} ${plural(nights, "night")}` : "No dates"} ·{" "}
                    {applied.adults + applied.children}{" "}
                    {plural(applied.adults + applied.children, "guest")} ·{" "}
                    {applied.rooms} {plural(applied.rooms, "room")}
                  </p>
                </div>

              </div>

              {!formOpen ? (
                <div className="mt-2.5 flex items-center justify-between gap-2 rounded-[8px] border border-line bg-ground/60 px-3 py-2 lg:hidden">
                  <p className="min-w-0 truncate text-[11.5px] text-muted">
                    <span className="font-semibold text-ink">{applied.location}</span>{" · "}
                    {shortDate(applied.checkIn)} to {shortDate(applied.checkOut)}{" · "}
                    {applied.adults + applied.children}{" "}
                    {plural(applied.adults + applied.children, "guest")}
                  </p>
                  <button
                    type="button"
                    onClick={() => setFormOpen(true)}
                    className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-[11px] font-semibold text-forest hover:border-sage hover:bg-sage-soft"
                  >
                    Edit
                  </button>
                </div>
              ) : null}

              <form onSubmit={apply} className={cx("mt-2.5", !formOpen && "hidden lg:block")}>
                <div className="grid gap-2 sm:grid-cols-[1.5fr_1fr_1fr]">
                  <div>
                    <label className="label mb-1 flex items-center gap-1.5" htmlFor="stay-location">
                      <MapPin size={10} className="text-sage" /> Where
                    </label>
                    <input
                      id="stay-location"
                      className="input input-sm"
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
                    <label className="label mb-1 flex items-center gap-1.5" htmlFor="stay-checkin">
                      <CalendarDays size={10} className="text-sage" /> Check-in
                    </label>
                    <input
                      id="stay-checkin"
                      type="date"
                      className="input input-sm"
                      min={todayISO()}
                      value={form.checkIn}
                      onChange={update("checkIn")}
                    />
                  </div>
                  <div>
                    <label className="label mb-1 flex items-center gap-1.5" htmlFor="stay-checkout">
                      <CalendarDays size={10} className="text-sage" /> Check-out
                    </label>
                    <input
                      id="stay-checkout"
                      type="date"
                      className="input input-sm"
                      min={form.checkIn}
                      value={form.checkOut}
                      onChange={update("checkOut")}
                    />
                  </div>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
                  <div>
                    <label className="label mb-1 flex items-center gap-1.5" htmlFor="stay-guests">
                      <Users size={10} className="text-sage" /> Adults
                    </label>
                    <select
                      id="stay-guests"
                      className="input input-sm"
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
                    <label className="label mb-1" htmlFor="stay-children">
                      Children
                    </label>
                    <select
                      id="stay-children"
                      className="input input-sm"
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
                    <label className="label mb-1" htmlFor="stay-rooms">
                      Rooms
                    </label>
                    <select
                      id="stay-rooms"
                      className="input input-sm"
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
                  <div className="col-span-3 flex items-end sm:col-span-1">
                    <Button
                      type="submit"
                      size="sm"
                      className="min-h-11 w-full sm:w-auto"
                      aria-label="Search stays"
                    >
                      <Search size={14} />
                      Search
                    </Button>
                  </div>
                </div>

                <div className="mt-2 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setFiltersOpen((value) => !value)}
                    aria-expanded={filtersOpen}
                    aria-controls="stay-filters"
                    className={cx("chip min-h-8 py-1 text-[11px]", filtersOpen && "chip-active")}
                  >
                    <SlidersHorizontal size={12} />
                    Filters
                    {editingFilterCount ? ` · ${editingFilterCount}` : ""}
                  </button>
                  <button
                    type="button"
                    onClick={reset}
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-muted hover:text-forest"
                  >
                    <RotateCcw size={11} /> Reset
                  </button>
                </div>

                {filtersOpen ? (
                  <div
                    id="stay-filters"
                    className="mt-2 space-y-3 rounded-[9px] border border-line bg-ground/50 p-2.5"
                  >
                    <div>
                      <div className="mb-1 flex items-baseline justify-between">
                        <label className="label mb-0" htmlFor="stay-price">
                          Max per night
                        </label>
                        <span className="text-[11px] font-bold text-forest">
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
                      <p className="mt-1 text-[9.5px] text-muted">
                        Hidden when no rate is published and a limit is set.
                      </p>
                    </div>

                    <fieldset>
                      <legend className="label mb-1.5">Must have</legend>
                      <div className="flex flex-wrap gap-1.5">
                        {FILTERS.map((f) => {
                          const active = form.amenities.includes(f.slug);
                          return (
                            <button
                              key={f.slug}
                              type="button"
                              onClick={() => toggleAmenity(f.slug)}
                              aria-pressed={active}
                              className={cx("chip min-h-8 py-1 text-[11px]", active && "chip-active")}
                            >
                              {f.label}
                            </button>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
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
                      <div>
                        <label className="label mb-1" htmlFor="stay-rating">
                          Guest rating
                        </label>
                        <select
                          id="stay-rating"
                          className="input input-sm"
                          value={form.minRating}
                          onChange={update("minRating")}
                        >
                          {RATINGS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="label mb-1" htmlFor="stay-distance">
                          Distance
                        </label>
                        <select
                          id="stay-distance"
                          className="input input-sm"
                          value={form.maxDistanceKm}
                          onChange={update("maxDistanceKm")}
                        >
                          {DISTANCES.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <span className="label mb-1 block">Booking terms</span>
                        <button
                          type="button"
                          onClick={toggleFreeCancellation}
                          aria-pressed={form.freeCancellation}
                          className={cx(
                            "chip min-h-8 py-1 text-[11px]",
                            form.freeCancellation && "chip-active",
                          )}
                        >
                          Free cancellation
                        </button>
                      </div>
                    </div>
                  </div>
                ) : null}

                {error && (
                  <p className="mt-2 text-[11.5px] font-semibold text-[#a4471f]" role="alert">
                    {error}
                  </p>
                )}
              </form>

              {/* Screen readers hear the search status, which the visible
                  heading and count change without announcing. */}
              <p className="sr-only" role="status" aria-live="polite">
                {status === "loading"
                  ? "Finding stays…"
                  : status === "error"
                    ? "Stays could not be loaded."
                    : `${visibleResults.length} ${plural(visibleResults.length, "stay")} found near ${place}.`}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2 border-b border-line bg-ground px-4 py-2 lg:px-5">
              <p className="text-[11px] font-semibold text-ink" aria-live="polite">
                {status === "ready" ? `${visibleResults.length} shown` : "—"}
              </p>
              {area ? (
                <button
                  type="button"
                  onClick={() => setArea(null)}
                  className="inline-flex items-center gap-1 rounded-full border border-forest/25 bg-sage-soft px-2 py-0.5 text-[10px] font-semibold text-forest"
                >
                  In map area <X size={10} />
                </button>
              ) : null}
              <div className="ml-auto flex items-center gap-1.5">
                <label htmlFor="stay-sort" className="text-[10.5px] font-semibold text-muted">
                  Sort
                </label>
                <select
                  id="stay-sort"
                  className="input input-sm w-auto py-1 text-[11.5px]"
                  value={form.sort}
                  onChange={changeSort}
                >
                  <option value="price">Lowest price</option>
                  <option value="rating">Highest rating</option>
                  <option value="distance">Closest to centre</option>
                </select>
              </div>
            </div>

            <div ref={listRef} className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
              <div className="space-y-2.5 p-3 lg:p-4">
                {shortlist.length ? (
                  <details className="rounded-[9px] border border-line bg-surface px-2.5 py-2">
                    <summary className="cursor-pointer text-[11.5px] font-bold text-ink">
                      Shortlist · {shortlist.length}
                    </summary>
                    <ul className="mt-2 space-y-1.5">
                      {shortlist.map((stay) => (
                        <li key={stay.id} className="flex items-center gap-2">
                          <span className="min-w-0 flex-1 truncate text-[11px] font-semibold text-ink">
                            {stay.name}
                          </span>
                          <span className="shrink-0 text-[10.5px] font-bold text-forest">
                            {stay.pricePerNight ? `${inr(stay.pricePerNight)}/n` : "No rate"}
                          </span>
                          <button
                            type="button"
                            onClick={() => openStay(stay)}
                            className="shrink-0 text-[10px] font-semibold text-forest hover:underline"
                          >
                            Compare
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleShortlist(stay)}
                            aria-label={`Remove ${stay.name} from the shortlist`}
                            className="shrink-0 text-muted hover:text-[#a4471f]"
                          >
                            <X size={10} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </details>
                ) : null}

                {status === "loading" &&
                  [0, 1, 2, 3, 4].map((i) => (
                    <div
                      key={i}
                      className="grid grid-cols-[124px_1fr] overflow-hidden rounded-[11px] border border-line bg-surface"
                    >
                      <Skeleton className="h-full min-h-[132px] rounded-none" />
                      <div className="space-y-2 p-2.5">
                        <Skeleton className="h-4 w-3/5" />
                        <Skeleton className="h-3 w-2/5" />
                        <div className="flex gap-1.5 pt-1">
                          <Skeleton className="h-5 w-14 rounded-full" />
                          <Skeleton className="h-5 w-16 rounded-full" />
                        </div>
                        <Skeleton className="mt-3 h-5 w-24" />
                      </div>
                    </div>
                  ))}

                {status === "error" && (
                  <EmptyState
                    icon={Loader2}
                    title="Something went wrong"
                    compact
                    action={
                      <Button variant="secondary" size="sm" onClick={() => apply()}>
                        Try again
                      </Button>
                    }
                  >
                    {error}
                  </EmptyState>
                )}

                {status === "ready" && results.length > 0 && visibleResults.length === 0 && (
                  <EmptyState
                    icon={BedDouble}
                    title={area ? "No stays in this map area" : "No stays match those filters"}
                    compact
                    action={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => (area ? setArea(null) : reset())}
                      >
                        {area ? "Show all results" : "Clear filters"}
                      </Button>
                    }
                  >
                    {area
                      ? "Pan or zoom the map to a busier area, then search this area again. Your full result list is still saved."
                      : applied.freeCancellation
                        ? "The hotel provider publishes no cancellation terms in this list for these dates, so the filter cannot confirm any property. Open a hotel to see terms per offer, or remove the filter."
                        : meta?.osmNotice
                          ? meta.osmNotice.message
                          : "Try raising the nightly budget, removing a must-have, or searching a nearby town."}
                  </EmptyState>
                )}

                {status === "ready" && results.length === 0 && (
                  <EmptyState
                    icon={BedDouble}
                    title="No stays found"
                    compact
                    action={
                      <Button variant="secondary" size="sm" onClick={reset}>
                        Clear filters
                      </Button>
                    }
                  >
                    {meta?.osmNotice
                      ? meta.osmNotice.message
                      : "Try another destination, other dates, or a wider nightly budget."}
                  </EmptyState>
                )}

                {status === "ready" &&
                  visibleResults.map((stay) => (
                    <StayCard
                      key={stay.id}
                      stay={stay}
                      nights={nights}
                      dense
                      selected={previewId === stay.id}
                      hovered={hovered === stay.id}
                      onHover={setHovered}
                      onView={openStay}
                      onSelect={addToTrip}
                      onLocate={locate}
                      onShortlist={toggleShortlist}
                      shortlisted={shortlist.some((item) => item.id === stay.id)}
                      fit={fitFor(stay)}
                      comparable
                    />
                  ))}

                {status === "ready" && meta?.total > results.length && (
                  <p className="text-[10.5px] text-muted">
                    Showing the first {results.length} of {meta.total} matches. Narrow the filters
                    to see the rest.
                  </p>
                )}

                {status === "ready" && results.length > 0 && (
                  <div className="space-y-1.5 rounded-[9px] border border-line bg-surface px-3 py-2.5">
                    <p className="text-[11px] leading-relaxed text-muted">
                      <span className="font-semibold text-ink">Where these come from.</span>{" "}
                      {meta?.providersUsed?.length
                        ? `Live offers via ${meta.providersUsed.join(", ")}. `
                        : "Rates here are curated samples, not live offers. "}
                      Markers show the lowest published nightly rate for your dates.
                    </p>
                    {unknownCount > 0 && (
                      <p className="text-[10.5px] text-muted">
                        {unknownCount}{" "}
                        {plural(unknownCount, "property", "properties")} carry no live rate. They
                        stay in the list and show a &ldquo;No rate&rdquo; marker.
                      </p>
                    )}
                    {meta?.providerErrors?.length ? (
                      <p className="text-[10.5px] font-semibold text-terra-strong">
                        Hotel provider problem: {meta.providerErrors[0].message}
                        {meta.providerErrors[0].retryable ? " Try the search again." : ""}
                      </p>
                    ) : null}
                    {meta?.cache?.serpapi?.stale && (
                      <p className="text-[10.5px] font-semibold text-terra-strong">
                        The provider did not answer just now, so this list is a saved copy from{" "}
                        {new Date(meta.cache.serpapi.fetchedAt).toLocaleString("en-IN", {
                          day: "numeric",
                          month: "short",
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                        . Open a hotel to try for a fresh price.
                      </p>
                    )}
                    {meta?.osmNotice && (
                      <p className="text-[10.5px] text-muted">{meta.osmNotice.message}</p>
                    )}
                    <p className="flex items-start gap-1.5 text-[10px] text-muted">
                      <ArrowUpRight size={11} className="mt-0.5 shrink-0" />
                      Open a hotel to compare every booking site. The booking is completed with the
                      provider.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* RIGHT: map */}
          <section
            className={cx(
              "relative min-w-0 lg:flex lg:h-full lg:w-[55%] lg:flex-col",
              mobileView === "hotels" ? "hidden lg:flex" : "block",
            )}
          >
            <div className="h-[calc(100dvh-176px)] min-h-[380px] w-full lg:h-full lg:min-h-0">
              {mapPanel}
            </div>
          </section>
        </div>
      </div>

      <StayDetail
        stay={selected}
        query={detailsQuery}
        open={Boolean(selected)}
        onClose={closeStay}
        onSelect={(stay) => {
          addToTrip(stay);
          closeStay();
        }}
      />
    </>
  );
}
