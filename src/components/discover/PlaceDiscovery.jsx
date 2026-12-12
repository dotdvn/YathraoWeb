import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Loader2, MapPin, Plus, Search } from "lucide-react";
import TravelMap from "../map/TravelMap";
import Button from "../ui/Button";
import EmptyState from "../ui/EmptyState";
import Skeleton from "../ui/Skeleton";
import { useTrip } from "../../context/TripContext";
import { useToast } from "../../context/ToastContext";
import { apiGet } from "../../lib/api";
import cx from "../../lib/cx";

const CATEGORY_CHIPS = [
  { slug: "attraction", label: "Attractions" },
  { slug: "museum", label: "Museums" },
  { slug: "historic", label: "Heritage" },
  { slug: "beach", label: "Beaches" },
  { slug: "park", label: "Parks" },
  { slug: "temple", label: "Temples" },
  { slug: "church", label: "Churches" },
  { slug: "mosque", label: "Mosques" },
  { slug: "restaurant", label: "Restaurants" },
  { slug: "cafe", label: "Cafés" },
  { slug: "market", label: "Markets" },
  { slug: "station", label: "Stations" },
];

const DEFAULT_CATEGORIES = [
  "attraction",
  "museum",
  "historic",
  "beach",
  "park",
  "temple",
  "church",
  "mosque",
  "restaurant",
  "cafe",
];

const RADII = [
  { value: 1500, label: "1.5 km" },
  { value: 3000, label: "3 km" },
  { value: 6000, label: "6 km" },
  { value: 12000, label: "12 km" },
];

/**
 * Universal place discovery: any Indian destination, filtered by category and
 * radius, synchronised between the map and the list.
 */
export default function PlaceDiscovery() {
  const { addStop, trip } = useTrip();
  const toast = useToast();
  const [term, setTerm] = useState("");
  const [placeName, setPlaceName] = useState("Fort Kochi");
  const [centre, setCentre] = useState(null);
  const [radius, setRadius] = useState(3000);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [places, setPlaces] = useState([]);
  const [meta, setMeta] = useState(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState(null);
  const [slow, setSlow] = useState(false);
  const requestRef = useRef(0);

  const selected = useMemo(
    () => places.find((p) => p.id === selectedId) || null,
    [places, selectedId],
  );

  const sourceLabel = meta?.provider === "google" ? "Google Places" : "OpenStreetMap";

  const loadNearby = useCallback(
    async (target, cats, r) => {
      const ticket = ++requestRef.current;
      setStatus("loading");
      setError("");
      setSlow(false);
      const slowTimer = setTimeout(() => setSlow(true), 6000);
      try {
        const data = await apiGet("/places/nearby", {
          lat: target.lat,
          lng: target.lng,
          radius: r,
          categories: cats,
          limit: 120,
        });
        if (ticket !== requestRef.current) return;
        setPlaces(data.places || []);
        setMeta(data.meta);
        setStatus("ready");
        setSelectedId(null);
      } catch (err) {
        if (ticket !== requestRef.current) return;
        setError(err.message || "The places index is unavailable right now.");
        setStatus("error");
      } finally {
        clearTimeout(slowTimer);
        setSlow(false);
      }
    },
    [],
  );

  const search = useCallback(
    async (name) => {
      const query = String(name || "").trim();
      if (query.length < 2) {
        setError("Type at least two letters of a town, city or landmark.");
        return;
      }
      const ticket = ++requestRef.current;
      setStatus("loading");
      setError("");
      setSlow(false);
      const slowTimer = setTimeout(() => setSlow(true), 6000);
      try {
        const found = await apiGet("/destinations/search", { q: query, limit: 1 });
        if (ticket !== requestRef.current) return;
        const first = found.suggestions?.[0];
        if (!first?.lat) {
          setStatus("ready");
          setPlaces([]);
          setMeta(null);
          setError(`No Indian destination matched “${query}”. Try a town, city or landmark.`);
          return;
        }
        setPlaceName(first.name);
        const target = { lat: first.lat, lng: first.lng };
        setCentre(target);
        clearTimeout(slowTimer);
        await loadNearby(target, categories, radius);
      } catch (err) {
        if (ticket !== requestRef.current) return;
        setError(err.message || "Search failed.");
        setStatus("error");
      } finally {
        clearTimeout(slowTimer);
        setSlow(false);
      }
    },
    [categories, radius, loadNearby],
  );

  // Start with a real destination so the section is never an empty promise.
  useEffect(() => {
    const controller = new AbortController();
    apiGet("/destinations/search", { q: "Fort Kochi", limit: 1 }, controller.signal)
      .then((found) => {
        const first = found.suggestions?.[0];
        if (first?.lat) {
          setCentre({ lat: first.lat, lng: first.lng });
          return apiGet(
            "/places/nearby",
            {
              lat: first.lat,
              lng: first.lng,
              radius: 3000,
              categories: DEFAULT_CATEGORIES,
              limit: 120,
            },
            controller.signal,
          );
        }
        return null;
      })
      .then((data) => {
        if (!data) {
          setStatus("ready");
          return;
        }
        setPlaces(data.places || []);
        setMeta(data.meta);
        setStatus("ready");
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setError(err.message || "Could not load the places index.");
        setStatus("error");
      });
    return () => controller.abort();
  }, []);

  const toggleCategory = (slug) => {
    setCategories((prev) => {
      const next = prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug];
      if (!next.length) return prev;
      if (centre) loadNearby(centre, next, radius);
      return next;
    });
  };

  const changeRadius = (value) => {
    setRadius(value);
    if (centre) loadNearby(centre, categories, value);
  };

  const addToTrip = (place) => {
    const day = trip.days[trip.days.length - 1];
    if (!day) return;
    addStop(day.id, {
      name: place.name,
      category: place.category,
      lat: place.lat,
      lng: place.lng,
      address: place.address,
      source: place.source,
      sourceId: place.sourceId,
      duration: 60,
      fee: null,
    });
    toast(`${place.name} added to ${trip.name}. Opening hours are unverified unless shown.`);
  };

  const points = places.map((p) => ({
    id: p.id,
    name: p.name,
    category: p.category,
    lat: p.lat,
    lng: p.lng,
    distanceM: p.distanceM,
  }));

  return (
    <section className="mx-auto max-w-[1560px] px-5 pt-9 pb-2 lg:px-8">
      <div className="rounded-[14px] border border-line bg-surface p-4 shadow-soft sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="eyebrow mb-1.5">Search anywhere in India</p>
            <h2 className="text-[20px] leading-tight font-bold tracking-[-0.02em] text-ink sm:text-[24px]">
              Find real places, then put them on the map.
            </h2>
            <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-muted">
              Cities, villages, beaches, temples, museums, cafés and stations — from {sourceLabel}, with the
              source and attribution attached to every result.
            </p>
          </div>
          <span className="text-[10.5px] font-semibold text-muted">
            {meta?.count != null ? `${meta.count} places` : "Live index"}
            {meta?.degraded ? " · fallback area" : ""}
          </span>
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            search(term);
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row"
        >
          <div className="relative flex-1">
            <Search size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
            <input
              className="input pl-9"
              placeholder="Try Jaipur, Gokarna, Majuli, Shillong…"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
              aria-label="Search any Indian destination"
            />
          </div>
          <Button type="submit" size="md" disabled={status === "loading"}>
            {status === "loading" ? <Loader2 size={15} className="animate-spin" /> : <Search size={15} />}
            Search places
          </Button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {CATEGORY_CHIPS.map((c) => {
            const active = categories.includes(c.slug);
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => toggleCategory(c.slug)}
                aria-pressed={active}
                className={cx("chip", active && "chip-active")}
              >
                {c.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <p className="text-[11px] text-muted">
            Around <span className="font-semibold text-ink">{placeName}</span>
            {meta?.centre && (
              <>
                {" "}
                · {meta.centre.lat.toFixed(3)}, {meta.centre.lng.toFixed(3)}
              </>
            )}
          </p>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="text-[10.5px] text-muted">Within</span>
            {RADII.map((r) => (
              <button
                key={r.value}
                type="button"
                onClick={() => changeRadius(r.value)}
                aria-pressed={radius === r.value}
                className={cx(
                  "rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition-colors",
                  radius === r.value
                    ? "border-forest bg-forest text-cream"
                    : "border-line text-muted hover:border-sage hover:text-forest",
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {meta?.degraded && (
          <p className="mt-2 rounded-[6px] border border-terra/30 bg-terra-soft/60 px-2.5 py-1.5 text-[11px] text-[#7d4a2a]">
            {meta.notice}
          </p>
        )}

        {error && (
          <p className="mt-3 text-[11.5px] font-semibold text-[#a4471f]" role="alert">
            {error}
          </p>
        )}

        <div className="mt-4 grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <TravelMap
              points={points}
              selectedId={selectedId}
              onSelect={(point) => setSelectedId(point.id)}
              centre={centre}
              height="360px"
              emptyLabel={status === "loading" ? "Loading places…" : "No places in this view yet"}
              onSearch={(q) => {
                const hit = places.find((p) => p.name.toLowerCase().includes(String(q).toLowerCase()));
                if (hit) {
                  setSelectedId(hit.id);
                  return;
                }
                search(q);
              }}
              searchLocally={false}
            />
            <p className="mt-1.5 text-[9.5px] leading-relaxed text-muted">
              {meta?.attribution ? (
                <span dangerouslySetInnerHTML={{ __html: meta.attribution }} />
              ) : (
                meta?.provider === "google"
                  ? "Powered by Google"
                  : "Places © OpenStreetMap contributors (ODbL)"
              )}
              {meta?.cache?.hit
                ? ` · cached ${new Date(meta.cache.fetchedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
                : ""}
            </p>
          </div>

          <div className="rounded-[10px] border border-line bg-ground/40 p-3">
            {selected ? (
              <>
                <p className="text-[10px] font-bold tracking-[0.1em] text-sage-strong uppercase">
                  {selected.category}
                </p>
                <h3 className="mt-1 text-[15px] leading-snug font-bold text-ink">{selected.name}</h3>
                <p className="mt-1 flex items-start gap-1 text-[11px] text-muted">
                  <MapPin size={11} className="mt-0.5 shrink-0" />
                  {selected.address || selected.area || "Address not published"}
                </p>
                <dl className="mt-2.5 space-y-1 text-[11px]">
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">From centre</dt>
                    <dd className="font-semibold text-ink">
                      {selected.distanceM != null
                        ? selected.distanceM < 1000
                          ? `${selected.distanceM} m`
                          : `${(selected.distanceM / 1000).toFixed(1)} km`
                        : "—"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Opening hours</dt>
                    <dd className="text-right font-semibold text-ink">
                      {selected.openingHours
                        ? typeof selected.openingHours === "string"
                          ? selected.openingHours
                          : "Listed"
                        : "Not published"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted">Rating</dt>
                    <dd className="font-semibold text-ink">
                      {selected.rating ? `${selected.rating} (${selected.ratingCount || 0})` : "Not published"}
                    </dd>
                  </div>
                </dl>
                {selected.website && (
                  <a
                    href={selected.website}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-forest hover:underline"
                  >
                    Website <ExternalLink size={10} />
                  </a>
                )}
                <Button size="sm" className="mt-3 w-full" onClick={() => addToTrip(selected)}>
                  <Plus size={13} /> Add to my trip
                </Button>
                <p className="mt-1.5 text-[9.5px] leading-relaxed text-muted">
                  Hours come from the source as-is; “not published” means we do not know, not that it is closed.
                </p>
              </>
            ) : (
              <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 text-center">
                <MapPin size={20} className="text-sage" strokeWidth={1.4} />
                <p className="text-[11.5px] leading-relaxed text-muted">
                  Pick a pin or a place below to see its details and add it to your itinerary.
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-4">
          {status === "loading" && places.length === 0 && (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="rounded-[8px] border border-line bg-surface p-3">
                  <Skeleton className="h-3.5 w-2/3" />
                  <Skeleton className="mt-2 h-3 w-1/2" />
                  <Skeleton className="mt-3 h-7 w-24" />
                </div>
              ))}
            </div>
          )}

          {status === "loading" && slow && (
            <p className="mt-2 text-[11px] text-muted">
              The places index is slow right now — this can take up to a minute. The result is cached afterwards.
            </p>
          )}

          {status === "ready" && !places.length && !error && (
            <EmptyState
              icon={Search}
              title="Nothing in this radius"
              action={
                <Button size="sm" variant="secondary" onClick={() => changeRadius(12000)}>
                  Widen to 12 km
                </Button>
              }
            >
              Try a wider radius or fewer category filters.
            </EmptyState>
          )}

          {status === "ready" && places.length > 0 && (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {places.slice(0, 60).map((place) => (
                <li
                  key={place.id}
                  className={cx(
                    "rounded-[8px] border bg-surface p-3 transition-colors",
                    selectedId === place.id ? "border-sage/70 bg-sage-soft/30" : "border-line",
                  )}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedId(place.id)}
                    className="w-full text-left"
                  >
                    <p className="line-clamp-1 text-[12.5px] font-bold text-ink">{place.name}</p>
                    <p className="mt-0.5 text-[10.5px] text-muted">
                      {place.category}
                      {place.distanceM != null
                        ? ` · ${place.distanceM < 1000 ? `${place.distanceM} m` : `${(place.distanceM / 1000).toFixed(1)} km`}`
                        : ""}
                    </p>
                  </button>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => addToTrip(place)}
                      className="text-[10.5px] font-semibold text-forest hover:underline"
                    >
                      + Add to trip
                    </button>
                    {place.openingHours ? (
                      <span className="max-w-[55%] truncate text-[9.5px] text-muted" title={String(place.openingHours)}>
                        {String(place.openingHours)}
                      </span>
                    ) : (
                      <span className="text-[9.5px] text-muted">hours unknown</span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {status === "ready" && places.length > 60 && (
            <p className="mt-2 text-[10.5px] text-muted">
              Showing 60 of {places.length} places. Narrow the categories or radius for a shorter list.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
