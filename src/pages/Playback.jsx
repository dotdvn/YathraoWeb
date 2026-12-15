import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import L from "leaflet";
import {
  Circle,
  Footprints,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Route,
  Timer,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import { useTrip } from "../context/TripContext";
import { dateLabel, duration, haversineKm, legEstimate } from "../lib/format";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const STEPS_PER_LEG = 36;

/** Flatten a leg into points. Uses stored geometry when a stop supplies it. */
function legPoints(from, to, index) {
  if (Array.isArray(to?.legGeometry) && to.legGeometry.length > 1) {
    return to.legGeometry.map(([lat, lng]) => [Number(lat), Number(lng)]);
  }
  const points = [];
  for (let step = 1; step <= STEPS_PER_LEG; step += 1) {
    const t = step / STEPS_PER_LEG;
    points.push([from.lat + (to.lat - from.lat) * t, from.lng + (to.lng - from.lng) * t]);
  }
  return points;
}

export default function Playback() {
  useSeo({
    title: "Watch the Day: Playback",
    description: "Play your day back as a timeline to see the order of stops and how much time each one takes.",
    path: "/playback",
    private: true,
  });

  const { trip } = useTrip();
  const [params] = useSearchParams();
  const requested = Number(params.get("day"));
  const [dayIndex, setDayIndex] = useState(
    Number.isFinite(requested) && requested >= 0 && requested < trip.days.length ? requested : 0,
  );
  const [playing, setPlaying] = useState(false);
  const [cursor, setCursor] = useState(0);
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef(null);
  const markerRef = useRef(null);
  const [ready, setReady] = useState(false);

  const day = trip.days[dayIndex] || trip.days[0];
  const stops = useMemo(
    () =>
      (day?.stops || [])
        .filter(
          (stop) =>
            stop.lat != null &&
            stop.lng != null &&
            Number.isFinite(Number(stop.lat)) &&
            Number.isFinite(Number(stop.lng)),
        )
        .map((stop) => ({ ...stop, lat: Number(stop.lat), lng: Number(stop.lng) })),
    [day],
  );

  const route = useMemo(() => {
    const points = [];
    const segments = [];
    if (stops.length < 2) return { points: stops.map((s) => [s.lat, s.lng]), segments };
    for (let i = 1; i < stops.length; i += 1) {
      const from = stops[i - 1];
      const to = stops[i];
      const km = haversineKm(from, to);
      const estimate = legEstimate(from, to);
      const stepPoints = legPoints(from, to, i);
      const startIndex = points.length;
      points.push(...stepPoints);
      segments.push({
        index: i,
        from,
        to,
        km,
        mins: estimate?.mins ?? 0,
        walkMins: Math.max(1, Math.round(km * 12 + 2)),
        startIndex,
        endIndex: points.length - 1,
        geometry: Array.isArray(to.legGeometry) && to.legGeometry.length > 1,
      });
    }
    return { points, segments };
  }, [stops]);

  const totalKm = route.segments.reduce((sum, seg) => sum + seg.km, 0);
  const totalMins = route.segments.reduce((sum, seg) => sum + seg.mins, 0);

  const currentSegment = route.segments.find(
    (seg) => cursor >= seg.startIndex && cursor <= seg.endIndex,
  ) || null;
  const reachedIndex = currentSegment ? currentSegment.index : cursor >= route.points.length - 1 ? stops.length - 1 : 0;

  // Create the map once.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;
    const centre = stops[0] || { lat: 9.9658, lng: 76.2422 };
    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: true,
    }).setView([centre.lat, centre.lng], 13);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    layersRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setReady(true);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(containerRef.current);
    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layersRef.current = null;
      markerRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Rebuild route layers when the day changes.
  useEffect(() => {
    if (!ready || !layersRef.current) return;
    const layer = layersRef.current;
    layer.clearLayers();
    if (!stops.length) return;

    stops.forEach((stop, index) => {
      const icon = L.divIcon({
        className: "yatrao-marker",
        html: `<span class="yatrao-pin is-numbered" style="--pin:${index <= reachedIndex ? "#214c3b" : "#78977d"}">${index + 1}</span>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15],
      });
      L.marker([stop.lat, stop.lng], { icon, title: stop.name, alt: stop.name })
        .bindPopup(`<div class="yatrao-popup"><strong>${stop.name}</strong><span>${stop.time || ""}${stop.duration ? ` · ${stop.duration} min` : ""}</span></div>`, { closeButton: false })
        .addTo(layer);
    });

    if (route.points.length > 1) {
      L.polyline(route.points, {
        color: "#78977d",
        weight: 3,
        opacity: 0.55,
        dashArray: "6 8",
        lineJoin: "round",
      }).addTo(layer);
    }

    const bounds = L.latLngBounds(stops.map((s) => [s.lat, s.lng]));
    if (stops.length > 1) mapRef.current.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    else mapRef.current.setView([stops[0].lat, stops[0].lng], 15);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, dayIndex, stops.length]);

  // Draw travelled path + moving marker on each cursor change.
  useEffect(() => {
    if (!ready || !layersRef.current || !route.points.length) return;
    const layer = layersRef.current;
    layer.eachLayer((l) => {
      if (l?._yatraoTravel || l?._yatraoMarker) layer.removeLayer(l);
    });
    const travelled = route.points.slice(0, Math.max(1, cursor + 1));
    if (travelled.length > 1) {
      const line = L.polyline(travelled, { color: "#214c3b", weight: 4, opacity: 0.9, lineJoin: "round" });
      line._yatraoTravel = true;
      line.addTo(layer);
    }
    const point = route.points[Math.min(cursor, route.points.length - 1)];
    if (point) {
      const marker = L.circleMarker(point, {
        radius: 7,
        color: "#faf9f5",
        weight: 2,
        fillColor: "#d88b62",
        fillOpacity: 1,
      });
      marker._yatraoMarker = true;
      marker.addTo(layer);
      markerRef.current = marker;
    }
  }, [ready, cursor, route.points]);

  // Playback timer.
  useEffect(() => {
    if (!playing) return undefined;
    if (cursor >= route.points.length - 1) {
      setPlaying(false);
      return undefined;
    }
    const timer = setTimeout(() => {
      setCursor((value) => Math.min(route.points.length - 1, value + 1));
    }, currentSegment?.geometry ? 55 : 70);
    return () => clearTimeout(timer);
  }, [playing, cursor, route.points.length, currentSegment?.geometry]);

  useEffect(() => {
    setPlaying(false);
    setCursor(0);
  }, [dayIndex]);

  const reset = () => {
    setPlaying(false);
    setCursor(0);
  };

  return (
    <>
      <PageHeader
        eyebrow="Route playback"
        title="Watch the day"
        accent="move."
        description="Stops play in order. When a stop carries stored road geometry it is used; otherwise the line is a straight-leg estimate, clearly labelled."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Plan", to: "/plan" }, { label: "Route playback" }]}
        action={
          <Button to="/plan" variant="secondary" size="sm">
            <MapPin size={13} /> Open planner
          </Button>
        }
      />

      <section className="mx-auto max-w-[1460px] px-5 py-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {trip.days.map((entry, index) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => setDayIndex(index)}
                className={cx(
                  "rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors",
                  index === dayIndex
                    ? "border-forest bg-forest text-cream"
                    : "border-line bg-surface text-ink hover:border-sage",
                )}
              >
                Day {index + 1}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted">
            {day?.date ? dateLabel(day.date) : `Day ${dayIndex + 1}`} · {stops.length} stops
          </p>
        </div>

        {stops.length < 2 ? (
          <div className="mt-5">
            <EmptyState
              icon={Route}
              title="Not enough placed stops to play"
              action={<Button to="/plan" size="sm">Add stops</Button>}
            >
              Playback needs at least two stops with coordinates. Add places in the planner, then come back.
            </EmptyState>
          </div>
        ) : (
          <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="overflow-hidden rounded-[12px] border border-line bg-shell">
              <div ref={containerRef} className="h-[320px] w-full sm:h-[440px] lg:h-[560px]" role="application" aria-label="Animated route map" />
              <div className="flex flex-wrap items-center gap-2 border-t border-line bg-surface px-3 py-2.5">
                <Button size="sm" onClick={() => setPlaying((value) => !value)}>
                  {playing ? <Pause size={13} /> : <Play size={13} />}
                  {playing ? "Pause" : cursor >= route.points.length - 1 ? "Replay" : "Play"}
                </Button>
                <Button variant="secondary" size="sm" onClick={reset}>
                  <RotateCcw size={13} /> Reset
                </Button>
                <span className="ml-auto text-[10.5px] text-muted">
                  {currentSegment
                    ? `Leg ${currentSegment.index} → ${currentSegment.index + 1}: ${currentSegment.to.name}`
                    : "Start of the day"}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-[10px] border border-line bg-surface p-3">
                  <p className="text-[9.5px] font-bold tracking-[0.1em] text-muted uppercase">Distance</p>
                  <p className="mt-1 text-[17px] font-bold text-ink">{totalKm.toFixed(1)} km</p>
                </div>
                <div className="rounded-[10px] border border-line bg-surface p-3">
                  <p className="text-[9.5px] font-bold tracking-[0.1em] text-muted uppercase">Travel time</p>
                  <p className="mt-1 text-[17px] font-bold text-ink">{duration(totalMins)}</p>
                </div>
              </div>

              <div className="rounded-[11px] border border-line bg-surface">
                <div className="border-b border-line px-3 py-2">
                  <h2 className="h-panel">Stop sequence</h2>
                  <p className="mt-0.5 text-[10px] text-muted">
                    Playback position is the walking estimate; it is not GPS.
                  </p>
                </div>
                <ol className="divide-y divide-line">
                  {stops.map((stop, index) => {
                    const done = index <= reachedIndex;
                    const active = index === reachedIndex;
                    return (
                      <li key={stop.id} className={cx("flex items-center gap-2.5 px-3 py-2", active && "bg-sage-soft/40")}>
                        <span
                          className={cx(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                            done ? "bg-forest text-cream" : "border border-line bg-ground text-muted",
                          )}
                        >
                          {index + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[11.5px] font-semibold text-ink">{stop.name}</span>
                          <span className="block truncate text-[10px] text-muted">
                            {stop.time || "time open"}
                            {stop.duration ? ` · ${stop.duration} min` : ""}
                            {stop.visited ? " · marked visited" : ""}
                          </span>
                        </span>
                        {active ? (
                          <span className="flex items-center gap-1 text-[9.5px] font-bold text-terra">
                            <Circle size={8} fill="currentColor" /> Here
                          </span>
                        ) : done ? (
                          <span className="text-[9.5px] font-semibold text-sage-strong">Reached</span>
                        ) : (
                          <span className="flex items-center gap-1 text-[9.5px] text-muted"><Footprints size={10} /> Ahead</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </div>

              <p className="rounded-[9px] border border-line bg-ground/60 px-3 py-2 text-[10px] leading-relaxed text-muted">
                <Timer size={11} className="mr-1 inline" />
                {route.segments.some((seg) => seg.geometry)
                  ? "Some legs use stored road geometry; the rest are straight-line estimates."
                  : "No stored road geometry for this itinerary, so the route is drawn as straight legs at the app's 24 km/h estimate."}{" "}
                Tap a stop pin for its details.
              </p>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
