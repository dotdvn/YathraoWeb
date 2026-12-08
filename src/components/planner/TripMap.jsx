import { Maximize2 } from "lucide-react";
import TravelMap from "../map/TravelMap";
import cx from "../../lib/cx";

/**
 * The planner's map card. Keeps the existing header (day switcher) and footer,
 * but the canvas is now a real OpenStreetMap you can pan, zoom and click.
 */
export default function TripMap({
  days,
  activeDayId,
  onActiveDay,
  selectedStopId,
  onSelectStop,
  extraPoints = [],
  onExpand,
}) {
  const activeDay = days.find((d) => d.id === activeDayId) || days[0];
  const stops = (activeDay?.stops || []).filter(
    (s) =>
      s.lat != null &&
      s.lng != null &&
      Number.isFinite(Number(s.lat)) &&
      Number.isFinite(Number(s.lng)),
  );
  const scheduled = stops.map((stop) => ({
    id: stop.id,
    name: stop.name,
    category: stop.category || "attraction",
    lat: stop.lat,
    lng: stop.lng,
    address: stop.address,
  }));
  const optional = (extraPoints || [])
    .filter(
      (p) =>
        p.lat != null &&
        p.lng != null &&
        Number.isFinite(Number(p.lat)) &&
        Number.isFinite(Number(p.lng)),
    )
    .map((p) => ({
      id: p.id,
      name: p.name,
      category: "optional",
      lat: p.lat,
      lng: p.lng,
      address: p.address || null,
      optional: true,
    }));
  const points = [...scheduled, ...optional];

  return (
    <div className="overflow-hidden rounded-[12px] border border-line bg-surface">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2.5">
        <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.12em] text-muted uppercase">
          Route map
          {onExpand ? (
            <button
              type="button"
              onClick={onExpand}
              className="ml-1 flex items-center gap-1 rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-bold text-forest transition-colors hover:border-sage hover:bg-sage-soft/50"
              aria-label="Open map focus mode"
            >
              <Maximize2 size={10} /> Expand
            </button>
          ) : null}
        </p>
        <div className="flex flex-wrap justify-end gap-1">
          {days.map((day, index) => (
            <button
              key={day.id}
              type="button"
              onClick={() => onActiveDay(day.id)}
              aria-pressed={day.id === activeDay?.id}
              className={cx(
                "rounded-full px-2 py-0.5 text-[10.5px] font-bold transition-colors",
                day.id === activeDay?.id
                  ? "bg-forest text-cream"
                  : "border border-line text-muted hover:border-sage hover:text-forest",
              )}
            >
              D{index + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="p-2">
        <TravelMap
          points={points}
          routePoints={scheduled}
          numbered
          route
          selectedId={selectedStopId}
          onSelect={(point) => onSelectStop?.(point.id)}
          height="330px"
          emptyLabel="Add a stop to see it here"
          fitKey={activeDay?.id}
        />
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2.5">
        <p className="text-[10.5px] leading-snug text-muted">
          {stops.length
            ? `${stops.length} ${stops.length === 1 ? "stop" : "stops"} on day ${
                days.findIndex((d) => d.id === activeDay?.id) + 1
              }${optional.length ? ` · ${optional.length} optional nearby` : ""}`
            : "No stops on this day yet"}
        </p>
        <p className="text-[10px] text-muted">Live map · OpenStreetMap</p>
      </div>
    </div>
  );
}
