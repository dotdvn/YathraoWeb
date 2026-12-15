import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Compass,
  Footprints,
  LocateFixed,
  Map as MapIcon,
  MapPin,
  Navigation,
  Plus,
  RefreshCw,
  UtensilsCrossed,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import TravelMap from "../components/map/TravelMap";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import { destinations } from "../data/destinations";
import { fetchLiveNearby, livePlaceToCard } from "../lib/nearby";
import { inr } from "../lib/format";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const FILTERS = [
  { id: "all", label: "Everything", slugs: null },
  { id: "food", label: "Food", slugs: ["restaurant", "cafe"] },
  { id: "sights", label: "Sights", slugs: ["attraction", "museum", "historic", "temple", "church", "viewpoint", "park", "beach", "market"] },
  { id: "pharmacy", label: "Pharmacies", slugs: ["pharmacy"] },
  { id: "atm", label: "ATMs & banks", slugs: ["atm"] },
  { id: "hospital", label: "Hospitals", slugs: ["hospital"] },
  { id: "convenience", label: "Shops", slugs: ["convenience"] },
  { id: "stay", label: "Stays", slugs: ["hotel", "guesthouse", "hostel"] },
];

const CATEGORY_ICON = {
  restaurant: UtensilsCrossed,
  cafe: UtensilsCrossed,
  hotel: MapPin,
  guesthouse: MapPin,
  hostel: MapPin,
};

const RADII = [
  { value: 800, label: "800 m" },
  { value: 1500, label: "1.5 km" },
  { value: 3000, label: "3 km" },
  { value: 5000, label: "5 km" },
];

export default function Nearby() {
  // Browsing around a map is public. It holds no personal trip data, so it is
  // indexable with its own canonical path.
  useSeo({
    title: "Nearby Places, Cafés and Services",
    description:
      "Find cafés, restaurants, attractions, pharmacies, ATMs and stays near a point on the map. Live OpenStreetMap results with honest distance and walk estimates.",
    path: "/nearby",
  });
  const { trip, addStop } = useTrip();
  const toast = useToast();
  const [filter, setFilter] = useState("all");
  const [radius, setRadius] = useState(1500);
  const [anchorId, setAnchorId] = useState(null);
  const [geo, setGeo] = useState(null);
  const [geoState, setGeoState] = useState("idle");
  const [geoError, setGeoError] = useState("");
  const [loading, setLoading] = useState(true);
  const [places, setPlaces] = useState([]);
  const [attribution, setAttribution] = useState(null);
  const [fetchedAt, setFetchedAt] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedId, setSelectedId] = useState(null);
  const [addDay, setAddDay] = useState(trip.days[0]?.id || "");
  const [showAll, setShowAll] = useState(false);
  const PAGE_SIZE = 14;

  const destination = useMemo(() => {
    const name = String(trip.destination || "").toLowerCase();
    return destinations.find((d) => name.includes(d.name.toLowerCase())) || null;
  }, [trip.destination]);

  const anchors = useMemo(() => {
    const list = [];
    if (geo) list.push({ id: "geo", label: "My location", lat: geo.lat, lng: geo.lng, kind: "geo" });
    if (trip.stay?.lat != null && trip.stay?.lng != null) {
      list.push({ id: "stay", label: trip.stay.name || "Your stay", lat: Number(trip.stay.lat), lng: Number(trip.stay.lng), kind: "stay" });
    }
    for (const [index, day] of trip.days.entries()) {
      const stop = (day.stops || []).find((row) => row.lat != null && row.lng != null);
      if (stop) {
        list.push({
          id: `day-${index}`,
          label: `Day ${index + 1} · ${stop.name}`,
          lat: Number(stop.lat),
          lng: Number(stop.lng),
          kind: "stop",
        });
        break;
      }
    }
    if (destination?.lat != null) {
      list.push({ id: "destination", label: `${destination.name} centre`, lat: destination.lat, lng: destination.lng, kind: "destination" });
    }
    return list;
  }, [geo, trip.stay, trip.days, destination]);

  const anchor = anchors.find((row) => row.id === anchorId) || anchors[0] || null;

  useEffect(() => {
    if (!anchorId && anchors.length) setAnchorId(anchors[0].id);
    if (anchorId && !anchors.some((row) => row.id === anchorId)) setAnchorId(anchors[0]?.id || null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchors.length]);

  useEffect(() => {
    if (!anchor) {
      setLoading(false);
      setPlaces([]);
      return undefined;
    }
    let alive = true;
    const controller = new AbortController();
    setLoading(true);
    fetchLiveNearby(anchor, { radius, limit: 60, signal: controller.signal })
      .then((result) => {
        if (!alive) return;
        setPlaces(result.places || []);
        setAttribution(result.attribution || null);
        setFetchedAt(new Date().toISOString());
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchor?.lat, anchor?.lng, radius, reloadKey]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setGeoError("This browser does not offer location. Choose a saved point instead.");
      setGeoState("error");
      return;
    }
    setGeoState("loading");
    setGeoError("");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeo({ lat: position.coords.latitude, lng: position.coords.longitude });
        setAnchorId("geo");
        setGeoState("ready");
      },
      (error) => {
        setGeoState("error");
        setGeoError(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was declined. Pick your stay or a trip stop instead."
            : "Your location could not be read just now. Pick a saved point instead.",
        );
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const cards = useMemo(() => {
    if (!anchor) return [];
    return places
      .map((place) => livePlaceToCard(place, anchor))
      .filter(Boolean)
      .filter((card) => {
        if (!card.category) return false;
        const entry = FILTERS.find((row) => row.id === filter);
        return !entry?.slugs || entry.slugs.includes(card.category);
      })
      .sort((a, b) => (a.distanceM || 0) - (b.distanceM || 0));
  }, [places, anchor, filter]);

  const visibleCards = useMemo(
    () => (showAll ? cards : cards.slice(0, PAGE_SIZE)),
    [cards, showAll],
  );

  // A new filter, anchor or radius should start from the shortest list again.
  useEffect(() => {
    setShowAll(false);
  }, [filter, anchorId, radius]);

  const mapPoints = useMemo(() => {
    const list = cards.map((card) => ({
      id: card.id,
      name: card.name,
      lat: card.lat,
      lng: card.lng,
      category: card.category,
    }));
    if (anchor) list.push({ id: "anchor", name: "You are here", lat: anchor.lat, lng: anchor.lng, category: "station" });
    return list;
  }, [cards, anchor]);

  const directions = (card) =>
    `https://www.google.com/maps/dir/?api=1&destination=${card.lat},${card.lng}&travelmode=walking`;

  const addToTrip = (card) => {
    if (!addDay) {
      toast("Add a day in the planner first.", "error");
      return;
    }
    addStop(addDay, {
      id: card.id,
      name: card.name,
      category: card.category,
      lat: card.lat,
      lng: card.lng,
      duration: card.visitMins || 45,
      fee: 0,
      address: card.address || null,
      source: "osm",
    });
    toast(`${card.name} added to your plan. Confirm the details on OpenStreetMap.`);
  };

  return (
    <>
      <PageHeader
        eyebrow="Around me"
        title="What is close"
        accent="right now."
        description="Live places from OpenStreetMap around your stay, a trip stop or your current location. Distances and walk times are estimates, and OSM carries no prices or opening hours."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Command centre", to: "/command" }, { label: "Around me" }]}
        action={
          <Button variant="secondary" size="sm" onClick={requestLocation} disabled={geoState === "loading"}>
            <LocateFixed size={13} /> {geoState === "loading" ? "Finding you…" : "Use my location"}
          </Button>
        }
        stats={[
          { label: "Found", value: loading ? "…" : cards.length },
          { label: "Radius", value: RADII.find((row) => row.value === radius)?.label || "—" },
          { label: "Anchor", value: anchor ? anchor.label.split(" · ")[0] : "None" },
        ]}
      />

      <section className="mx-auto max-w-[1460px] px-5 py-6 lg:px-8">
        <div className="rounded-[11px] border border-line bg-surface p-3.5">
          <div className="flex flex-wrap items-end gap-2.5">
            <div className="min-w-[190px] flex-1">
              <label className="label" htmlFor="nearby-anchor">Search around</label>
              <select
                id="nearby-anchor"
                className="input input-sm"
                value={anchor?.id || ""}
                onChange={(event) => setAnchorId(event.target.value)}
              >
                {anchors.map((row) => (
                  <option key={row.id} value={row.id}>{row.label}</option>
                ))}
                {!anchors.length ? <option value="">No saved point yet</option> : null}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="nearby-radius">Radius</label>
              <select
                id="nearby-radius"
                className="input input-sm"
                value={radius}
                onChange={(event) => setRadius(Number(event.target.value))}
              >
                {RADII.map((row) => (
                  <option key={row.value} value={row.value}>{row.label}</option>
                ))}
              </select>
            </div>
            {trip.days.length ? (
              <div>
                <label className="label" htmlFor="nearby-day">Add finds to</label>
                <select
                  id="nearby-day"
                  className="input input-sm"
                  value={addDay}
                  onChange={(event) => setAddDay(event.target.value)}
                >
                  {trip.days.map((day, index) => (
                    <option key={day.id} value={day.id}>Day {index + 1}</option>
                  ))}
                </select>
              </div>
            ) : null}
            <Button variant="ghost" size="sm" onClick={() => setReloadKey((value) => value + 1)}>
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> Refresh
            </Button>
          </div>

          {geoError ? (
            <p className="mt-2 flex items-start gap-1.5 rounded-[7px] border border-terra/25 bg-terra-soft/40 px-2.5 py-2 text-[10.5px] leading-relaxed text-terra-strong">
              <AlertCircle size={12} className="mt-0.5 shrink-0" /> {geoError}
            </p>
          ) : null}

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {FILTERS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setFilter(entry.id)}
                aria-pressed={filter === entry.id}
                className={cx(
                  "inline-flex min-h-11 items-center rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors sm:min-h-0 sm:px-2.5 sm:text-[10.5px]",
                  filter === entry.id
                    ? "border-forest bg-forest text-cream"
                    : "border-line bg-ground/60 text-ink hover:border-sage",
                )}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>

        {!anchor ? (
          <div className="mt-4">
            <EmptyState icon={MapPin} title="No point to search around" action={<Button to="/plan" size="sm">Open planner</Button>}>
              Choose a stay or add a stop with coordinates, or use your location, then live places will appear here.
            </EmptyState>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1.1fr]">
            <div className="lg:sticky lg:top-[84px] lg:self-start">
              <div className="overflow-hidden rounded-[12px] border border-line bg-shell">
                <TravelMap
                  points={mapPoints}
                  selectedId={selectedId}
                  onSelect={setSelectedId}
                  centre={anchor}
                  height="360px"
                  emptyLabel="No live places returned for this area"
                  fitKey={`${anchor.id}-${filter}-${radius}-${cards.length}`}
                />
              </div>
              <p className="mt-1.5 text-[9.5px] leading-relaxed text-muted">
                {attribution ? (
                  <span dangerouslySetInnerHTML={{ __html: attribution }} />
                ) : (
                  "Places © OpenStreetMap contributors (ODbL)."
                )}
                {fetchedAt ? ` · fetched ${new Date(fetchedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}` : ""}
              </p>
            </div>

            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <h2 className="h-panel">
                  {loading ? "Looking around…" : `${cards.length} place${cards.length === 1 ? "" : "s"} within ${RADII.find((r) => r.value === radius)?.label}`}
                </h2>
                <Badge tone={attribution ? "sage" : "neutral"}>{attribution ? "Live OSM" : "No live data"}</Badge>
              </div>

              {loading ? (
                <div className="mt-3 space-y-2">
                  {[0, 1, 2, 3].map((row) => <Skeleton key={row} className="h-[74px] rounded-[10px]" />)}
                </div>
              ) : cards.length ? (
                <ul className="mt-3 space-y-2">
                  {visibleCards.map((card) => {
                    const Icon = CATEGORY_ICON[card.category] || MapIcon;
                    return (
                      <li key={card.id}>
                        <article
                          className={cx(
                            "rounded-[10px] border bg-surface p-3 transition-colors",
                            selectedId === card.id ? "border-sage/70 shadow-soft" : "border-line hover:border-sage/50",
                          )}
                          onMouseEnter={() => setSelectedId(card.id)}
                        >
                          <div className="flex items-start gap-2.5">
                            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-ground text-sage-strong">
                              <Icon size={14} />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                                <h3 className="text-[12.5px] leading-snug font-bold text-ink">{card.name}</h3>
                                <span className="shrink-0 text-[10px] font-semibold text-forest">
                                  {card.distanceM != null ? `${card.distanceM} m` : ""}
                                </span>
                              </div>
                              <p className="mt-0.5 truncate text-[10px] text-muted">
                                {card.category}
                                {card.cuisine?.length ? ` · ${card.cuisine.join(", ")}` : ""}
                                {card.address ? ` · ${card.address}` : ""}
                              </p>
                              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-muted">
                                <span className="inline-flex items-center gap-0.5">
                                  <Footprints size={10} /> about {card.walkMins} min walk
                                </span>
                                <span>· {card.walkKm} km straight line</span>
                                {card.fee > 0 ? <span>· {inr(card.fee)} typical spend</span> : <span>· price not published</span>}
                              </p>
                              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                <Button href={directions(card)} target="_blank" rel="noreferrer" size="xs" variant="secondary">
                                  <Navigation size={10} /> Directions
                                </Button>
                                {trip.days.length ? (
                                  <Button size="xs" variant="ghost" onClick={() => addToTrip(card)}>
                                    <Plus size={10} /> Add to day
                                  </Button>
                                ) : null}
                                {card.website ? (
                                  <a
                                    href={card.website}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-forest hover:underline"
                                  >
                                    Website <ArrowUpRight size={9} />
                                  </a>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </article>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="mt-3">
                  <EmptyState icon={Compass} title="Nothing matched in this radius" compact>
                    Live places come from OpenStreetMap. Try a wider radius, a different filter, or check that the
                    Yathrao API server is running. Curated places still work in{" "}
                    <Link to="/explore" className="font-semibold text-forest hover:underline">Explore</Link>.
                  </EmptyState>
                </div>
              )}

              {!loading && cards.length > PAGE_SIZE ? (
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <p className="text-[10px] text-muted">
                    Showing {visibleCards.length} of {cards.length}, closest first.
                  </p>
                  <Button variant="secondary" size="xs" onClick={() => setShowAll((value) => !value)}>
                    {showAll ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
                    {showAll ? "Show fewer" : `Show all ${cards.length}`}
                  </Button>
                </div>
              ) : null}

              <p className="mt-3 rounded-[9px] border border-line bg-ground/60 px-3 py-2 text-[10px] leading-relaxed text-muted">
                OpenStreetMap has no live rates, reviews or guaranteed opening hours. Walk times use the app's
                12 min/km estimate. Verify anything important with the business.
              </p>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
