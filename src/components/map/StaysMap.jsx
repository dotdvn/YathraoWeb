import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import {
  BedDouble,
  ExternalLink,
  Maximize2,
  Minus,
  Plus,
  Search,
  Star,
  X,
} from "lucide-react";
import { inr, plural } from "../../lib/format";
import cx from "../../lib/cx";

/**
 * Split-screen hotel map.
 *
 * Uses the same Leaflet + OpenStreetMap setup as TravelMap, but draws
 * price pills instead of dots and clusters nearby hotels so a dense city
 * stays readable. Prices come from the search result row, never from the map.
 */

const INDIA_START = { lat: 9.9658, lng: 76.2422 };

const coordinateOf = (stay) => {
  const lat = Number(stay?.lat);
  const lng = Number(stay?.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat === 0 && lng === 0) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { lat, lng };
};

const priceText = (value) =>
  Number.isFinite(value) && value > 0 ? inr(value) : "No rate";

const escapeHtml = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

export default function StaysMap({
  stays = [],
  hoveredId = null,
  onHover,
  preview = null,
  onPreview,
  onOpen,
  areaActive = false,
  onSearchArea,
  onClearArea,
  fitKey = "",
  height = "100%",
  className,
  emptyLabel = "No stayed plotted for these filters",
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef(new Map());
  const lastFitRef = useRef("");
  const pendingFitRef = useRef(null);
  const programmaticRef = useRef(false);
  const [ready, setReady] = useState(false);
  const [zoomTick, setZoomTick] = useState(0);
  const [moved, setMoved] = useState(false);

  const onHoverRef = useRef(onHover);
  const onPreviewRef = useRef(onPreview);
  useEffect(() => {
    onHoverRef.current = onHover;
    onPreviewRef.current = onPreview;
  }, [onHover, onPreview]);

  const points = useMemo(
    () =>
      stays
        .map((stay) => {
          const coord = coordinateOf(stay);
          return coord ? { ...stay, ...coord } : null;
        })
        .filter(Boolean),
    [stays],
  );
  const pointsRef = useRef(points);
  pointsRef.current = points;

  const previewId = preview?.id || null;
  const previewRef = useRef(preview);
  previewRef.current = preview;
  const hoverRef = useRef(hoveredId);
  hoverRef.current = hoveredId;

  const signature = useMemo(
    () =>
      points
        .map(
          (p) =>
            `${p.id}:${p.lat.toFixed(5)},${p.lng.toFixed(5)}:${p.pricePerNight ?? ""}`,
        )
        .join("|"),
    [points],
  );

  // Fit only when the map has a real size. A hidden map (the mobile Hotels tab)
  // has none, so the fit waits and runs when the map is first shown.
  const fitTo = useCallback((list) => {
    const map = mapRef.current;
    if (!map || !list.length) return false;
    const size = map.getSize();
    if (!size.x || !size.y) return false;
    programmaticRef.current = true;
    if (list.length === 1) {
      map.setView([list[0].lat, list[0].lng], 15);
    } else {
      map.fitBounds(L.latLngBounds(list.map((p) => [p.lat, p.lng])), {
        padding: [56, 56],
        maxZoom: 15,
      });
    }
    setTimeout(() => {
      programmaticRef.current = false;
    }, 420);
    return true;
  }, []);

  const flushPendingFit = useCallback(() => {
    if (!pendingFitRef.current) return;
    if (fitTo(pendingFitRef.current)) pendingFitRef.current = null;
  }, [fitTo]);

  // One map for the life of the component; React renders must not rebuild it.
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;
    // Motion lives in the pins; with reduced motion the map itself stays still.
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const map = L.map(containerRef.current, {
      zoomControl: false,
      scrollWheelZoom: true,
      attributionControl: true,
      zoomAnimation: !reduce,
      fadeAnimation: !reduce,
      markerZoomAnimation: !reduce,
    }).setView([INDIA_START.lat, INDIA_START.lng], 12);

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setReady(true);

    const onZoomEnd = () => {
      setZoomTick((value) => value + 1);
      if (!programmaticRef.current) setMoved(true);
    };
    // Redraw after a pan so pins outside the old view come back.
    let moveTimer = null;
    const onMoveEnd = () => {
      clearTimeout(moveTimer);
      moveTimer = setTimeout(() => setZoomTick((value) => value + 1), 180);
    };
    const onDragEnd = () => setMoved(true);
    const onMapClick = () => onPreviewRef.current?.(null);

    map.on("zoomend", onZoomEnd);
    map.on("moveend", onMoveEnd);
    map.on("dragend", onDragEnd);
    map.on("click", onMapClick);

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
      flushPendingFit();
    });
    observer.observe(containerRef.current);
    const kick = setTimeout(() => map.invalidateSize(), 220);

    return () => {
      observer.disconnect();
      clearTimeout(kick);
      clearTimeout(moveTimer);
      map.off("zoomend", onZoomEnd);
      map.off("moveend", onMoveEnd);
      map.off("dragend", onDragEnd);
      map.off("click", onMapClick);
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
      markersRef.current.clear();
      pendingFitRef.current = null;
      setReady(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const drawMarkers = useCallback(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markersRef.current.clear();

    const zoom = map.getZoom();
    // Draw only what the view can show. A city of 100 hotels used to build 100
    // DOM markers, which cost the phone its frame rate.
    const fitToken = fitKey || signature;
    const needsFit = lastFitRef.current !== fitToken && pointsRef.current.length;
    const pad = map.getBounds().pad(0.25);
    const list = needsFit
      ? pointsRef.current
      : pointsRef.current.filter((p) => pad.contains([p.lat, p.lng]));
    const cell = zoom >= 16 ? 0 : zoom >= 14 ? 74 : zoom >= 11 ? 96 : 120;

    const groups = new Map();
    list.forEach((point) => {
      let key = point.id;
      if (cell) {
        const projected = map.project([point.lat, point.lng], zoom);
        key = `${Math.floor(projected.x / cell)}:${Math.floor(projected.y / cell)}`;
      }
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(point);
    });

    groups.forEach((group, key) => {
      const isCluster = group.length > 1;
      const lat = group.reduce((sum, p) => sum + p.lat, 0) / group.length;
      const lng = group.reduce((sum, p) => sum + p.lng, 0) / group.length;
      const prices = group
        .map((p) => Number(p.pricePerNight))
        .filter((n) => Number.isFinite(n) && n > 0);
      const lowest = prices.length ? Math.min(...prices) : null;
      const active =
        !isCluster && (previewRef.current?.id === group[0].id || hoverRef.current === group[0].id);

      const html = isCluster
        ? `<span class="yatrao-price-pin is-cluster${active ? " is-hovered" : ""}" title="${escapeHtml(
            `${group.length} stays here`,
          )}">${escapeHtml(priceText(lowest))}<span class="pin-count">${group.length}</span></span>`
        : `<span class="yatrao-price-pin${lowest ? "" : " is-unpriced"}${active ? " is-hovered" : ""}">${escapeHtml(
            priceText(lowest),
          )}</span>`;

      const marker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: "yatrao-price-marker",
          html,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
        }),
        title: isCluster ? `${group.length} stays` : group[0].name,
        alt: isCluster ? `${group.length} stays` : group[0].name,
        keyboard: true,
        riseOnHover: true,
      });

      if (isCluster) {
        const bounds = L.latLngBounds(group.map((p) => [p.lat, p.lng]));
        marker.on("click", () => {
          programmaticRef.current = true;
          map.fitBounds(bounds, {
            padding: [56, 56],
            maxZoom: Math.min(16, map.getZoom() + 3),
          });
          setTimeout(() => {
            programmaticRef.current = false;
          }, 420);
        });
        marker.bindTooltip(`${group.length} stays · from ${priceText(lowest)}`, {
          direction: "top",
          offset: [0, -10],
        });
      } else {
        marker.on("click", () => onPreviewRef.current?.(group[0]));
        marker.on("mouseover", () => onHoverRef.current?.(group[0].id));
        marker.on("mouseout", () => onHoverRef.current?.(null));
      }

      marker.addTo(layer);
      markersRef.current.set(isCluster ? `cluster:${key}` : group[0].id, {
        marker,
        ids: group.map((p) => p.id),
      });
    });

    // Fit only for a new search, so filtering or "search this area" keeps the view.
    if (needsFit) {
      lastFitRef.current = fitToken;
      pendingFitRef.current = pointsRef.current;
    }
    flushPendingFit();

    map.invalidateSize();
  }, [signature, fitKey, flushPendingFit]);

  useEffect(() => {
    if (!ready) return;
    drawMarkers();
  }, [ready, drawMarkers, zoomTick]);

  // Hover and preview states change classes only; markers are not rebuilt.
  useEffect(() => {
    markersRef.current.forEach((entry) => {
      const element = entry.marker.getElement();
      if (!element) return;
      const pin = element.querySelector(".yatrao-price-pin");
      const hot =
        (hoveredId != null && entry.ids.includes(hoveredId)) ||
        (previewId != null && entry.ids.includes(previewId));
      element.classList.toggle("is-active", hot);
      if (pin) {
        pin.classList.toggle("is-hovered", hot);
        pin.classList.toggle("is-preview", previewId != null && entry.ids.includes(previewId));
      }
    });
  }, [hoveredId, previewId, ready, zoomTick, signature]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !preview?.id) return;
    const marker = markersRef.current.get(preview.id);
    if (marker) map.panInside([preview.lat, preview.lng], { padding: [90, 90] });
  }, [preview?.id, preview?.lat, preview?.lng]);

  const fitAll = () => {
    const map = mapRef.current;
    const list = pointsRef.current;
    if (!map || !list.length) return;
    pendingFitRef.current = null;
    fitTo(list);
    setMoved(false);
  };

  const zoomBy = (delta) => {
    const map = mapRef.current;
    if (!map) return;
    programmaticRef.current = true;
    map.setZoom(map.getZoom() + delta);
    setTimeout(() => {
      programmaticRef.current = false;
    }, 260);
  };

  const searchThisArea = () => {
    const map = mapRef.current;
    if (!map) return;
    const bounds = map.getBounds();
    setMoved(false);
    onSearchArea?.({
      north: bounds.getNorth(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      west: bounds.getWest(),
    });
  };

  const missing = stays.length - points.length;

  return (
    <div
      className={cx("relative overflow-hidden bg-shell", className)}
      style={{ height }}
    >
      <div
        ref={containerRef}
        className="h-full w-full"
        role="application"
        aria-label="Map of hotel prices"
      />

      {/* Top controls */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[600] flex items-start justify-between gap-2 p-2.5">
        <div className="pointer-events-auto flex flex-col gap-1.5">
          {moved ? (
            <button
              type="button"
              onClick={searchThisArea}
              className="inline-flex items-center gap-1.5 rounded-full border border-forest bg-forest px-3 py-1.5 text-[11px] font-semibold text-cream shadow-lift"
            >
              <Search size={12} /> Search this area
            </button>
          ) : null}
          {areaActive ? (
            <button
              type="button"
              onClick={onClearArea}
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/95 px-2.5 py-1.5 text-[10.5px] font-semibold text-forest shadow-soft backdrop-blur-sm hover:border-sage"
            >
              In map area <X size={11} />
            </button>
          ) : null}
        </div>

        <div className="pointer-events-auto flex flex-col gap-1.5">
          <button
            type="button"
            onClick={fitAll}
            title="Fit all hotels in view"
            aria-label="Fit all hotels in view"
            className="flex h-8 w-8 items-center justify-center rounded-[7px] border border-line bg-surface/95 text-forest shadow-soft backdrop-blur-sm hover:border-sage"
          >
            <Maximize2 size={13} />
          </button>
          <div className="overflow-hidden rounded-[7px] border border-line bg-surface/95 shadow-soft backdrop-blur-sm">
            <button
              type="button"
              onClick={() => zoomBy(1)}
              aria-label="Zoom in"
              className="flex h-8 w-8 items-center justify-center text-forest hover:bg-sage-soft"
            >
              <Plus size={14} />
            </button>
            <span aria-hidden="true" className="block h-px bg-line" />
            <button
              type="button"
              onClick={() => zoomBy(-1)}
              aria-label="Zoom out"
              className="flex h-8 w-8 items-center justify-center text-forest hover:bg-sage-soft"
            >
              <Minus size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Compact preview: opened by a marker click */}
      {preview ? (
        <div className="absolute inset-x-2.5 bottom-2.5 z-[620] sm:inset-x-3 sm:bottom-3">
          <div className="flex gap-2.5 rounded-[10px] border border-line bg-surface/97 p-2 shadow-lift backdrop-blur-sm">
            <div className="h-[68px] w-[68px] shrink-0 overflow-hidden rounded-[7px] bg-shell">
              {preview.image ? (
                <img
                  src={preview.image}
                  alt={preview.imageAlt || preview.name}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-muted">
                  <BedDouble size={18} strokeWidth={1.4} />
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="truncate text-[12.5px] font-bold text-ink">{preview.name}</p>
                <button
                  type="button"
                  onClick={() => onPreview?.(null)}
                  aria-label="Close hotel preview"
                  className="-mt-0.5 shrink-0 rounded p-0.5 text-muted hover:text-ink"
                >
                  <X size={12} />
                </button>
              </div>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-[10px] text-muted">
                {preview.rating ? (
                  <span className="inline-flex items-center gap-0.5 font-semibold text-ink">
                    <Star size={9} className="fill-gold text-gold" />
                    {Number(preview.rating).toFixed(1)}
                  </span>
                ) : (
                  <span>Not rated</span>
                )}
                {preview.category ? <span>· {preview.category}</span> : null}
                {preview.offerCount > 1 ? <span>· {preview.offerCount} sites</span> : null}
              </p>
              <div className="mt-1 flex items-end justify-between gap-2">
                <p className="text-[15px] leading-tight font-extrabold text-forest">
                  {preview.pricePerNight ? inr(preview.pricePerNight) : "No rate"}
                  {preview.pricePerNight ? (
                    <span className="ml-1 text-[9.5px] font-semibold text-muted">a night</span>
                  ) : null}
                </p>
                <button
                  type="button"
                  onClick={() => onOpen?.(preview)}
                  className="inline-flex shrink-0 items-center gap-1 rounded-[6px] bg-forest px-2.5 py-1.5 text-[10.5px] font-semibold text-cream hover:bg-forest-deep"
                >
                  View details <ExternalLink size={10} />
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {!points.length ? (
        <div className="pointer-events-none absolute inset-0 z-[580] flex items-center justify-center px-6">
          <p className="rounded-[8px] border border-line bg-surface/95 px-3 py-2 text-center text-[11.5px] text-muted shadow-soft">
            {emptyLabel}
          </p>
        </div>
      ) : null}

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[580] flex items-end justify-between gap-2 p-2">
        <p className="rounded bg-surface/85 px-1.5 py-0.5 text-[9px] text-muted">
          Map © OpenStreetMap · {points.length} plotted
          {missing > 0
            ? ` · ${missing} ${plural(missing, "stay")} without coordinates`
            : ""}
        </p>
      </div>
    </div>
  );
}
