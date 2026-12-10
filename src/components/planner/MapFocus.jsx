import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Clock, LayoutList, Map as MapIcon, Pin, X } from "lucide-react";
import TravelMap, { CATEGORY_COLORS } from "../map/TravelMap";
import cx from "../../lib/cx";
import { dateLabel, addDays, duration, plural } from "../../lib/format";

const label = (value) =>
  String(value || "place")
    .replace(/[_-]/g, " ")
    .replace(/^\w/, (c) => c.toUpperCase());

/**
 * Map focus mode: the trip map expanded to the whole screen with category
 * filters, a day/trip scope and a list view of exactly the same points.
 */
export default function MapFocus({
  open,
  onClose,
  days = [],
  startDate,
  activeDayId,
  onActiveDay,
  selectedStopId,
  onSelectStop,
  extraPoints = [],
}) {
  const [scope, setScope] = useState("day");
  const [view, setView] = useState("map");
  const [hidden, setHidden] = useState([]);

  useEffect(() => {
    if (!open) return undefined;
    setHidden([]);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const activeIndex = Math.max(0, days.findIndex((day) => day.id === activeDayId));

  const rows = useMemo(() => {
    const scoped = scope === "trip" ? days : days.filter((day) => day.id === activeDayId);
    return scoped.map((day) => ({
      day,
      index: days.findIndex((d) => d.id === day.id),
      stops: (day.stops || []).filter(
        (stop) => stop.lat != null && stop.lng != null && Number.isFinite(Number(stop.lat)),
      ),
    }));
  }, [days, scope, activeDayId]);

  const points = useMemo(() => {
    const scheduled = rows.flatMap(({ day, index, stops }) =>
      stops.map((stop, order) => ({
        // A place can appear on two days, so the map id carries the day too.
        id: `${day.id}:${stop.id}`,
        stopId: stop.id,
        name: stop.name,
        category: stop.category || "attraction",
        lat: Number(stop.lat),
        lng: Number(stop.lng),
        address: stop.address || null,
        dayIndex: index,
        order: order + 1,
        time: stop.time || null,
        duration: stop.duration || null,
      })),
    );
    const extras = (extraPoints || [])
      .filter((p) => p.lat != null && p.lng != null && Number.isFinite(Number(p.lat)))
      .map((p) => ({
        id: `extra:${p.id}`,
        stopId: p.id,
        name: p.name,
        category: "optional",
        lat: Number(p.lat),
        lng: Number(p.lng),
        address: p.address || null,
        optional: true,
        dayIndex: activeIndex,
      }));
    return [...scheduled, ...extras];
  }, [rows, extraPoints, activeIndex]);

  const categories = useMemo(() => {
    const seen = new Map();
    points.forEach((point) => {
      const key = String(point.category || "place").toLowerCase();
      seen.set(key, (seen.get(key) || 0) + 1);
    });
    return [...seen.entries()].sort((a, b) => b[1] - a[1]);
  }, [points]);

  const visible = useMemo(
    () => points.filter((point) => !hidden.includes(String(point.category || "place").toLowerCase())),
    [points, hidden],
  );

  const toggleCategory = (key) =>
    setHidden((prev) => (prev.includes(key) ? prev.filter((row) => row !== key) : [...prev, key]));

  if (!open) return null;

  const routePoints = visible.filter((point) => !point.optional);

  return createPortal(
    <div className="fixed inset-0 z-[94] flex flex-col bg-ground animate-fade" role="dialog" aria-modal="true" aria-label="Map focus mode">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <p className="geo-label">Map focus</p>
          <p className="mt-0.5 truncate font-display text-[20px] leading-tight text-ink">
            {scope === "trip"
              ? `Whole trip · ${points.length} ${plural(points.length, "pin")}`
              : `Day ${activeIndex + 1} · ${points.filter((p) => !p.optional).length} ${plural(points.filter((p) => !p.optional).length, "stop")}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="segmented" role="group" aria-label="Map scope">
            <button type="button" data-active={scope === "day"} onClick={() => setScope("day")}>
              This day
            </button>
            <button type="button" data-active={scope === "trip"} onClick={() => setScope("trip")}>
              Whole trip
            </button>
          </div>

          {scope === "day" && days.length > 1 ? (
            <label className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
              Day
              <select
                className="input input-sm w-auto py-1 text-[11.5px] font-semibold"
                value={activeDayId || ""}
                onChange={(event) => onActiveDay?.(event.target.value)}
                aria-label="Choose day for the map"
              >
                {days.map((day, index) => (
                  <option key={day.id} value={day.id}>
                    Day {index + 1} · {dateLabel(day.date || addDays(startDate, index), { day: "numeric", month: "short" })}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <div className="segmented" role="group" aria-label="Map or list view">
            <button type="button" data-active={view === "map"} onClick={() => setView("map")} aria-label="Map view">
              <MapIcon size={13} className="inline" />
            </button>
            <button type="button" data-active={view === "list"} onClick={() => setView("list")} aria-label="List view">
              <LayoutList size={13} className="inline" />
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11.5px] font-semibold text-ink transition-colors hover:border-terra hover:text-terra-strong"
          >
            <X size={13} /> Close
          </button>
        </div>
      </header>

      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-line bg-ground/60 px-4 py-2 sm:px-6">
        <button
          type="button"
          onClick={() => setHidden([])}
          className={cx("chip shrink-0 !py-1 !text-[10.5px]", hidden.length === 0 && "chip-active")}
        >
          All {points.length}
        </button>
        {categories.map(([key, count]) => (
          <button
            key={key}
            type="button"
            onClick={() => toggleCategory(key)}
            aria-pressed={!hidden.includes(key)}
            className={cx(
              "chip shrink-0 !py-1 !text-[10.5px]",
              hidden.includes(key) && "opacity-45 line-through",
            )}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{ background: CATEGORY_COLORS[key] || CATEGORY_COLORS.default }}
              aria-hidden="true"
            />
            {label(key)} {count}
          </button>
        ))}
        {!points.length ? <span className="text-[11px] text-muted">No mapped stops yet.</span> : null}
      </div>

      {view === "map" ? (
        <div className="min-h-0 flex-1 p-2 sm:p-4">
          <TravelMap
            points={visible}
            routePoints={routePoints}
            numbered
            route
            selectedId={visible.find((point) => point.stopId === selectedStopId)?.id || null}
            onSelect={(point) => onSelectStop?.(point.stopId || point.id)}
            height="100%"
            emptyLabel="Add a stop with a location to see it here"
            fitKey={`${scope}-${activeDayId}-${hidden.join(",")}`}
            className="h-full"
          />
        </div>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {rows.every((row) => !row.stops.length) ? (
            <p className="rounded-[10px] border border-dashed border-line px-4 py-10 text-center text-[12.5px] text-muted">
              Nothing on the map for this selection yet.
            </p>
          ) : (
            <ol className="mx-auto max-w-3xl space-y-4">
              {rows.map(({ day, index, stops }) =>
                stops.length ? (
                  <li key={day.id}>
                    <div className="flex items-baseline justify-between gap-3 border-b border-line pb-1.5">
                      <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">
                        Day {index + 1} · {dateLabel(day.date || addDays(startDate, index))}
                      </p>
                      <p className="text-[10px] text-muted">{day.zoneName || ""}</p>
                    </div>
                    <ul className="mt-1.5 divide-y divide-line">
                      {stops.map((stop, order) => {
                        const key = String(stop.category || "place").toLowerCase();
                        if (hidden.includes(key)) return null;
                        const isSelected = stop.id === selectedStopId;
                        return (
                          <li key={stop.id}>
                            <button
                              type="button"
                              onClick={() => {
                                onSelectStop?.(stop.id);
                                setView("map");
                              }}
                              className={cx(
                                "flex w-full items-center gap-3 px-1 py-2.5 text-left transition-colors",
                                isSelected ? "bg-sage-soft/60" : "hover:bg-shell/60",
                              )}
                            >
                              <span
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-cream"
                                style={{ background: CATEGORY_COLORS[key] || CATEGORY_COLORS.default }}
                              >
                                {order + 1}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[12.5px] font-bold text-ink">{stop.name}</span>
                                <span className="flex flex-wrap items-center gap-x-2 text-[10.5px] text-muted">
                                  <span className="capitalize">{label(key)}</span>
                                  {stop.time ? (
                                    <span className="inline-flex items-center gap-1">
                                      <Clock size={10} /> {stop.time}
                                      {stop.duration ? ` · ${duration(stop.duration)}` : ""}
                                    </span>
                                  ) : null}
                                  {stop.address ? <span className="truncate">{stop.address}</span> : null}
                                </span>
                              </span>
                              <Pin size={13} className="shrink-0 text-sage" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </li>
                ) : null,
              )}
            </ol>
          )}
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-2 text-[10px] text-muted sm:px-6">
        <span>
          Dashed line joins stops in planned order — a direct line, not a road route.
        </span>
        <span>{visible.length} of {points.length} pins shown · OpenStreetMap</span>
      </footer>
    </div>,
    document.body,
  );
}
