import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Bookmark,
  CalendarDays,
  Check,
  Compass,
  MapPin,
  Search,
  Star,
  UtensilsCrossed,
  X,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import SmartImage from "../components/ui/SmartImage";
import ImageCarousel from "../components/ui/ImageCarousel";
import { fetchLiveNearby, livePlaceToCard } from "../lib/nearby";
import TravelMap from "../components/map/TravelMap";
import CompareButton from "../components/compare/CompareButton";
import { attractions } from "../data/attractions";
import { destinations, destinationBySlug } from "../data/destinations";
import {
  BUDGET_OPTIONS,
  DIET_OPTIONS,
  EMPTY_FOOD_PREFERENCES,
  FOOD_TYPE_OPTIONS,
  foodDetails,
  foodPreferenceMatch,
} from "../data/foodDetails";
import { applyFoodSelection } from "../lib/itineraryEngine";
import { haversineKm, inr, duration } from "../lib/format";
import { readStore, writeStore } from "../lib/storage";
import { useTrip } from "../context/TripContext";
import { useProtectedAction } from "../lib/useProtectedAction";
import { useToast } from "../context/ToastContext";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const MEALS = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "snack", label: "Snacks" },
  { id: "dinner", label: "Dinner" },
  { id: "optional", label: "Optional" },
];

const PRICE_LABEL = { cheap: "Cheap", moderate: "Moderate", premium: "Premium" };

/** Same honest straight-line estimate the rest of the app uses. */
const walkMins = (meters) =>
  meters == null ? null : Math.max(1, Math.round((meters / 1000) * 12 + 2));

const foodPlaces = attractions
  .filter((place) => String(place.category || "").toLowerCase() === "food")
  .map((place) => {
    const details = foodDetails[place.id] || null;
    return {
      ...place,
      cuisine: details?.cuisine || [],
      diet: details?.diet || [],
      priceRange: details?.priceRange || null,
      foodTypes: details?.foodTypes || [],
      detailsStatus: details?.status || null,
      detailsNote: details?.note || null,
      image: place.image || null,
      images: details?.images || (place.image ? [place.image] : []),
    };
  });

function toggle(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export default function Eat() {
  // Food browsing is public. Adding a meal needs an account, and that action
  // never changes this page's metadata.
  useSeo({
    title: "Eat Where You Actually Want to Eat",
    description:
      "Curated restaurants, cafés and bakeries across the Yathrao destinations. Add a meal slot to your own plan.",
    path: "/eat",
  });
  const [params] = useSearchParams();
  const { trip, setTrip, budget } = useTrip();
  const toast = useToast();
  const protect = useProtectedAction();
  const [destination, setDestination] = useState(params.get("destination") || "All");
  const [term, setTerm] = useState("");
  const [cuisines, setCuisines] = useState([]);
  const [diets, setDiets] = useState([]);
  const [prices, setPrices] = useState([]);
  const [types, setTypes] = useState([]);
  const [sort, setSort] = useState("nearest");
  const [view, setView] = useState("list");
  const [shortlist, setShortlist] = useState([]);
  const [saved, setSaved] = useState(() => readStore("savedFood", []));
  const [adding, setAdding] = useState(null);
  const [mealSlot, setMealSlot] = useState("lunch");
  const [dayId, setDayId] = useState(trip.days[0]?.id || "");
  const [selectedId, setSelectedId] = useState(null);
  const [livePlaces, setLivePlaces] = useState([]);
  const [liveLoading, setLiveLoading] = useState(false);

  const anchor = destination === "All" ? null : destinationBySlug(
    destination.toLowerCase().replace(/\s+/g, "-"),
  ) || destinations.find((item) => item.name === destination);

  const availableCuisines = useMemo(
    () => [...new Set(foodPlaces.flatMap((place) => place.cuisine))].sort(),
    [],
  );

  const rows = useMemo(() => {
    const combined = destination === "All"
      ? foodPlaces
      : [
          ...foodPlaces.filter((place) => place.destination === destination),
          ...livePlaces.filter((place) => !foodPlaces.some((f) => f.name === place.name)),
        ];
    let list = combined;
    const needle = term.trim().toLowerCase();
    if (needle) {
      list = list.filter((place) =>
        `${place.name} ${place.summary} ${place.destination} ${place.cuisine.join(" ")}`
          .toLowerCase()
          .includes(needle),
      );
    }
    if (cuisines.length) list = list.filter((place) => place.cuisine.some((c) => cuisines.includes(c)));
    if (diets.length) list = list.filter((place) => place.diet.some((d) => diets.includes(d)));
    if (prices.length) list = list.filter((place) => prices.includes(place.priceRange));
    if (types.length) list = list.filter((place) => place.foodTypes.some((t) => types.includes(t)));

    const withDistance = list.map((place) => ({
      ...place,
      distanceM: anchor ? Math.round(haversineKm(anchor, place) * 1000) : null,
      matches: foodPreferenceMatch(place, {
        cuisine: cuisines,
        diet: diets,
        budget: prices,
        foodType: types,
      }).matches,
    }));

    withDistance.sort((a, b) => {
      if (sort === "price") {
        const order = { cheap: 1, moderate: 2, premium: 3 };
        return (order[a.priceRange] || 9) - (order[b.priceRange] || 9);
      }
      if (sort === "rating") return (b.rating || 0) - (a.rating || 0);
      if (sort === "name") return a.name.localeCompare(b.name);
      if (a.distanceM == null || b.distanceM == null) return a.name.localeCompare(b.name);
      return a.distanceM - b.distanceM;
    });
    return withDistance;
  }, [destination, term, cuisines, diets, prices, types, sort, anchor, livePlaces]);

  const mapPoints = useMemo(
    () =>
      rows.map((place) => ({
        ...place,
        category: place.name.toLowerCase().includes("cafe") || place.name.toLowerCase().includes("bakery")
          ? "cafe"
          : "restaurant",
      })),
    [rows],
  );

  const shortlisted = useMemo(
    () => foodPlaces.filter((place) => shortlist.includes(place.id)),
    [shortlist],
  );

  const saveForLater = (place) => {
    const next = saved.some((item) => item.id === place.id)
      ? saved.filter((item) => item.id !== place.id)
      : [place, ...saved].slice(0, 30);
    setSaved(next);
    writeStore("savedFood", next);
    toast(
      next.some((item) => item.id === place.id)
        ? `${place.name} saved for later.`
        : `${place.name} removed from saved places.`,
    );
  };

  const resetFilters = () => {
    setTerm("");
    setCuisines([]);
    setDiets([]);
    setPrices([]);
    setTypes([]);
    setDestination("All");
  };

  const openAdd = (place) => {
    const day = trip.days[0];
    setAdding(place);
    setMealSlot("lunch");
    setDayId(day?.id || "");
  };

  const commitAdd = () => {
    if (!adding) return;
    const doCommit = () => {
    const day = trip.days.find((entry) => entry.id === dayId) || trip.days[0];
    if (!day) {
      toast("Open the planner and add a day first.", "error");
      return;
    }
    const result = applyFoodSelection({
      day,
      place: adding,
      mealSlot,
      opts: {
        pace: day.pace || trip.pace || "balanced",
        dayStart: "09:00",
        endLimit: day.endLimit || "22:30",
      },
    });
    if (!result.ok) {
      toast(result.reason, "error");
      return;
    }
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((entry) =>
        entry.id === day.id ? { ...entry, stops: result.stops, capacity: result.capacity } : entry,
      ),
      updatedAt: new Date().toISOString(),
    }));
    setAdding(null);
    toast(
      `${adding.name} added to ${mealSlot === "optional" ? "an optional stop" : mealSlot} on day ${
        trip.days.findIndex((entry) => entry.id === day.id) + 1
      }${result.fits ? "" : ` — the day is tight: ${result.reason}`}`,
    );
  };

  protect(
    {
      title: "Sign in to add to your itinerary",
      description:
        "Create an account to save this food stop into your trip plan.",
    },
    doCommit,
  );
  };

  useEffect(() => {
    if (!anchor || destination === "All") {
      setLivePlaces([]);
      return;
    }
    let alive = true;
    setLiveLoading(true);
    fetchLiveNearby(
      { lat: anchor.lat, lng: anchor.lng },
      { radius: 5000, limit: 60 },
    )
      .then((result) => {
        if (!alive) return;
        const cards = (result.places || [])
          .map((place) => livePlaceToCard(place, { lat: anchor.lat, lng: anchor.lng }))
          .filter(Boolean)
          .filter((card) => card.category === "cafe" || card.category === "restaurant")
          .map((card) => ({
            ...card,
            cuisine: card.cuisine || [],
            diet: card.diet || [],
            priceRange: card.priceRange || null,
            foodTypes: card.foodTypes || [],
            detailsStatus: card.detailsStatus || "osm",
            detailsNote: "Live place from OpenStreetMap. Cuisine and prices are not verified.",
            image: (card.photos || [])[0] || null,
            images: card.photos || [],
            destination: destination,
            fee: card.fee || 0,
            summary: card.address || "Live place from OpenStreetMap.",
            lat: card.lat,
            lng: card.lng,
          }));
        setLivePlaces(cards);
      })
      .finally(() => {
        if (alive) setLiveLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [destination, anchor?.lat, anchor?.lng]);

  const activeFilters = cuisines.length + diets.length + prices.length + types.length;

  return (
    <>
      <PageHeader
        index="02"
        motif="Curated kitchens · no invented ratings, no invented prices"
        eyebrow="Food & cafés"
        title="Eat where you actually"
        accent="want to eat"
        description="Curated restaurants, cafés and bakeries around the places in the itinerary. Scan the list, shortlist what looks good, then put it into a real meal slot yourself."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Food & cafés" }]}
        action={
          <>
            <Badge tone="demo">Curated · no invented ratings</Badge>
            <Button to="/plan" variant="secondary" size="sm">
              <CalendarDays size={13} /> Open the planner
            </Button>
          </>
        }
        stats={[
          { label: "Curated places", value: foodPlaces.length },
          { label: "Showing", value: rows.length },
          { label: "Shortlisted", value: shortlist.length },
        ]}
      />

      <section className="mx-auto max-w-[1460px] px-5 py-7 lg:px-8">
        <div className="surface p-4 sm:p-5">
          <div className="grid gap-3 lg:grid-cols-[1.2fr_1.4fr_1.1fr_auto] lg:items-end">
            <div>
              <label className="label flex items-center gap-1.5" htmlFor="eat-destination">
                <MapPin size={11} className="text-sage" /> Where
              </label>
              <select
                id="eat-destination"
                className="input"
                value={destination}
                onChange={(event) => setDestination(event.target.value)}
              >
                <option value="All">All destinations</option>
                {[...new Set(foodPlaces.map((place) => place.destination))].map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label flex items-center gap-1.5" htmlFor="eat-search">
                <Search size={11} className="text-sage" /> Search
              </label>
              <input
                id="eat-search"
                className="input"
                placeholder="A café, a dish or a neighbourhood"
                value={term}
                onChange={(event) => setTerm(event.target.value)}
              />
            </div>

            <div>
              <p className="label">Show as</p>
              <div className="segmented w-full">
                {[
                  { id: "list", label: "List" },
                  { id: "map", label: "Map" },
                ].map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    data-active={view === option.id}
                    onClick={() => setView(option.id)}
                    className="flex-1"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            <Button variant="ghost" size="sm" onClick={resetFilters} className="self-end">
              <X size={13} /> Clear
            </Button>
          </div>

          <div className="mt-4 grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Cuisine", options: availableCuisines, value: cuisines, set: setCuisines },
              { label: "Diet", options: DIET_OPTIONS, value: diets, set: setDiets },
              { label: "Budget", options: BUDGET_OPTIONS, value: prices, set: setPrices },
              { label: "Food type", options: FOOD_TYPE_OPTIONS, value: types, set: setTypes },
            ].map((group) => (
              <fieldset key={group.label}>
                <legend className="label mb-1.5">{group.label}</legend>
                <div className="flex flex-wrap gap-1">
                  {group.options.map((option) => {
                    const active = group.value.includes(option);
                    return (
                      <button
                        key={option}
                        type="button"
                        onClick={() => group.set(toggle(group.value, option))}
                        aria-pressed={active}
                        className={cx(
                          "min-h-11 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold capitalize transition-colors sm:min-h-8 sm:px-2.5 sm:py-1 sm:text-[10.5px]",
                          active
                            ? "border-forest bg-forest text-cream"
                            : "border-line text-muted hover:border-sage hover:text-forest",
                        )}
                      >
                        {option.replace("-", " ")}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <p className="text-[11px] text-muted" aria-live="polite">
              {rows.length} {rows.length === 1 ? "place" : "places"}
              {destination !== "All" ? ` in ${destination}` : ""}
              {activeFilters ? ` · ${activeFilters} filters` : ""}
            </p>
            <div className="flex items-center gap-1.5">
              <span className="text-[10.5px] text-muted">Sort</span>
              {[
                { id: "nearest", label: "Nearest" },
                { id: "price", label: "Price" },
                { id: "rating", label: "Rating" },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSort(option.id)}
                  aria-pressed={sort === option.id}
                  className={cx(
                    "min-h-11 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors sm:min-h-8 sm:rounded-[6px] sm:px-2.5 sm:py-1 sm:text-[10.5px]",
                    sort === option.id
                      ? "border-forest bg-forest text-cream"
                      : "border-line text-muted hover:border-sage",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          {destination === "All" && sort === "nearest" ? (
            <p className="mt-1 text-[10px] text-muted">
              Pick a destination to sort by real distance from its centre.
            </p>
          ) : null}
        </div>

        {shortlist.length ? (
          <div className="mt-4 rounded-[10px] border border-line bg-sage-soft/35 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold tracking-[0.1em] text-forest uppercase">
                Shortlist · {shortlist.length}
              </p>
              <button
                type="button"
                onClick={() => setShortlist([])}
                className="text-[10.5px] font-semibold text-muted hover:text-forest"
              >
                Clear shortlist
              </button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {shortlisted.map((place) => (
                <span
                  key={place.id}
                  className="inline-flex min-h-11 items-center gap-1 rounded-full border border-line bg-surface py-1 pr-1 pl-3 text-[11.5px] font-semibold text-ink sm:min-h-0 sm:py-0.5 sm:pr-1.5 sm:pl-2.5 sm:text-[10.5px]"
                >
                  {place.name}
                  <button
                    type="button"
                    onClick={() => setShortlist(toggle(shortlist, place.id))}
                    aria-label={`Remove ${place.name} from the shortlist`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-[#a4471f] sm:h-5 sm:w-5"
                  >
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        ) : null}

        {view === "map" ? (
          <div className="mt-4">
            <TravelMap
              points={mapPoints}
              height="clamp(320px, 58vh, 520px)"
              selectedId={selectedId}
              onSelect={(point) => {
                setSelectedId(point.id);
                setShortlist((prev) => (prev.includes(point.id) ? prev : [...prev, point.id]));
              }}
              centre={anchor}
              emptyLabel="No food places match these filters."
              searchPlaceholder="Search cafés on the map"
            />
            <p className="mt-2 text-[10.5px] text-muted">
              Map data © OpenStreetMap contributors. Pins are placed at the curated coordinates, not a
              live business listing.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((place) => {
              const selected = shortlist.includes(place.id);
              const isSaved = saved.some((item) => item.id === place.id);
              const inTrip = trip.days
                .flatMap((day) => day.stops)
                .some((stop) => stop.attractionId === place.id && stop.selectedByUser);
              const tags = [...place.cuisine, ...place.diet].slice(0, 3);
              return (
                <article
                  key={place.id}
                  className={cx(
                    "group flex flex-col overflow-hidden rounded-[12px] border bg-surface transition-[border-color,box-shadow,transform] duration-300",
                    selected ? "border-sage/70 shadow-soft" : "border-line hover:border-sage/50 hover:shadow-soft",
                  )}
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-shell">
                    <ImageCarousel
                      images={place.images}
                      alt={place.name}
                      icon={UtensilsCrossed}
                      label="No photo published for this business"
                    />
                    <span className="absolute top-2.5 left-2.5 rounded-full bg-ground/95 px-2 py-0.5 text-[10.5px] font-bold tracking-[0.06em] text-ink uppercase">
                      {place.destination}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShortlist(toggle(shortlist, place.id))}
                      aria-pressed={selected}
                      aria-label={selected ? `Remove ${place.name} from shortlist` : `Shortlist ${place.name}`}
                      className={cx(
                        "absolute top-2 right-2 flex h-11 w-11 items-center justify-center rounded-full border transition-colors sm:h-7 sm:w-7",
                        selected
                          ? "border-forest bg-forest text-cream"
                          : "border-line bg-ground/95 text-muted hover:text-forest",
                      )}
                    >
                      <Check size={13} />
                    </button>
                    <CompareButton
                      kind="food"
                      item={{ ...place, id: place.id, name: place.name }}
                      compact
                      className="absolute top-2 right-16 sm:right-11"
                    />
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[14.5px] leading-snug font-bold tracking-[-0.01em] text-ink">
                        {place.name}
                      </h3>
                      {inTrip ? <Badge tone="forest">In your trip</Badge> : null}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold tracking-[0.04em] text-sage-strong uppercase">
                      {place.cuisine.length ? place.cuisine.join(" · ") : place.category}
                      {place.priceRange ? ` · ${PRICE_LABEL[place.priceRange]}` : ""}
                      {place.distanceM != null
                        ? ` · ${place.distanceM} m · ~${walkMins(place.distanceM)} min walk*`
                        : ""}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full border border-line bg-ground/60 px-2 py-0.5 text-[10.5px] font-medium capitalize text-muted"
                        >
                          {tag.replace("-", " ")}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 line-clamp-3 text-[12px] leading-relaxed text-muted">
                      {place.summary}
                    </p>

                    <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
                      <span>{place.fee > 0 ? `${inr(place.fee)} typical spend` : "Spend not verified"}</span>
                      <span>
                        {place.detailsStatus === "curated"
                          ? "Cuisine from a curated summary"
                          : "Details unverified"}
                      </span>
                      {place.rating ? (
                        <span className="flex items-center gap-0.5">
                          <Star size={10} className="fill-gold text-gold" /> {place.rating}
                        </span>
                      ) : (
                        <span>No rating available</span>
                      )}
                    </p>

                    <div className="mt-auto grid grid-cols-2 gap-2 border-t border-line pt-3 sm:flex sm:flex-wrap sm:items-center">
                      <Button size="xs" onClick={() => openAdd(place)} className="w-full sm:w-auto">
                        Add to a meal
                      </Button>
                      <Button size="xs" variant="secondary" onClick={() => saveForLater(place)} className="w-full sm:w-auto">
                        <Bookmark size={11} /> {isSaved ? "Saved" : "Save for later"}
                      </Button>
                      <button
                        type="button"
                        onClick={() => {
                          setView("map");
                          setSelectedId(place.id);
                        }}
                        className="col-span-2 inline-flex min-h-11 items-center justify-center gap-1 text-[11.5px] font-semibold text-forest hover:underline sm:col-span-1 sm:min-h-0 sm:text-[10.5px]"
                      >
                        <MapPin size={11} /> Map
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!rows.length && view === "list" ? (
          <div className="mt-4">
            <EmptyState
              icon={Compass}
              title="Nothing matches those filters"
              action={
                <Button variant="secondary" size="sm" onClick={resetFilters}>
                  Clear filters
                </Button>
              }
            >
              The food list is deliberately small: it only holds places with a curated record. Relax a
              filter or look in another destination.
            </EmptyState>
          </div>
        ) : null}

        <p className="mt-5 max-w-3xl text-[11px] leading-relaxed text-muted">
          Suggestions only. Nothing is added to the itinerary until you choose a meal slot. Ratings,
          photos, opening hours and prices appear only when the underlying record supplies them — an absent
          value is shown as absent, not guessed. *Walking times are straight-line estimates from the
          destination centre, not routed paths.
        </p>
      </section>

      {saved.length ? (
        <section className="mx-auto max-w-[1460px] px-5 pb-8 lg:px-8">
          <h2 className="h-sub border-t border-line pt-7">Saved for later</h2>
          <p className="mt-1 text-[11.5px] text-muted">Kept in this browser so you can come back to them.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {saved.map((place) => (
              <span
                key={place.id}
                className="inline-flex min-h-11 items-center gap-2 rounded-[8px] border border-line bg-surface py-1 pr-1 pl-3 text-[11.5px] text-ink sm:min-h-0 sm:py-1.5 sm:pr-1.5 sm:pl-2.5"
              >
                <span className="font-semibold">{place.name}</span>
                <span className="text-muted">{place.destination}</span>
                <button
                  type="button"
                  onClick={() => saveForLater(place)}
                  className="flex h-9 w-9 items-center justify-center rounded-full text-muted hover:text-[#a4471f] sm:h-5 sm:w-5"
                  aria-label={`Remove ${place.name}`}
                >
                  <X size={12} />
                </button>
              </span>
            ))}
          </div>
        </section>
      ) : null}

      <Modal
        open={Boolean(adding)}
        onClose={() => setAdding(null)}
        title={adding ? `Add ${adding.name}` : "Add a food stop"}
        description="Choose the day and the meal. Yathrao will check the day's neighbourhood and time budget before adding it."
        footer={
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[10.5px] text-muted">
              Planned food budget {inr((budget?.lines?.food || 0))} for the group
            </p>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <Button variant="ghost" size="sm" onClick={() => setAdding(null)}>
                Cancel
              </Button>
              <Button size="sm" onClick={commitAdd} disabled={!trip.days.length}>
                Add to itinerary
              </Button>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="eat-day">
              Day
            </label>
            <select
              id="eat-day"
              className="input"
              value={dayId}
              onChange={(event) => setDayId(event.target.value)}
              disabled={!trip.days.length}
            >
              {trip.days.map((day, index) => (
                <option key={day.id} value={day.id}>
                  Day {index + 1} · {day.zoneName || trip.destination || "no zone yet"}
                </option>
              ))}
            </select>
            {!trip.days.length ? (
              <p className="mt-1 text-[10.5px] text-[#a4471f]">
                There is no day yet. Open the planner and add a day first.
              </p>
            ) : null}
          </div>
          <fieldset>
            <legend className="label">Meal</legend>
            <div className="flex flex-wrap gap-1.5">
              {MEALS.map((meal) => (
                <button
                  key={meal.id}
                  type="button"
                  onClick={() => setMealSlot(meal.id)}
                  aria-pressed={mealSlot === meal.id}
                  className={cx(
                    "min-h-11 rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[11px]",
                    mealSlot === meal.id
                      ? "border-forest bg-forest text-cream"
                      : "border-line text-muted hover:border-sage",
                  )}
                >
                  {meal.label}
                </button>
              ))}
            </div>
          </fieldset>
          <p className="text-[11.5px] leading-relaxed text-muted">
            Selecting a different place for the same slot replaces the earlier choice; it never moves the day
            to another neighbourhood silently.
          </p>
        </div>
      </Modal>
    </>
  );
}
