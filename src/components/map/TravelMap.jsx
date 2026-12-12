import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import { Maximize2, Search, X } from "lucide-react";
import cx from "../../lib/cx";

export const CATEGORY_COLORS = {
  attraction: "#214c3b",
  museum: "#4a6c8c",
  historic: "#8a6a3f",
  temple: "#b8632f",
  church: "#7b5a72",
  mosque: "#2f6f5e",
  beach: "#c9a227",
  park: "#5d8a4a",
  viewpoint: "#b05a5a",
  market: "#a06a2c",
  pharmacy: "#a4471f",
  hospital: "#8c3b3b",
  atm: "#4a6c8c",
  convenience: "#6b7a4a",
  restaurant: "#d88b62",
  cafe: "#9a7b4f",
  hotel: "#214c3b",
  guesthouse: "#516b57",
  hostel: "#78977d",
  station: "#3c4a5a",
  bus_station: "#556070",
  airport: "#6b6f7a",
  metro: "#4f5d75",
  optional: "#b8632f",
  default: "#214c3b",
};

const escapeHtml = (value) =>
  String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/**
 * Leaflet + OpenStreetMap map.
 *
 * One map component is shared by discovery, the stay detail map and the
 * planner so markers, colours and interactions stay consistent. Only OSM tiles
 * and OSM/Nominatim data are drawn here — Google Places content would require a
 * Google map, which is why that provider shows a setup notice instead.
 */
export default function TravelMap({
  points = [],
  routePoints = null,
  numbered = false,
  route = false,
  selectedId = null,
  onSelect,
  centre,
  height = "420px",
  searchPlaceholder = "Search this map",
  onSearch,
  className,
  emptyLabel = "Nothing to show here yet",
  fitKey,
  // When false, the search box does not filter the pins. It hands the query to
  // onSearch instead, so the caller can move the map to a new place.
  searchLocally = true,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef(new Map());
  const [ready, setReady] = useState(false);
  const [query, setQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const lastFitRef = useRef("");

  const valid = useMemo(
    () =>
      points
        .filter(
          (p) =>
            p.lat != null &&
            p.lng != null &&
            Number.isFinite(Number(p.lat)) &&
            Number.isFinite(Number(p.lng)),
        )
        .map((p) => ({ ...p, lat: Number(p.lat), lng: Number(p.lng) })),
    [points],
  );

  const filtered = useMemo(() => {
    if (!searchLocally) return valid;
    const q = query.trim().toLowerCase();
    if (!q) return valid;
    return valid.filter((p) => `${p.name} ${p.category || ""}`.toLowerCase().includes(q));
  }, [valid, query, searchLocally]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;
    const start = centre || valid[0] || { lat: 9.9658, lng: 76.2422 };
    const map = L.map(containerRef.current, {
      zoomControl: true,
      scrollWheelZoom: false,
      attributionControl: true,
    }).setView([start.lat, start.lng], centre ? 13 : 12);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setReady(true);

    // Panels and modals animate after mount; keep the canvas sized to its box.
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(containerRef.current);
    const kick = setTimeout(() => map.invalidateSize(), 250);

    return () => {
      observer.disconnect();
      clearTimeout(kick);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      markersRef.current.clear();
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-centre when the caller asks for a new area.
  useEffect(() => {
    if (!ready || !centre) return;
    mapRef.current?.setView([centre.lat, centre.lng], 13);
  }, [ready, centre?.lat, centre?.lng]);

  // A stable signature keeps the marker layer from rebuilding (and the map from
  // re-fitting) on every parent render.
  const signature = useMemo(
    () =>
      filtered
        .map((p) => `${p.id}:${Number(p.lat).toFixed(5)},${Number(p.lng).toFixed(5)}`)
        .join("|"),
    [filtered],
  );

  useEffect(() => {
    if (!ready || !layerRef.current) return;
    const layer = layerRef.current;
    layer.clearLayers();
    markersRef.current.clear();

    const ordered = filtered;
    let numberSeq = 0;

    ordered.forEach((point) => {
      const color = CATEGORY_COLORS[point.category] || CATEGORY_COLORS.default;
      const isSelected = selectedId && point.id === selectedId;
      const useNumber = numbered && !point.optional;
      const label = useNumber ? ++numberSeq : "";
      const icon = L.divIcon({
        className: "yatrao-marker",
        html: `<span class="yatrao-pin${isSelected ? " is-selected" : ""}${useNumber ? " is-numbered" : ""}" style="--pin:${color}">${label}</span>`,
        iconSize: useNumber ? [30, 30] : [18, 18],
        iconAnchor: useNumber ? [15, 15] : [9, 9],
        popupAnchor: [0, useNumber ? -16 : -10],
      });
      const marker = L.marker([point.lat, point.lng], {
        icon,
        title: point.name,
        alt: point.name,
        keyboard: true,
        riseOnHover: true,
      });
      const meta = [
        point.category ? escapeHtml(String(point.category).replace(/_/g, " ")) : "",
        point.distanceM ? `${Math.round(point.distanceM)} m away` : "",
      ]
        .filter(Boolean)
        .join(" · ");
      marker.bindPopup(
        `<div class="yatrao-popup"><strong>${escapeHtml(point.name)}</strong>${
          meta ? `<span>${meta}</span>` : ""
        }${point.address ? `<em>${escapeHtml(point.address)}</em>` : ""}</div>`,
        { closeButton: false, offset: [0, 0] },
      );
      marker.on("click", () => onSelect?.(point));
      marker.addTo(layer);
      markersRef.current.set(point.id, marker);
    });

    const routeSet = Array.isArray(routePoints)
      ? filtered.filter((p) => routePoints.some((r) => r.id === p.id))
      : filtered;
    if (route && routeSet.length > 1) {
      L.polyline(
        routeSet.map((p) => [p.lat, p.lng]),
        { color: "#214c3b", weight: 2.5, opacity: 0.6, dashArray: "6 8", lineJoin: "round" },
      ).addTo(layer);
    }

    const fitToken = `${signature}#${fitKey || ""}`;
    if (lastFitRef.current !== fitToken && filtered.length) {
      lastFitRef.current = fitToken;
      if (filtered.length === 1) {
        mapRef.current.setView([filtered[0].lat, filtered[0].lng], 15);
      } else {
        mapRef.current.fitBounds(L.latLngBounds(filtered.map((p) => [p.lat, p.lng])), {
          padding: [36, 36],
          maxZoom: 16,
        });
      }
    }
    mapRef.current.invalidateSize();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, signature, selectedId, numbered, route, fitKey]);

  useEffect(() => {
    if (!selectedId) return;
    const marker = markersRef.current.get(selectedId);
    const point = filtered.find((p) => p.id === selectedId);
    if (marker && point) {
      mapRef.current?.panTo([point.lat, point.lng], { animate: true });
      marker.openPopup();
    }
  }, [selectedId, filtered]);

  const fitAll = () => {
    if (!mapRef.current) return;
    if (filtered.length > 1) {
      mapRef.current.fitBounds(L.latLngBounds(filtered.map((p) => [p.lat, p.lng])), {
        padding: [36, 36],
        maxZoom: 16,
      });
    } else if (filtered.length === 1) {
      mapRef.current.setView([filtered[0].lat, filtered[0].lng], 15);
    }
  };

  return (
    <div
      className={cx(
        "relative overflow-hidden rounded-[12px] border border-line bg-shell",
        className,
      )}
      style={{ height }}
    >
      <div ref={containerRef} className="h-full w-full" role="application" aria-label="Interactive map" />

      <div className="pointer-events-none absolute inset-x-0 top-0 z-[500] flex items-start justify-between gap-2 p-2.5">
        <div className="pointer-events-auto flex items-center gap-1.5">
          {showSearch ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                onSearch?.(query);
              }}
              className="flex items-center gap-1 rounded-[8px] border border-line bg-surface/95 py-1 pr-1 pl-2 shadow-soft backdrop-blur-sm"
            >
              <Search size={13} className="text-muted" />
              <input
                autoFocus
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={searchPlaceholder}
                className="w-40 bg-transparent text-[11.5px] text-ink outline-none placeholder:text-muted"
                aria-label="Search places on the map"
              />
              <button
                type="button"
                onClick={() => {
                  setShowSearch(false);
                  setQuery("");
                }}
                className="rounded p-1 text-muted hover:bg-ground hover:text-ink"
                aria-label="Close map search"
              >
                <X size={12} />
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowSearch(true)}
              className="flex items-center gap-1.5 rounded-[8px] border border-line bg-surface/95 px-2 py-1.5 text-[11px] font-semibold text-forest shadow-soft backdrop-blur-sm hover:border-sage"
            >
              <Search size={12} /> Search map
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={fitAll}
          className="pointer-events-auto flex items-center gap-1.5 rounded-[8px] border border-line bg-surface/95 px-2 py-1.5 text-[11px] font-semibold text-forest shadow-soft backdrop-blur-sm hover:border-sage"
        >
          <Maximize2 size={12} /> Fit all
        </button>
      </div>

      {!filtered.length && (
        <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center">
          <p className="rounded-[8px] border border-line bg-surface/95 px-3 py-2 text-[11.5px] text-muted shadow-soft">
            {query && searchLocally ? "No places on this map match that search." : emptyLabel}
          </p>
        </div>
      )}

      <p className="absolute right-2 bottom-1 z-[500] rounded bg-surface/85 px-1.5 py-0.5 text-[9px] text-muted">
        Map data © OpenStreetMap
      </p>
    </div>
  );
}
