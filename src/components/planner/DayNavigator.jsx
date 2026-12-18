import { useEffect, useRef } from "react";
import { Cloud, CloudRain, CloudSun, Plus, Sun } from "lucide-react";
import cx from "../../lib/cx";
import { addDays, dateLabel, duration, plural } from "../../lib/format";
import { forecastFor } from "../../lib/weather";
import { dayPlanSummary } from "../../lib/itineraryBlocks";

function WeatherChip({ day, weather }) {
  if (!weather || weather.status !== "ready") return null;
  const row = forecastFor(weather, day.date || day._date);
  if (!row) return null;
  const Icon = row.code >= 95 ? CloudRain : row.code >= 61 ? CloudRain : row.code >= 45 ? Cloud : row.code >= 3 ? CloudSun : Sun;
  const rain = Number(row.rainChance) || 0;
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 text-[9.5px] font-semibold",
        rain >= 55 ? "text-[#a4471f] dark:text-terra" : "text-muted",
      )}
      title={`${row.label} · ${Math.round(row.min)}–${Math.round(row.max)}°C${row.rainChance != null ? ` · ${row.rainChance}% rain` : ""}`}
    >
      <Icon size={11} strokeWidth={2} />
      {Math.round(row.max)}°
    </span>
  );
}

/**
 * The horizontal day strip: every day of the trip in one scrollable rail with
 * its date, neighbourhood, how full it is and the forecast for that date. It is
 * the primary way to move between days on the planner; the vertical day blocks
 * remain the workspace itself.
 */
export default function DayNavigator({
  days = [],
  startDate,
  activeDayId,
  onSelect,
  onAddDay,
  onDropStop,
  weather = null,
  destination = "",
}) {
  const railRef = useRef(null);
  const activeRef = useRef(null);

  useEffect(() => {
    const node = activeRef.current;
    const rail = railRef.current;
    if (!node || !rail) return;
    const left = node.offsetLeft - rail.clientWidth / 2 + node.clientWidth / 2;
    rail.scrollTo({ left: Math.max(0, left), behavior: "smooth" });
  }, [activeDayId]);

  return (
    <div className="relative">
      <div className="flex items-baseline justify-between gap-3 px-1 pb-2">
        <p className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">Days</p>
        <p className="text-[10px] text-muted">
          {days.length} {plural(days.length, "day")} · scroll sideways
        </p>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-5 bg-gradient-to-r from-ground to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-6 bg-gradient-to-l from-ground to-transparent" />
      <div
        ref={railRef}
        className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto scroll-px-2 px-1 pt-0.5 pb-1.5"
        role="tablist"
        aria-label="Trip days"
      >
        {days.map((day, index) => {
          const date = day.date || addDays(startDate, index);
          const isActive = day.id === activeDayId;
          const plan = dayPlanSummary(day);
          const mins = plan.mins;
          const capacity = day.capacity;
          const fill = capacity?.utilization != null
            ? Math.min(1, capacity.utilization)
            : Math.min(1, plan.stops / 4);
          return (
            <button
              key={day.id}
              ref={isActive ? activeRef : null}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelect(day.id)}
              onDragOver={
                onDropStop
                  ? (event) => {
                      event.preventDefault();
                      event.currentTarget.dataset.dropTarget = "true";
                    }
                  : undefined
              }
              onDragLeave={
                onDropStop
                  ? (event) => {
                      delete event.currentTarget.dataset.dropTarget;
                    }
                  : undefined
              }
              onDrop={
                onDropStop
                  ? (event) => {
                      event.preventDefault();
                      delete event.currentTarget.dataset.dropTarget;
                      onDropStop(day.id);
                    }
                  : undefined
              }
              className={cx(
                "group relative w-[172px] shrink-0 snap-start overflow-hidden rounded-[10px] border px-3 py-2.5 text-left transition-all duration-200",
                isActive
                  ? "border-forest bg-forest text-cream shadow-soft"
                  : "border-line bg-surface text-ink hover:-translate-y-0.5 hover:border-sage hover:shadow-soft",
                "data-[drop-target=true]:border-terra data-[drop-target=true]:ring-2 data-[drop-target=true]:ring-terra/30",
              )}
            >
              <div className="flex items-baseline justify-between gap-2">
                <span
                  className={cx(
                    "text-[9.5px] font-bold tracking-[0.16em] uppercase",
                    isActive ? "text-cream/70" : "text-muted",
                  )}
                >
                  Day {String(index + 1).padStart(2, "0")}
                </span>
                {isActive ? (
                  <span className="h-1.5 w-1.5 rounded-full bg-terra" aria-hidden="true" />
                ) : (
                  <WeatherChip day={{ ...day, _date: date }} weather={weather} />
                )}
              </div>
              <p className="mt-1 font-display text-[15px] leading-tight tracking-[-0.01em]">
                {dateLabel(date, { weekday: "short", day: "numeric", month: "short" })}
              </p>
              <p className={cx("mt-0.5 truncate text-[10.5px]", isActive ? "text-cream/75" : "text-muted")}>
                {day.zoneName || destination || "Neighbourhood open"}
              </p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <span className={cx("truncate text-[9.5px] font-semibold", isActive ? "text-cream/80" : "text-muted")}>
                  {plan.stops
                    ? `${plan.stops} ${plural(plan.stops, "stop")}${mins ? ` · ${duration(mins)}` : ""}`
                    : plan.planned
                      ? `${plan.blocks} ${plural(plan.blocks, "block")}`
                      : "Nothing planned"}
                </span>
              </div>
              <span
                aria-hidden="true"
                className={cx(
                  "mt-1.5 block h-[3px] overflow-hidden rounded-full",
                  isActive ? "bg-ground/20" : "bg-ground",
                )}
              >
                <span
                  className={cx(
                    "block h-full rounded-full transition-[width] duration-500 ease-out",
                    isActive ? "bg-terra" : fill > 0.85 ? "bg-terra" : "bg-forest",
                  )}
                  style={{ width: `${Math.round(fill * 100)}%` }}
                />
              </span>
            </button>
          );
        })}

        {onAddDay ? (
          <button
            type="button"
            onClick={onAddDay}
            className="flex w-[120px] shrink-0 snap-start flex-col items-center justify-center gap-1 rounded-[10px] border border-dashed border-line-strong text-muted transition-colors hover:border-forest hover:bg-surface hover:text-forest"
          >
            <Plus size={15} />
            <span className="text-[10.5px] font-semibold">Add a day</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}
