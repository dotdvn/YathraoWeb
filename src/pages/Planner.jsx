import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  ChevronDown,
  CloudSun,
  Compass,
  FileText,
  Map as MapIcon,
  MapPin,
  Plus,
  RotateCcw,
  Save,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Ticket,
  Trash2,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import TripMap from "../components/planner/TripMap";
import StopRow from "../components/planner/StopRow";
import DayNavigator from "../components/planner/DayNavigator";
import MapFocus from "../components/planner/MapFocus";
import AddStopDialog from "../components/planner/AddStopDialog";
import ItineraryTimeline from "../components/planner/ItineraryTimeline";
import BlockEditorDialog from "../components/planner/BlockEditorDialog";
import { dayPlanSummary, fitSequenceTimes, resolveDayBlocks } from "../lib/itineraryBlocks";
import BudgetCalculator from "../components/budget/BudgetCalculator";
import cx from "../lib/cx";
import { useTrip } from "../context/TripContext";
import {
  DISCOVERY_RADII,
  PACE_PROFILES,
  applyFoodSelection,
  assessAddition,
  classifyStop,
  discoverNearby,
  discoverNearbyFood,
  findReplacement,
  generateItinerary,
  rescheduleStops,
  staysNearby,
  summarizeDayCapacity,
} from "../lib/itineraryEngine";
import {
  ATMOSPHERE_OPTIONS,
  BUDGET_OPTIONS,
  CUISINE_OPTIONS,
  DIET_OPTIONS,
  EMPTY_FOOD_PREFERENCES,
  FOOD_TYPE_OPTIONS,
  foodPreferenceCount,
} from "../data/foodDetails";
import {
  fetchLiveNearby,
  livePlaceToCard,
  liveStayToCard,
  mergeNearbyCards,
} from "../lib/nearby";
import { readStore, writeStore } from "../lib/storage";
import { loadPreferences, toFoodPreferences } from "../lib/preferences";
import {
  fetchForecast,
  forecastFor,
  isWetCode,
  weatherAdvisory,
} from "../lib/weather";
import { attractions } from "../data/attractions";
import { destinations } from "../data/destinations";
import { useToast } from "../context/ToastContext";
import PageHeaderMarks from "../components/ui/PageHeaderMarks";
import { useSeo } from "../lib/seo";
import { trackEvent } from "../lib/analytics";
import {
  addDays,
  dateLabel,
  duration,
  inr,
  legEstimate,
  longDate,
  nightsBetween,
  plural,
  todayISO,
  uid,
} from "../lib/format";

function DayBlock({
  day,
  index,
  startDate,
  draggingStopId = null,
  selectedStopId,
  onSelectStop,
  onAddStop,
  onRemoveDay,
  canRemove,
  updateStop,
  removeStop,
  moveStop,
  onDrop,
  onDragStart,
  pace,
  nearbyByStop = {},
  nearbyLoading = {},
  optionalNearby = [],
  onAddNearby,
  onIgnoreNearby,
  onSaveNearby,
  onPreviewNearby,
  foodByStop = {},
  foodPreferences = null,
  staysByStop = {},
  currentStayId = null,
  compareStayIds = [],
  onSelectFood,
  onRemoveFood,
  onSelectStay,
  onCompareStay,
  dayOptions = [],
  onFitDayTimes,
  onAddBlock,
  onEditBlock,
  onUpdateBlock,
  onRemoveBlock,
  onDuplicateBlock,
  onMoveBlock,
  onMoveBlockToDay,
  onUpdateDay,
}) {
  const blocks = resolveDayBlocks(day);
  const plan = dayPlanSummary(day);
  const date = addDays(startDate, index);
  const cap =
    day.capacity ||
    summarizeDayCapacity(day.stops, {
      pace,
      dayStart: "09:00",
      endLimit: day.endLimit || "22:30",
    });
  const selectedFood = day.stops.filter(
    (entry) => entry.selectedByUser && entry.placeType === "food",
  );
  // Days start open on desktop and closed on a phone, where the list is long.
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 640,
  );

  return (
    <section
      id={`day-${day.id}`}
      className="scroll-mt-[92px] overflow-hidden rounded-[12px] border border-line bg-surface sm:rounded-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-ground/40 px-4 py-3">
        <div>
          <p className="text-[10px] font-bold tracking-[0.16em] text-sage-strong uppercase">
            Day {index + 1}
          </p>
          <h3 className="mt-0.5 text-[14.5px] font-bold text-ink">
            {longDate(date)}
          </h3>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="text-right">
            <p className="text-[11px] font-semibold text-ink">
              {plan.stops} {plural(plan.stops, "stop")}
            </p>
            <p className="text-[10px] text-muted">
              {plan.mins > 0
                ? `${duration(plan.mins)} of visits`
                : plan.planned
                  ? `${plan.blocks} ${plural(plan.blocks, "block")}`
                  : "Nothing planned yet"}
              {plan.fees > 0 ? ` · ${inr(plan.fees)} entry` : ""}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-expanded={!collapsed}
            aria-controls={`day-body-${day.id}`}
            aria-label={collapsed ? `Open day ${index + 1}` : `Collapse day ${index + 1}`}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-muted transition-colors hover:bg-shell hover:text-ink"
          >
            <ChevronDown
              size={15}
              className={cx("transition-transform", collapsed ? "-rotate-90" : "rotate-0")}
            />
          </button>
          {canRemove && (
            <button
              type="button"
              onClick={() => onRemoveDay(day.id)}
              className="rounded-full p-2.5 text-muted transition-colors hover:bg-terra-soft hover:text-[#a4471f]"
              aria-label={`Remove day ${index + 1}`}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {cap ? (
        <div className="border-b border-line bg-surface px-4 py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11.5px] font-semibold text-ink">
              {cap.majorCount} major attractions planned
              <span className="font-normal text-muted">
                {" "}
                · {cap.paceLabel} pace
              </span>
            </p>
            <span
              className={cx(
                "rounded-full px-2 py-0.5 text-[9.5px] font-bold tracking-wide uppercase",
                cap.status === "full"
                  ? "bg-terra-soft text-[#a4471f]"
                  : cap.status === "open"
                    ? "bg-ground text-muted"
                    : "bg-sage-soft text-forest",
              )}
            >
              {cap.status === "full"
                ? "Full"
                : cap.status === "open"
                  ? "Room to add"
                  : cap.status === "overloaded"
                    ? "Overloaded"
                    : "Comfortable"}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ground">
            <div
              className={cx(
                "h-full rounded-full",
                cap.status === "full" ? "bg-terra" : "bg-forest",
              )}
              style={{
                width: `${Math.min(100, Math.round((cap.utilization || 0) * 100))}%`,
              }}
            />
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-muted">
            Travel {duration(cap.travelMins)} · Sightseeing{" "}
            {duration(cap.sightseeingMins)} · Breaks{" "}
            {duration((cap.mealMins || 0) + (cap.breakMins || 0))} · Free{" "}
            {duration(cap.freeMins)}
            {cap.walkingKm ? ` · ${cap.walkingKm} km on foot` : ""} · soft
            target {cap.targetMin}–{cap.targetMax} major
            {cap.maxFeasibleMajor != null &&
            cap.maxFeasibleMajor < cap.targetMax
              ? ` · ${cap.maxFeasibleMajor} fit today`
              : ""}
          </p>
        </div>
      ) : null}

      <div
        id={`day-body-${day.id}`}
        hidden={collapsed}
        className="px-3 pt-3 pb-3 sm:px-4 sm:pb-4"
      >
        <ItineraryTimeline
          day={day}
          index={index}
          blocks={blocks}
          stops={day.stops}
          days={dayOptions}
          onAdd={(preset) => onAddBlock(day.id, preset)}
          onEdit={(block) => onEditBlock(day.id, block)}
          onUpdate={(blockId, changes) => onUpdateBlock(day.id, blockId, changes)}
          onRemove={(blockId) => onRemoveBlock(day.id, blockId)}
          onDuplicate={(blockId) => onDuplicateBlock(day.id, blockId)}
          onMove={(from, to) => onMoveBlock(day.id, from, to)}
          onMoveToDay={(blockId, toDayId) => onMoveBlockToDay(day.id, blockId, toDayId)}
          onFitTimes={() => onFitDayTimes(day.id)}
          onUpdateDay={onUpdateDay ? (changes) => onUpdateDay(day.id, changes) : undefined}
        />

        <p className="mt-4 mb-1.5 flex items-center gap-2 text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
          Stops, food & stays
          <span className="h-px flex-1 bg-line" aria-hidden="true" />
        </p>

        {day.stops.length ? (
          <ol className="space-y-0">
            {day.stops.map((stop, stopIndex) => {
              const next = day.stops[stopIndex + 1];
              const leg = next ? legEstimate(stop, next) : null;
              return (
                <StopRow
                  key={stop.id}
                  stop={stop}
                  dayId={day.id}
                  index={stopIndex}
                  total={day.stops.length}
                  leg={leg}
                  selected={selectedStopId === stop.id}
                  dragging={draggingStopId === stop.id}
                  onSelect={onSelectStop}
                  onUpdate={updateStop}
                  onRemove={removeStop}
                  onMove={(from, to) => moveStop(day.id, from, to)}
                  onDragStart={(dayId, from) => onDragStart(dayId, from)}
                  onDrop={(to) => onDrop(day.id, to)}
                  nearby={nearbyByStop[stop.id] || []}
                  nearbyLoading={Boolean(nearbyLoading[stop.id])}
                  onAddNearby={(item) => onAddNearby(day.id, item)}
                  onIgnoreNearby={onIgnoreNearby}
                  onSaveNearby={onSaveNearby}
                  onPreviewNearby={(item) => onPreviewNearby(day.id, item)}
                  foodNearby={foodByStop[stop.id] || []}
                  foodPreferences={foodPreferences}
                  selectedFood={day.stops.filter(
                    (entry) =>
                      entry.selectedByUser && entry.placeType === "food",
                  )}
                  staysNearby={staysByStop[stop.id] || []}
                  currentStayId={currentStayId}
                  compareStayIds={compareStayIds}
                  onSelectFood={onSelectFood}
                  onRemoveFood={onRemoveFood}
                  onSelectStay={onSelectStay}
                  onCompareStay={onCompareStay}
                />
              );
            })}
          </ol>
        ) : plan.planned ? (
          <p className="rounded-[10px] border border-dashed border-line bg-ground/30 px-3 py-2.5 text-[11px] text-muted">
            No extra stops added. Your timeline above is the plan.
          </p>
        ) : (
          <EmptyState
            compact
            icon={Ticket}
            title="A blank day"
            className="bg-ground/40"
          >
            Tap \"Add a stop\" to pick attractions, or use Auto-plan to fill
            this day automatically. Leave room for lunch.
          </EmptyState>
        )}

        {selectedFood.length ? (
          <div className="mt-2.5 rounded-[10px] border border-line bg-sage-soft/30 p-2.5">
            <p className="text-[10px] font-bold tracking-[0.1em] text-forest uppercase">
              Your selected food stops
            </p>
            <ul className="mt-1 space-y-0.5">
              {selectedFood.map((stop) => (
                <li
                  key={stop.id}
                  className="flex items-center justify-between gap-2 text-[10.5px]"
                >
                  <span className="min-w-0 truncate text-ink">
                    <span className="font-semibold">{stop.name}</span>
                    <span className="text-muted">
                      {" "}
                      ·{" "}
                      {stop.mealType === "optional"
                        ? "optional stop"
                        : stop.mealType}
                      {stop.cuisine?.length
                        ? ` · ${stop.cuisine.join(", ")}`
                        : ""}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveFood(day.id, stop)}
                    className="shrink-0 rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-[#a4471f] transition-colors hover:border-terra"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {optionalNearby.length ? (
          <div className="mt-2.5 rounded-[10px] border border-dashed border-line-strong/70 bg-ground/30 p-2.5">
            <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
              <Compass size={11} /> Optional nearby places
            </p>
            <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
              These did not make the schedule. Adding one recalculates the whole
              day.
            </p>
            <ul className="mt-1.5 space-y-1">
              {optionalNearby.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-2 rounded-[7px] border border-line bg-surface px-2 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-semibold text-ink">
                      {item.name}
                    </p>
                    <p className="truncate text-[9.5px] text-muted">
                      {item.walkMins} min walk · {item.category} · {item.why}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => onAddNearby(day.id, item, true)}
                      className="rounded-[5px] border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-forest transition-colors hover:border-sage hover:bg-sage-soft/40"
                    >
                      Add
                    </button>
                    <button
                      type="button"
                      onClick={() => onIgnoreNearby(item)}
                      className="rounded-[5px] border border-line px-1.5 py-0.5 text-[9.5px] text-muted transition-colors hover:border-terra hover:text-[#a4471f]"
                    >
                      Ignore
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onAddStop(day.id, index)}
          className="mt-2.5 w-full border-dashed text-forest hover:border-forest hover:bg-sage-soft/50"
        >
          <Plus size={14} /> Add a stop to day {index + 1}
        </Button>
      </div>
    </section>
  );
}

export default function Planner() {
  // The planner holds a signed-in traveller's own itinerary. It is private and
  // must not be indexed or shared as a public page.
  useSeo({
    title: "Planner",
    description:
      "Build a day by day schedule with From, To and end times, a schedule view, and an editable day cut-off.",
    path: "/plan",
    private: true,
  });
  const {
    trip,
    setTrip,
    setField,
    addStop,
    removeStop,
    updateStop,
    moveStop,
    moveStopToDay,
    addBlock,
    updateBlock,
    removeBlock,
    duplicateBlock,
    moveBlock,
    moveBlockToDay,
    setDayBlocks,
    syncStopBlock,
    addDay,
    removeDay,
    setDateRange,
    setStay,
    updateExpenses,
    newTrip,
    resetTrip,
    loadSample,
    saveCurrentTrip,
    budget,
    stopCount,
    tripEnd,
    user,
  } = useTrip();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  const [activeDayId, setActiveDayId] = useState(() => {
    const raw = params.get("day");
    if (raw == null) return trip.days[0]?.id;
    const index = Number(raw);
    return Number.isInteger(index)
      ? trip.days[index]?.id || trip.days[0]?.id
      : trip.days[0]?.id;
  });
  const appliedDayParam = useRef(params.get("day"));
  const [selectedStopId, setSelectedStopId] = useState(null);
  const [addTarget, setAddTarget] = useState(null);
  const [blockEditor, setBlockEditor] = useState(null);
  const [dragSource, setDragSource] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const storedPrefs = useMemo(() => loadPreferences(), []);
  const [interests, setInterests] = useState(() =>
    (storedPrefs.interests || [])
      .map((item) => item.toLowerCase().replace(/\s+/g, "-"))
      .slice(0, 1),
  );
  const [selectedPlace, setSelectedPlace] = useState("");
  const [pace, setPace] = useState(storedPrefs.pace || "balanced");
  const [maxPlaces, setMaxPlaces] = useState(0);
  const [generateOpen, setGenerateOpen] = useState(false);
  const [nearbyHidden, setNearbyHidden] = useState([]);
  const [liveNearby, setLiveNearby] = useState({});
  const [nearbyLoading, setNearbyLoading] = useState({});
  const [mapExtra, setMapExtra] = useState([]);
  const [optionalExtra, setOptionalExtra] = useState([]);
  const [savedNearby, setSavedNearby] = useState(() =>
    readStore("savedNearby", []),
  );
  const [foodPreferences, setFoodPreferences] = useState(() => {
    const stored = readStore("foodPreferences", null);
    return stored || toFoodPreferences(storedPrefs);
  });
  const [compareStayIds, setCompareStayIds] = useState([]);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [liveStaysByStop, setLiveStaysByStop] = useState({});
  const [weather, setWeather] = useState(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustDayId, setAdjustDayId] = useState(null);
  const [focusMapOpen, setFocusMapOpen] = useState(false);

  // Links such as /plan?day=2 from the command centre and calendar open that
  // day directly. Only apply a new value, so edits never yank the day back.
  useEffect(() => {
    const raw = params.get("day");
    if (raw == null || raw === appliedDayParam.current) return;
    appliedDayParam.current = raw;
    const index = Number(raw);
    const day = Number.isInteger(index) ? trip.days[index] : null;
    if (day) {
      setActiveDayId(day.id);
      document
        .getElementById(`day-${day.id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [params, trip.days]);

  // On first load, honour the day in the URL after the itinerary has painted.
  useEffect(() => {
    const raw = params.get("day");
    if (raw == null) return undefined;
    const index = Number(raw);
    const day = Number.isInteger(index) ? trip.days[index] : null;
    if (!day) return undefined;
    const timer = setTimeout(() => {
      document
        .getElementById(`day-${day.id}`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 220);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const prefill = useMemo(() => {
    if (params.get("from") !== "search") return null;
    const destination = params.get("destination");
    const start = params.get("start");
    const end = params.get("end");
    if (!destination || !start || !end) return null;
    return {
      destination,
      start,
      end,
      nights: nightsBetween(start, end),
      travellers: Number(params.get("travellers")) || 2,
      budget: Number(params.get("budget")) || 45000,
    };
  }, [params]);

  // Auto-plan state handled via handleGenerateItinerary
  useEffect(() => {
    if (!trip.destination) {
      setWeather(null);
      return undefined;
    }
    const match = destinations.find((item) =>
      trip.destination.toLowerCase().includes(item.name.toLowerCase()),
    );
    if (!match) {
      setWeather({
        status: "unavailable",
        reason: "No coordinates recorded for this destination.",
      });
      return undefined;
    }
    const controller = new AbortController();
    setWeatherLoading(true);
    fetchForecast(match.lat, match.lng, { days: 7, signal: controller.signal })
      .then((result) => {
        if (result.status !== "aborted") setWeather(result);
      })
      .finally(() => setWeatherLoading(false));
    return () => controller.abort();
  }, [trip.destination]);

  const adjustDay =
    trip.days.find((day) => day.id === adjustDayId) ||
    trip.days.find((day) => day.id === activeDayId) ||
    trip.days[0];

  const shiftRemainingStops = (minutes) => {
    if (!adjustDay) return;
    const now = new Date();
    const todayIso = now.toISOString().slice(0, 10);
    const cutoff =
      adjustDay.date === todayIso ? now.getHours() * 60 + now.getMinutes() : -1;
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((day) => {
        if (day.id !== adjustDay.id) return day;
        return {
          ...day,
          stops: day.stops.map((stop) => {
            if (stop.visited || stop.skipped) return stop;
            const [hours, mins] = String(stop.time || "09:00")
              .split(":")
              .map(Number);
            const start = hours * 60 + (mins || 0);
            if (cutoff > 0 && start < cutoff) return stop;
            const next = (((start + minutes) % 1440) + 1440) % 1440;
            return {
              ...stop,
              time: `${String(Math.floor(next / 60)).padStart(2, "0")}:${String(next % 60).padStart(2, "0")}`,
            };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    }));
    toast(
      `Remaining stops moved ${minutes} minutes later. Visited stops, notes and pins are untouched.`,
    );
  };

  const relaxDay = () => {
    if (!adjustDay) return null;
    const candidates = adjustDay.stops.filter(
      (stop) =>
        !stop.pinned &&
        !stop.selectedByUser &&
        !stop.visited &&
        !stop.isMeal &&
        !stop.isRest &&
        stop.tier !== "major",
    );
    const drop = candidates[candidates.length - 1];
    if (!drop) {
      toast(
        "Every remaining stop is pinned, a meal or a major sight — nothing optional is left to drop.",
        "info",
      );
      return null;
    }
    removeStop(adjustDay.id, drop.id);
    toast(
      `${drop.name} removed to relax the day. Pinned stops and your chosen food stay.`,
    );
    return drop;
  };

  const skipInAdjust = (stop, closed = false) => {
    if (!adjustDay) return;
    updateStop(adjustDay.id, stop.id, {
      skipped: true,
      notes: closed
        ? [stop.notes, "Reported closed during the trip."]
            .filter(Boolean)
            .join(" ")
        : stop.notes,
    });
    toast(
      closed
        ? `${stop.name} marked closed and skipped.`
        : `${stop.name} skipped.`,
      "info",
    );
  };

  useEffect(() => {
    if (!trip.days.some((day) => day.id === activeDayId)) {
      setActiveDayId(trip.days[0]?.id);
    }
  }, [trip.days, activeDayId]);

  const addTargetIndex = trip.days.findIndex((day) => day.id === addTarget);
  const addDestination =
    trip.days.flatMap((day) => day.stops)[0]?.destination ||
    trip.destination ||
    "Fort Kochi";

  const startFromPrefill = () => {
    const days = Array.from(
      { length: Math.max(1, prefill.nights + 1) },
      () => ({ id: uid("day"), stops: [] }),
    );
    if (stopCount > 0) saveCurrentTrip();
    newTrip({
      destination: prefill.destination,
      startDate: prefill.start,
      endDate: prefill.end,
      travellers: prefill.travellers,
      budget: prefill.budget,
      name: `${prefill.destination} trip`,
      days,
    });
    setActiveDayId(days[0].id);
    setParams({}, { replace: true });
    setSelectedStopId(null);
    toast(
      `New ${prefill.nights}-night plan for ${prefill.destination}. Your previous itinerary is in My Trips.`,
    );
  };

  const handleAddStop = (dayId, index) => {
    setAddTarget(dayId);
    setActiveDayId(dayId);
  };

  /* --------------------------------------------------- itinerary timeline */

  const dayOptions = useMemo(
    () => trip.days.map((day, index) => ({ id: day.id, label: `Day ${index + 1}` })),
    [trip.days],
  );

  const editorDay = blockEditor
    ? trip.days.find((day) => day.id === blockEditor.dayId) || null
    : null;

  const openBlockEditor = (dayId, block = null, preset = "visit") => {
    setActiveDayId(dayId);
    // The "add" buttons pass a type key, the edit buttons pass a block.
    const existing = block && typeof block === "object" ? block : null;
    setBlockEditor({
      dayId,
      block: existing,
      preset: existing?.type || (typeof block === "string" ? block : preset),
    });
  };

  const handleSaveBlock = (block) => {
    if (!blockEditor?.dayId) return;
    const { dayId, block: existing } = blockEditor;
    if (existing) {
      updateBlock(dayId, existing.id, block);
      toast("Block updated.");
    } else {
      addBlock(dayId, block);
      trackEvent("planner_block_added", { block_type: block.type || "custom" });
      toast(`${block.title} added to the timeline.`);
    }
  };

  const handleFitDayTimes = (dayId) => {
    setDayBlocks(dayId, (blocks) => fitSequenceTimes(blocks));
    toast("Overlapping blocks moved to the end of the block above them.", "info");
  };

  const handleUpdateDay = (dayId, changes) => {
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((day) =>
        day.id === dayId ? { ...day, ...changes } : day,
      ),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleMoveBlockToDay = (fromDayId, blockId, toDayId) => {
    const target = trip.days.findIndex((day) => day.id === toDayId);
    moveBlockToDay(fromDayId, blockId, toDayId);
    if (target >= 0) toast(`Block moved to day ${target + 1}.`);
  };

  const handleDrop = (dayId, toIndex) => {
    if (!dragSource || dragSource.dayId !== dayId) {
      setDragSource(null);
      return;
    }
    moveStop(dayId, dragSource.index, toIndex);
    setDragSource(null);
  };

  const handleSave = async () => {
    try {
      const record = await saveCurrentTrip();
      trackEvent("planner_trip_saved");
      toast(`"${record?.name || trip.name}" saved to My Trips.`);
    } catch (err) {
      toast(err.message || "Could not save this trip just now.", "error");
    }
  };

  const handleSaveDraft = () => {
    const key = user ? "draft" : "guestDraft";
    writeStore(key, { ...trip, updatedAt: new Date().toISOString() });
    toast("Draft saved.");
  };

  const handleGenerateItinerary = async () => {
    const destination =
      trip.destination ||
      trip.days.flatMap((day) => day.stops).find((stop) => stop.destination)
        ?.destination ||
      "Fort Kochi";
    const result = generateItinerary({
      destination,
      startDate: trip.startDate,
      endDate: trip.endDate,
      hotelId: trip.stay?.id || null,
      travellers: trip.travellers,
      budget: trip.budget,
      interests: interests.length > 0 ? interests : undefined,
      pace,
      stay: trip.stay || null,
      preservedFood: trip.days.flatMap((day, dayIndex) =>
        (day.stops || [])
          .filter((stop) => stop.selectedByUser && stop.placeType === "food")
          .map((stop) => ({
            dayIndex,
            mealSlot: stop.mealType || "lunch",
            place: {
              id: stop.attractionId || stop.id,
              name: stop.name,
              category: stop.category,
              lat: stop.lat,
              lng: stop.lng,
              fee: stop.fee,
              visitMins: stop.duration,
              cuisine: stop.cuisine,
              diet: stop.diet,
              priceRange: stop.priceRange,
              foodTypes: stop.foodTypes,
              destination: stop.destination,
              why: "You selected this food stop earlier.",
            },
          })),
      ),
      maxPlaces: maxPlaces > 0 ? maxPlaces : undefined,
    });
    const pinnedByDay = trip.days.map((day) =>
      day.stops.filter((stop) => stop.pinned),
    );
    const newDays = result.days.map((day, dayIndex) => {
      const generated = day.stops.map((st) => ({ ...st }));
      const pinned = (pinnedByDay[dayIndex] || []).filter(
        (stop) =>
          !generated.some(
            (row) =>
              row.name === stop.name ||
              (row.attractionId && row.attractionId === stop.attractionId),
          ),
      );
      const merged = [...generated, ...pinned];
      const res = pinned.length
        ? rescheduleStops(merged, {
            dayStart: "09:00",
            endLimit: day.endLimit || "22:30",
            pace,
            startPoint: null,
          })
        : null;
      return {
        id: day.id,
        date: day.date,
        zoneId: day.zoneId,
        zoneName: day.zoneName,
        endLimit: day.endLimit,
        pace: day.pace,
        capacity: res?.capacity
          ? { ...day.capacity, ...res.capacity }
          : day.capacity,
        optionalNearby: day.optionalNearby,
        excluded: day.excluded,
        preservedFood: day.preservedFood,
        stops: res ? res.stops : generated,
      };
    });
    setTrip((prev) => ({
      ...prev,
      destination: result.destination,
      days: newDays,
      updatedAt: new Date().toISOString(),
    }));
    setOptionalExtra([]);
    setMapExtra([]);
    const summary = result.days
      .map(
        (day) =>
          `Day ${day.index + 1}: ${day.capacity.majorCount} major (target ${day.capacity.targetMin}–${day.capacity.targetMax})`,
      )
      .join(" · ");
    const keptFood = result.days.reduce(
      (sum, day) => sum + (day.preservedFood?.applied?.length || 0),
      0,
    );
    if (keptFood)
      toast(
        `${keptFood} food choice${keptFood === 1 ? "" : "s"} you picked were kept in the plan.`,
      );
    toast(`Itinerary generated. ${summary}. Click Auto-plan again to retry.`);
  };

  // The command palette can drive the planner from any page.
  useEffect(() => {
    const openMap = () => setFocusMapOpen(true);
    const autoPlan = () => handleGenerateItinerary();
    window.addEventListener("yatrao:focusmap", openMap);
    window.addEventListener("yatrao:autoplan", autoPlan);
    return () => {
      window.removeEventListener("yatrao:focusmap", openMap);
      window.removeEventListener("yatrao:autoplan", autoPlan);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDropOnDay = (dayId) => {
    if (!dragSource) return;
    const sourceDay = trip.days.find((day) => day.id === dragSource.dayId);
    const stop = sourceDay?.stops[dragSource.index];
    setDragSource(null);
    if (!stop || dayId === dragSource.dayId) return;
    moveStopToDay(dragSource.dayId, stop.id, dayId);
    const targetIndex = trip.days.findIndex((day) => day.id === dayId) + 1;
    toast(`${stop.name} moved to day ${targetIndex}.`);
  };

  const budgetValues = {
    accommodationPerNight:
      trip.stay?.pricePerNight ?? trip.expenses.accommodationPerNight,
    trainTotal: trip.expenses.trainTotal ?? 0,
    busTotal: trip.expenses.busTotal ?? 0,
    flightTotal: trip.expenses.flightTotal ?? 0,
    otherTransportTotal: trip.expenses.otherTransportTotal ?? 0,
    foodPerPersonPerDay: trip.expenses.foodPerPersonPerDay,
    attractionsPerPerson: trip.expenses.attractionsPerPerson,
    localPerDay: trip.expenses.localPerDay,
    otherTotal: trip.expenses.otherTotal,
    totalBudget: trip.budget,
  };

  const handleBudgetChange = (key, value) => {
    if (key === "totalBudget") setField("budget", value);
    else updateExpenses({ [key]: value });
  };

  const selectedDay =
    trip.days.find((day) => day.id === activeDayId) || trip.days[0];

  const scheduledIds = useMemo(
    () => new Set(trip.days.flatMap((day) => day.stops.map((stop) => stop.id))),
    [trip.days],
  );

  const nearbyByStop = useMemo(() => {
    const map = {};
    for (const day of trip.days) {
      const zone = day.zoneId
        ? { id: day.zoneId, name: day.zoneName, destination: day.zoneName }
        : null;
      for (const stop of day.stops) {
        if (stop.isMeal || stop.isRest || stop.lat == null) continue;
        const excluded = [...scheduledIds].filter((id) => id !== stop.id);
        const curated = stop.nearby?.length
          ? stop.nearby
          : discoverNearby(stop, {
              interests,
              excludeIds: excluded,
              zone,
              destination: stop.destination || trip.destination || null,
              maxRadiusM: DISCOVERY_RADII.explore,
              limit: 3,
            });
        const live = liveNearby[stop.id] || [];
        map[stop.id] = mergeNearbyCards(curated, live)
          .filter(
            (row) =>
              !nearbyHidden.includes(row.id) && !scheduledIds.has(row.id),
          )
          .slice(0, 5);
      }
    }
    return map;
  }, [
    trip.days,
    trip.destination,
    interests,
    nearbyHidden,
    liveNearby,
    scheduledIds,
  ]);

  useEffect(() => {
    if (!selectedStopId) return undefined;
    const stop = trip.days
      .flatMap((day) => day.stops)
      .find((item) => item.id === selectedStopId);
    if (!stop || stop.isMeal || stop.isRest || stop.lat == null)
      return undefined;
    if (liveNearby[stop.id]) return undefined;
    let alive = true;
    const controller = new AbortController();
    setNearbyLoading((prev) => ({ ...prev, [stop.id]: true }));
    fetchLiveNearby(stop, {
      radius: DISCOVERY_RADII.explore,
      signal: controller.signal,
    })
      .then((res) => {
        if (!alive) return;
        const zone = stop.zoneId
          ? {
              id: stop.zoneId,
              name: stop.zoneName,
              destination: stop.destination,
            }
          : null;
        const cards = (res.places || [])
          .map((place) => livePlaceToCard(place, stop, zone))
          .filter(Boolean)
          .slice(0, 6);
        setLiveNearby((prev) => ({ ...prev, [stop.id]: cards }));
      })
      .finally(() => {
        if (alive) setNearbyLoading((prev) => ({ ...prev, [stop.id]: false }));
      });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [selectedStopId, trip.days, liveNearby]);

  const dayLabelFor = (dayId) =>
    `day ${trip.days.findIndex((day) => day.id === dayId) + 1}`;

  const handleIgnoreNearby = (item) => {
    setNearbyHidden((prev) =>
      prev.includes(item.id) ? prev : [...prev, item.id],
    );
    setOptionalExtra((prev) =>
      prev.filter((entry) => entry.card.id !== item.id),
    );
  };

  const handleSaveNearby = (item) => {
    const next = [
      item,
      ...savedNearby.filter((row) => row.id !== item.id),
    ].slice(0, 40);
    setSavedNearby(next);
    writeStore("savedNearby", next);
    toast(`Saved ${item.name} for later.`);
  };

  const handlePreviewNearby = (dayId, item) => {
    setMapExtra((prev) =>
      [item, ...prev.filter((row) => row.id !== item.id)].slice(0, 4),
    );
    setSelectedStopId(item.id);
    setActiveDayId(dayId);
    toast(`${item.name} highlighted on the map.`);
  };

  const handleAddNearby = (dayId, item, force = false) => {
    const day = trip.days.find((entry) => entry.id === dayId);
    if (!day) return;
    const opts = {
      pace,
      dayStart: "09:00",
      endLimit: day.endLimit || "22:30",
      interests,
    };
    const assessment = assessAddition({ day, place: item, opts });
    if (!assessment.fit && !force) {
      setOptionalExtra((prev) =>
        prev.some((entry) => entry.dayId === dayId && entry.card.id === item.id)
          ? prev
          : [...prev, { dayId, card: item }],
      );
      toast(
        `${item.name} won't fit ${dayLabelFor(dayId)}: ${assessment.reason}. Kept in Optional nearby.`,
        "info",
      );
      return;
    }
    setTrip((prev) => {
      const target = prev.days.find((entry) => entry.id === dayId);
      if (!target) return prev;
      const stop = {
        id: uid("stop"),
        attractionId: item.id,
        name: item.name,
        category: item.category || "attraction",
        lat: item.lat,
        lng: item.lng,
        duration: item.visitMins || 45,
        fee: item.fee ?? 0,
        time: "10:00",
        notes: item.why ? `Nearby pick: ${item.why}` : "",
        zoneId: target.zoneId || item.zoneId || null,
        zoneName: target.zoneName || item.zoneName || null,
        destination: item.destination || target.zoneName || null,
        tier: item.tier || (item.kind === "food" ? "food" : "short"),
        isMeal: false,
        isRest: false,
      };
      const res = rescheduleStops([...target.stops, stop], {
        dayStart: "09:00",
        endLimit: target.endLimit || "22:30",
        pace,
        startPoint: null,
      });
      const capacity = res.capacity
        ? {
            ...target.capacity,
            ...res.capacity,
            maxFeasibleMajor: target.capacity?.maxFeasibleMajor ?? null,
          }
        : target.capacity;
      return {
        ...prev,
        days: prev.days.map((entry) =>
          entry.id === dayId ? { ...entry, stops: res.stops, capacity } : entry,
        ),
        updatedAt: new Date().toISOString(),
      };
    });
    setOptionalExtra((prev) =>
      prev.filter(
        (entry) => !(entry.dayId === dayId && entry.card.id === item.id),
      ),
    );
    setNearbyHidden((prev) => prev.filter((id) => id !== item.id));
    if (stop.id) syncStopBlock(dayId, stop.id);
    toast(
      `Added ${item.name} to ${dayLabelFor(dayId)} and rescheduled the day.`,
    );
  };

  const foodByStop = useMemo(() => {
    const map = {};
    for (const day of trip.days) {
      const zone = day.zoneId
        ? { id: day.zoneId, name: day.zoneName, destination: day.zoneName }
        : null;
      for (const stop of day.stops) {
        if (stop.isMeal || stop.isRest || stop.lat == null) continue;
        const curated = discoverNearbyFood(stop, {
          interests,
          excludeIds: [...scheduledIds].filter((id) => id !== stop.id),
          zone,
          destination: stop.destination || trip.destination || null,
          maxRadiusM: DISCOVERY_RADII.extendedWalk,
          limit: 5,
          preferences: foodPreferences,
          dietary: "any",
        });
        const live = (liveNearby[stop.id] || []).filter(
          (row) => row.kind === "food",
        );
        map[stop.id] = mergeNearbyCards(curated, live)
          .filter(
            (row) =>
              !nearbyHidden.includes(row.id) && !scheduledIds.has(row.id),
          )
          .slice(0, 6);
      }
    }
    return map;
  }, [
    trip.days,
    trip.destination,
    interests,
    nearbyHidden,
    liveNearby,
    scheduledIds,
    foodPreferences,
  ]);

  const staysByStop = useMemo(() => {
    const map = {};
    for (const day of trip.days) {
      const zone = day.zoneId
        ? { id: day.zoneId, name: day.zoneName, destination: day.zoneName }
        : null;
      for (const stop of day.stops) {
        if (stop.isMeal || stop.isRest || stop.lat == null) continue;
        map[stop.id] = staysNearby(stop, {
          destination: trip.destination || stop.destination || null,
          maxRadiusM: 3000,
          limit: 5,
          liveStays: liveStaysByStop[stop.id] || [],
        });
      }
    }
    return map;
  }, [trip.days, trip.destination, liveStaysByStop]);

  useEffect(() => {
    if (!selectedStopId) return undefined;
    const stop = trip.days
      .flatMap((day) => day.stops)
      .find((item) => item.id === selectedStopId);
    if (!stop || stop.isMeal || stop.isRest || stop.lat == null)
      return undefined;
    if (liveStaysByStop[stop.id]) return undefined;
    let alive = true;
    const controller = new AbortController();
    fetchLiveNearby(stop, { radius: 2000, signal: controller.signal })
      .then((res) => {
        if (!alive) return;
        const zone = stop.zoneId
          ? {
              id: stop.zoneId,
              name: stop.zoneName,
              destination: stop.destination,
            }
          : null;
        const cards = (res.places || [])
          .map((place) => liveStayToCard(place, stop, zone))
          .filter(
            (card) =>
              card && ["hotel", "guesthouse", "hostel"].includes(card.category),
          )
          .slice(0, 6);
        setLiveStaysByStop((prev) => ({ ...prev, [stop.id]: cards }));
      })
      .finally(() => {
        if (!alive) return;
      });
    return () => {
      alive = false;
      controller.abort();
    };
  }, [selectedStopId, trip.days, liveStaysByStop]);

  const compareStays = useMemo(() => {
    const map = new Map();
    for (const rows of Object.values(staysByStop)) {
      for (const row of rows) {
        if (compareStayIds.includes(row.id)) map.set(row.id, row);
      }
    }
    return [...map.values()].slice(0, 3);
  }, [staysByStop, compareStayIds]);

  const selectedFoodForDay = (day) =>
    (day.stops || []).filter(
      (stop) => stop.selectedByUser && stop.placeType === "food",
    );

  const applyFoodToDay = (dayId, slot, item) => {
    const day = trip.days.find((entry) => entry.id === dayId);
    if (!day) return;
    const result = applyFoodSelection({
      day,
      place: item,
      mealSlot: slot,
      opts: {
        pace,
        dayStart: "09:00",
        endLimit: day.endLimit || "22:30",
        interests,
        date: day.date || null,
      },
    });
    if (!result.ok) {
      toast(result.reason, "error");
      return;
    }
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((entry) =>
        entry.id === dayId
          ? { ...entry, stops: result.stops, capacity: result.capacity }
          : entry,
      ),
      updatedAt: new Date().toISOString(),
    }));
    setNearbyHidden((prev) => prev.filter((id) => id !== item.id));
    if (result.stop?.id) syncStopBlock(dayId, result.stop.id);
    if (!result.fits) {
      toast(
        `${item.name} added but the day is tight: ${result.reason}`,
        "info",
      );
    } else {
      toast(
        `${item.name} added to ${slot === "optional" ? "an optional food stop" : slot} · ${result.reason}`,
      );
    }
  };

  const handleRemoveFood = (dayId, selectedStop) => {
    const day = trip.days.find((entry) => entry.id === dayId);
    if (!day || !selectedStop) return;
    const remaining = day.stops.filter((stop) => stop.id !== selectedStop.id);
    const res = rescheduleStops(remaining, {
      dayStart: "09:00",
      endLimit: day.endLimit || "22:30",
      pace,
    });
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((entry) =>
        entry.id === dayId
          ? {
              ...entry,
              stops: res.stops,
              capacity: { ...entry.capacity, ...res.capacity },
            }
          : entry,
      ),
      updatedAt: new Date().toISOString(),
    }));
    toast(`${selectedStop.name} removed and the day rescheduled.`);
  };

  const handleSelectStay = (dayId, stay) => {
    setStay({
      id: stay.id,
      name: stay.name,
      city: stay.city || stay.area || "",
      location: stay.location || stay.address || "",
      pricePerNight: stay.pricePerNight ?? null,
      priceStatus: stay.priceStatus || "estimated",
      priceSource:
        stay.source === "osm" ? "openstreetmap_listing" : "planning_estimate",
      image: stay.image || (stay.photos || [])[0] || null,
      rating: stay.rating ?? null,
      reviews: stay.reviews ?? null,
      lat: stay.lat,
      lng: stay.lng,
      amenities: stay.amenities || [],
      ac: Boolean(stay.ac),
      attachedBathroom: Boolean(stay.attachedBathroom),
      bookingUrl: stay.bookingUrl || null,
    });
    toast(
      `${stay.name} is now your trip stay. Transfers will use its coordinates.`,
    );
  };

  const handleCompareStay = (dayId, stay) => {
    setCompareStayIds((prev) =>
      prev.includes(stay.id)
        ? prev.filter((id) => id !== stay.id)
        : [...prev, stay.id].slice(-3),
    );
  };

  const togglePreference = (dimension, value) => {
    setFoodPreferences((prev) => {
      const list = prev[dimension] || [];
      const next = {
        ...prev,
        [dimension]: list.includes(value)
          ? list.filter((entry) => entry !== value)
          : [...list, value],
      };
      writeStore("foodPreferences", next);
      return next;
    });
  };

  const clearPreferences = () => {
    setFoodPreferences(EMPTY_FOOD_PREFERENCES);
    writeStore("foodPreferences", EMPTY_FOOD_PREFERENCES);
  };

  const handleRemoveStop = (dayId, stopId) => {
    const day = trip.days.find((entry) => entry.id === dayId);
    const removedIndex =
      day?.stops.findIndex((stop) => stop.id === stopId) ?? -1;
    const removed = removedIndex >= 0 ? day.stops[removedIndex] : null;
    removeStop(dayId, stopId);
    if (!day || !removed) return;

    const undo = () =>
      setTrip((prev) => ({
        ...prev,
        days: prev.days.map((entry) => {
          if (entry.id !== dayId) return entry;
          if (entry.stops.some((stop) => stop.id === removed.id)) return entry;
          const stops = [...entry.stops];
          stops.splice(Math.min(removedIndex, stops.length), 0, removed);
          return { ...entry, stops };
        }),
      }));

    if (removed.isMeal || removed.isRest) {
      toast(`${removed.name} removed.`, "info", {
        label: "Undo",
        onClick: undo,
      });
      return;
    }
    const pool = [...attractions, ...trip.days.flatMap((entry) => entry.stops)];
    const replacement = findReplacement({
      day,
      removedStopId: stopId,
      pool,
      opts: {
        pace,
        dayStart: "09:00",
        endLimit: day.endLimit || "22:30",
        interests,
        zoneId: day.zoneId,
      },
    });
    const message = replacement.place
      ? `${removed.name} removed. Same-zone alternative: ${replacement.place.name}.`
      : `${removed.name} removed.`;
    toast(message, "info", { label: "Undo", onClick: undo });
  };

  const optionalForDay = (day) => {
    const base = day.optionalNearby || [];
    const extra = optionalExtra
      .filter((entry) => entry.dayId === day.id)
      .map((entry) => entry.card);
    const scheduled = new Set(day.stops.map((stop) => stop.id));
    const seen = new Set();
    const out = [];
    for (const card of [...extra, ...base]) {
      if (
        !card?.id ||
        seen.has(card.id) ||
        scheduled.has(card.id) ||
        nearbyHidden.includes(card.id)
      )
        continue;
      seen.add(card.id);
      out.push(card);
      if (out.length >= 4) break;
    }
    return out;
  };

  const metrics = useMemo(() => {
    const summaries = trip.days.map(dayPlanSummary);
    let km = 0;
    trip.days.forEach((day) => {
      day.stops.forEach((stop, i) => {
        const next = day.stops[i + 1];
        if (next) km += legEstimate(stop, next)?.km || 0;
      });
    });
    return {
      stops: summaries.reduce((sum, day) => sum + day.stops, 0),
      mins: summaries.reduce((sum, day) => sum + day.mins, 0),
      km,
      fees: summaries.reduce((sum, day) => sum + day.fees, 0),
      emptyDays: summaries.filter((day) => !day.planned).length,
    };
  }, [trip.days]);

  const jumpToDay = (dayId) => {
    setActiveDayId(dayId);
    setSelectedStopId(null);
    document
      .getElementById(`day-${dayId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-shell/50">
        <div
          aria-hidden="true"
          className="paper-grid pointer-events-none absolute inset-0 opacity-80"
        />
        <PageHeaderMarks />
        <div className="relative mx-auto max-w-[1460px] px-5 py-7 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
            <div className="min-w-0 sm:flex-1">
              <p className="geo-label mb-2">
                <span className="section-no mr-2 not-italic">01</span>Trip
                planner
              </p>
              <input
                value={trip.name}
                onChange={(event) => setField("name", event.target.value)}
                aria-label="Trip name"
                size={Math.min(26, Math.max(6, trip.name.length))}
                className="block w-[min(100%,26ch)] rounded-[4px] border-0 bg-transparent p-0 font-display text-[30px] leading-tight tracking-[-0.02em] text-ink focus:bg-surface focus:outline-none focus:ring-2 focus:ring-forest/20 sm:text-[38px]"
              />
              <p className="mt-1.5 text-[12.5px] text-muted">
                {dateLabel(trip.startDate, { day: "numeric", month: "short" })}{" "}
                –{" "}
                {dateLabel(tripEnd, {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}{" "}
                · {trip.days.length} {plural(trip.days.length, "day")} ·{" "}
                {trip.travellers} {plural(trip.travellers, "traveller")} ·{" "}
                {inr(budget.total)} estimated
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmReset(true)}
              >
                <RotateCcw size={13} /> Start over
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setAdjustDayId(selectedDay?.id || trip.days[0]?.id || null);
                  setAdjustOpen(true);
                }}
              >
                <SlidersHorizontal size={13} /> Adjust my day
              </Button>
              <Button
                size="sm"
                onClick={handleGenerateItinerary}
                className="bg-forest text-cream"
              >
                <Sparkles size={13} /> Auto-plan
              </Button>
              <Button variant="secondary" size="sm" to="/plan/print">
                <FileText size={13} /> PDF
              </Button>
              <Button variant="secondary" size="sm" to="/share">
                <Share2 size={13} /> Share
              </Button>
              <Button size="sm" variant="secondary" onClick={handleSaveDraft}>
                <Save size={14} /> Save draft
              </Button>
              <Button size="sm" onClick={handleSave}>
                <Save size={14} /> Save trip
              </Button>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[12px] border border-line bg-surface px-4 py-3">
            <div>
              <p className="caption uppercase tracking-[0.14em]">Days</p>
              <p className="price font-display text-[21px] leading-none text-forest">
                {trip.days.length}
              </p>
            </div>
            <div
              className="hidden h-7 w-px bg-line sm:block"
              aria-hidden="true"
            />
            <div>
              <p className="caption uppercase tracking-[0.14em]">Travellers</p>
              <p className="price font-display text-[21px] leading-none text-forest">
                {trip.travellers}
              </p>
            </div>
            <div
              className="hidden h-7 w-px bg-line sm:block"
              aria-hidden="true"
            />
            <div>
              <p className="caption uppercase tracking-[0.14em]">Stops</p>
              <p className="price font-display text-[21px] leading-none text-forest">
                {stopCount}
              </p>
            </div>
            <div
              className="hidden h-7 w-px bg-line sm:block"
              aria-hidden="true"
            />
            <div>
              <p className="caption uppercase tracking-[0.14em]">
                Estimated budget
              </p>
              <p className="price font-display text-[21px] leading-none text-terra-strong">
                {inr(budget.total)}
              </p>
            </div>
          </div>

          <div className="mt-4">
            <DayNavigator
              days={trip.days}
              startDate={trip.startDate}
              activeDayId={selectedDay?.id}
              onSelect={(id) => {
                setActiveDayId(id);
                setSelectedStopId(null);
                document
                  .getElementById(`day-${id}`)
                  ?.scrollIntoView({ behavior: "smooth", block: "start" });
              }}
              onAddDay={() => addDay()}
              onDropStop={handleDropOnDay}
              weather={weather}
              destination={trip.destination}
            />
          </div>

          <div className="mt-3 grid gap-3 rounded-[10px] border border-line bg-surface p-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="label" htmlFor="trip-start">
                Start date
              </label>
              <input
                id="trip-start"
                type="date"
                className="input input-sm"
                value={trip.startDate}
                min={todayISO()}
                onChange={(event) => {
                  const value = event.target.value;
                  const end =
                    trip.endDate && trip.endDate < value
                      ? value
                      : trip.endDate || tripEnd;
                  setDateRange(value, end);
                }}
              />
            </div>
            <div>
              <label className="label" htmlFor="trip-end">
                End date
              </label>
              <input
                id="trip-end"
                type="date"
                className="input input-sm"
                value={trip.endDate || tripEnd}
                min={trip.startDate}
                onChange={(event) => {
                  const value = event.target.value;
                  if (value < trip.startDate) return;
                  setDateRange(trip.startDate, value);
                }}
              />
            </div>
            <div>
              <label className="label" htmlFor="trip-travellers">
                Travellers
              </label>
              <select
                id="trip-travellers"
                className="input input-sm"
                value={trip.travellers}
                onChange={(event) =>
                  setField("travellers", Number(event.target.value))
                }
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n} value={n}>
                    {n} {plural(n, "traveller")}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="trip-budget">
                Total budget
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[12px] text-muted">
                  ₹
                </span>
                <input
                  id="trip-budget"
                  type="number"
                  min="0"
                  step="1000"
                  className="input input-sm pl-6"
                  value={trip.budget}
                  onChange={(event) =>
                    setField("budget", Number(event.target.value))
                  }
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <label className="label text-[10px] text-muted">Interests</label>
              <select
                id="trip-interests"
                className="input input-sm"
                value={interests.length > 0 ? interests[0] : ""}
                onChange={(event) =>
                  setInterests(event.target.value ? [event.target.value] : [])
                }
                style={{ padding: "4px 8px", minWidth: "120px" }}
              >
                <option value="">None</option>
                <option value="architecture">Architecture</option>
                <option value="photography">Photography</option>
                <option value="historical">Historical</option>
                <option value="museums">Museums</option>
                <option value="nature">Nature</option>
                <option value="beaches">Beaches</option>
                <option value="local-culture">Local culture</option>
                <option value="shopping">Shopping</option>
                <option value="cafes">Cafes</option>
                <option value="religious">Religious heritage</option>
                <option value="family-activities">Family activities</option>
                <option value="balanced">All things balanced</option>
              </select>
            </div>
            <div className="flex items-center gap-2">
              <label className="label text-[10px] text-muted">Place</label>
              <input
                id="trip-place"
                type="text"
                className="input input-sm"
                placeholder="Search place..."
                value={selectedPlace || ""}
                onChange={(event) => setSelectedPlace(event.target.value)}
                style={{ padding: "4px 8px", minWidth: "200px", width: "auto" }}
                list="places-list"
              />
              <datalist id="places-list">
                {destinations.map((d) => (
                  <option key={d.slug} value={d.name} />
                ))}
                {attractions.map((a) => (
                  <option key={a.id} value={a.name} />
                ))}
              </datalist>
            </div>
            <div className="flex items-center gap-2">
              <label className="label text-[10px] text-muted">Pace</label>
              <div className="flex gap-1">
                {Object.values(PACE_PROFILES).map((profile) => (
                  <button
                    key={profile.key}
                    type="button"
                    title={profile.description}
                    className={cx(
                      "rounded-[6px] border border-line px-2 py-1 text-[10px] transition-colors hover:border-forest hover:bg-forest/10",
                      pace === profile.key && "bg-forest text-cream",
                    )}
                    onClick={() => setPace(profile.key)}
                  >
                    {profile.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2 lg:col-span-4">
              <button
                type="button"
                onClick={() => setPrefsOpen((value) => !value)}
                aria-expanded={prefsOpen}
                className="flex w-full items-center justify-between gap-2 rounded-[8px] border border-line bg-surface px-2.5 py-1.5 text-[11px] font-semibold text-forest transition-colors hover:border-sage"
              >
                <span className="flex items-center gap-1.5">
                  <UtensilsCrossed size={13} />
                  Food & stay preferences
                  <span className="font-normal text-muted">
                    {foodPreferenceCount(foodPreferences)
                      ? `${foodPreferenceCount(foodPreferences)} active`
                      : "optional"}
                  </span>
                </span>
                <span className="text-[10px] text-muted">
                  {prefsOpen ? "Hide" : "Show"}
                </span>
              </button>
              {prefsOpen ? (
                <div className="mt-2 grid gap-x-4 gap-y-2 rounded-[10px] border border-line bg-ground/40 p-3 sm:grid-cols-2 lg:grid-cols-5">
                  {[
                    {
                      key: "cuisine",
                      label: "Cuisine",
                      options: CUISINE_OPTIONS,
                    },
                    {
                      key: "diet",
                      label: "Food preference",
                      options: DIET_OPTIONS,
                    },
                    { key: "budget", label: "Budget", options: BUDGET_OPTIONS },
                    {
                      key: "atmosphere",
                      label: "Atmosphere",
                      options: ATMOSPHERE_OPTIONS,
                    },
                    {
                      key: "foodType",
                      label: "Food type",
                      options: FOOD_TYPE_OPTIONS,
                    },
                  ].map((group) => (
                    <div key={group.key}>
                      <p className="text-[9.5px] font-bold tracking-[0.1em] text-muted uppercase">
                        {group.label}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {group.options.map((option) => {
                          const active = (
                            foodPreferences[group.key] || []
                          ).includes(option);
                          return (
                            <button
                              key={option}
                              type="button"
                              onClick={() =>
                                togglePreference(group.key, option)
                              }
                              className={cx(
                                "rounded-full border px-1.5 py-0.5 text-[9px] font-semibold capitalize transition-colors",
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
                    </div>
                  ))}
                  <div className="flex items-end justify-between gap-2 sm:col-span-2 lg:col-span-5">
                    <p className="text-[9.5px] leading-relaxed text-muted">
                      Multiple choices allowed. These influence ranking; they
                      never hide other places.
                    </p>
                    <button
                      type="button"
                      onClick={clearPreferences}
                      className="shrink-0 rounded-[6px] border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-muted hover:border-terra hover:text-[#a4471f]"
                    >
                      No preference
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-2">
              <label className="label text-[10px] text-muted">
                Max places (ceiling)
              </label>
              <select
                id="trip-max-places"
                className="input input-sm"
                value={maxPlaces}
                onChange={(event) => setMaxPlaces(Number(event.target.value))}
                style={{ padding: "4px 8px", minWidth: "96px" }}
              >
                <option value="0">Auto (pace)</option>
                <option value="4">4</option>
                <option value="6">6</option>
                <option value="8">8</option>
                <option value="10">10</option>
                <option value="12">12</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      <div className="relative mx-auto max-w-[1460px] px-5 py-6 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden overflow-hidden 2xl:block"
        >
          <div className="absolute -top-24 left-0 h-[420px] w-[380px] rounded-full bg-sage-soft/60 blur-3xl" />
          <div className="absolute right-0 bottom-24 h-[380px] w-[320px] rounded-full bg-terra-soft/60 blur-3xl" />
        </div>
        <div className="relative">
          {prefill && (
            <div className="mb-5 flex flex-col gap-3 rounded-[10px] border border-terra/30 bg-terra-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[12.5px] font-bold text-ink">
                  From your search: {prefill.destination} · {prefill.nights}{" "}
                  {plural(prefill.nights, "night")} · {prefill.travellers}{" "}
                  {plural(prefill.travellers, "traveller")} ·{" "}
                  {inr(prefill.budget)}
                </p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  Start a fresh plan with these details?
                  {stopCount > 0
                    ? " Your current itinerary will be saved to My Trips first."
                    : ""}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button size="sm" onClick={startFromPrefill}>
                  Start this trip
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setParams({}, { replace: true })}
                >
                  Keep my draft
                </Button>
              </div>
            </div>
          )}

          {stopCount === 0 && (
            <div className="mb-5 flex flex-col gap-3 rounded-[10px] border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Sparkles size={16} className="mt-0.5 text-terra" />
                <div>
                  <p className="text-[12.5px] font-bold text-ink">
                    Not sure where to begin?
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                    Load a three-day Fort Kochi itinerary and edit it from
                    there.
                  </p>
                </div>
              </div>
              <Button size="sm" variant="secondary" onClick={loadSample}>
                Load the sample trip
              </Button>
            </div>
          )}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_352px] lg:items-start 2xl:grid-cols-[236px_minmax(0,1fr)_364px]">
            <aside className="hidden 2xl:sticky 2xl:top-[82px] 2xl:block">
              <div className="rounded-[12px] border border-line bg-surface p-3.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">
                    Day outline
                  </p>
                  <span className="text-[10px] text-muted">
                    {trip.days.length}
                  </span>
                </div>
                <ol className="mt-2.5 space-y-0.5">
                  {trip.days.map((day, index) => {
                    const plan = dayPlanSummary(day);
                    const isActive = day.id === selectedDay?.id;
                    return (
                      <li key={day.id}>
                        <button
                          type="button"
                          onClick={() => jumpToDay(day.id)}
                          className={cx(
                            "flex w-full items-center gap-2.5 rounded-[8px] px-1.5 py-1.5 text-left transition-colors",
                            isActive ? "bg-sage-soft/70" : "hover:bg-ground",
                          )}
                        >
                          <span
                            className={cx(
                              "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold",
                              plan.planned
                                ? "bg-forest text-cream"
                                : "border border-dashed border-line-strong text-muted",
                            )}
                          >
                            {index + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[11.5px] font-bold text-ink">
                              {dateLabel(addDays(trip.startDate, index), {
                                weekday: "short",
                                day: "numeric",
                                month: "short",
                              })}
                            </span>
                            <span className="block truncate text-[10px] text-muted">
                              {plan.stops
                                ? `${plan.stops} ${plural(plan.stops, "stop")}${plan.mins ? ` · ${duration(plan.mins)}` : ""}`
                                : plan.planned
                                  ? `${plan.blocks} ${plural(plan.blocks, "block")}`
                                  : "Nothing planned"}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </div>

              <div className="mt-3 rounded-[12px] border border-line bg-surface p-3.5">
                <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">
                  At a glance
                </p>
                <dl className="mt-2 space-y-1.5 text-[11px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Stops</dt>
                    <dd className="font-semibold text-ink">{metrics.stops}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Time in places</dt>
                    <dd className="font-semibold text-ink">
                      {metrics.mins ? duration(metrics.mins) : "–"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Road estimate</dt>
                    <dd className="font-semibold text-ink">
                      {metrics.km ? `${metrics.km.toFixed(1)} km` : "–"}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted">Entry fees</dt>
                    <dd className="font-semibold text-ink">
                      {inr(metrics.fees)}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-line pt-1.5">
                    <dt className="text-muted">Per person</dt>
                    <dd className="font-semibold text-forest">
                      {inr(budget.perPerson)}
                    </dd>
                  </div>
                </dl>
                {metrics.emptyDays > 0 && (
                  <p className="mt-2.5 rounded-[6px] bg-ground px-2 py-1.5 text-[10px] leading-relaxed text-muted">
                    {metrics.emptyDays} {plural(metrics.emptyDays, "day")} still
                    open.
                  </p>
                )}
              </div>

              <div className="mt-3 rounded-[12px] border border-line bg-surface p-3.5">
                <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-sage-strong uppercase">
                  <CloudSun size={12} /> Weather outlook
                </p>
                {weatherLoading ? (
                  <p className="mt-1.5 text-[11px] text-muted">
                    Checking the forecast…
                  </p>
                ) : weather?.status === "ready" ? (
                  <>
                    <ul className="mt-2 space-y-1.5">
                      {trip.days.slice(0, 7).map((day, index) => {
                        const date = day.date || addDays(trip.startDate, index);
                        const row = forecastFor(weather, date);
                        const advisory = weatherAdvisory(row);
                        return (
                          <li
                            key={day.id}
                            className="flex items-start justify-between gap-2 border-t border-line pt-1.5 first:border-0 first:pt-0"
                          >
                            <div className="min-w-0">
                              <p className="text-[10.5px] font-semibold text-ink">
                                Day {index + 1} ·{" "}
                                {dateLabel(date, {
                                  weekday: "short",
                                  day: "numeric",
                                  month: "short",
                                })}
                              </p>
                              <p className="text-[9.5px] text-muted">
                                {row
                                  ? `${row.label} · ${Math.round(row.min)}–${Math.round(row.max)}°C`
                                  : "No forecast for this date"}
                                {row?.rainChance != null
                                  ? ` · ${row.rainChance}% rain`
                                  : ""}
                              </p>
                              {advisory ? (
                                <p
                                  className={cx(
                                    "mt-0.5 text-[9px] leading-snug",
                                    isWetCode(row?.code)
                                      ? "text-[#a4471f]"
                                      : "text-muted",
                                  )}
                                >
                                  {advisory.text}
                                </p>
                              ) : null}
                            </div>
                            {isWetCode(row?.code) ? (
                              <span className="shrink-0 rounded-full bg-terra-soft px-1.5 py-0.5 text-[8.5px] font-bold text-terra-strong uppercase">
                                Rain
                              </span>
                            ) : null}
                          </li>
                        );
                      })}
                    </ul>
                    <p className="mt-2 text-[9px] leading-relaxed text-muted">
                      Source: {weather.source} · fetched{" "}
                      {new Date(weather.fetchedAt).toLocaleString()}. A forecast
                      is a planning hint, not a guarantee.
                    </p>
                  </>
                ) : (
                  <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
                    {weather?.reason ||
                      "Weather is unavailable for this destination right now."}{" "}
                    No forecast is being shown rather than an invented one.
                  </p>
                )}
              </div>

              <div className="mt-3 rounded-[12px] border border-line bg-ground/70 p-3.5">
                <p className="font-display text-[16px] leading-tight text-forest">
                  Leave an afternoon loose.
                </p>
                <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                  Two or three stops a day leaves room for the chai stall, the
                  wrong turn and the thing you did not plan for.
                </p>
              </div>
            </aside>

            <div className="min-w-0 space-y-4">
              {trip.days.map((day, index) => (
                <DayBlock
                  key={day.id}
                  day={day}
                  index={index}
                  startDate={trip.startDate}
                  draggingStopId={
                    dragSource?.dayId === day.id
                      ? day.stops[dragSource.index]?.id
                      : null
                  }
                  selectedStopId={selectedStopId}
                  onSelectStop={setSelectedStopId}
                  onAddStop={handleAddStop}
                  onRemoveDay={removeDay}
                  canRemove={false}
                  updateStop={updateStop}
                  removeStop={handleRemoveStop}
                  moveStop={moveStop}
                  onDragStart={(dayId, fromIndex) =>
                    setDragSource({ dayId, index: fromIndex })
                  }
                  onDrop={handleDrop}
                  pace={pace}
                  nearbyByStop={nearbyByStop}
                  nearbyLoading={nearbyLoading}
                  optionalNearby={optionalForDay(day)}
                  onAddNearby={handleAddNearby}
                  onIgnoreNearby={handleIgnoreNearby}
                  onSaveNearby={handleSaveNearby}
                  onPreviewNearby={handlePreviewNearby}
                  foodByStop={foodByStop}
                  foodPreferences={foodPreferences}
                  staysByStop={staysByStop}
                  currentStayId={trip.stay?.id || null}
                  compareStayIds={compareStayIds}
                  onSelectFood={applyFoodToDay}
                  onRemoveFood={handleRemoveFood}
                  onSelectStay={handleSelectStay}
                  onCompareStay={handleCompareStay}
                  dayOptions={dayOptions}
                  onFitDayTimes={handleFitDayTimes}
                  onAddBlock={(dayId, preset) => openBlockEditor(dayId, null, preset)}
                  onEditBlock={(dayId, block) => openBlockEditor(dayId, block)}
                  onUpdateBlock={updateBlock}
                  onRemoveBlock={removeBlock}
                  onDuplicateBlock={duplicateBlock}
                  onMoveBlock={moveBlock}
                  onMoveBlockToDay={handleMoveBlockToDay}
                  onUpdateDay={handleUpdateDay}
                />
              ))}

              <button
                type="button"
                onClick={() =>
                  setDateRange(
                    trip.startDate,
                    addDays(trip.endDate || tripEnd, 1),
                  )
                }
                className="flex w-full items-center justify-center gap-2 rounded-[12px] border border-dashed border-line-strong py-3.5 text-[12.5px] font-semibold text-muted transition-colors hover:border-forest hover:bg-surface hover:text-forest"
              >
                <Plus size={14} /> Add another day
              </button>

              <p className="text-[11px] leading-relaxed text-muted">
                Drag a stop by its handle, or use the arrow buttons, to reorder.
                Travel times are estimates based on straight-line distance at an
                average road speed of 24 km/h — they are a planning guide, not
                navigation.
              </p>

              <BudgetCalculator
                totals={budget}
                values={budgetValues}
                onChange={handleBudgetChange}
                locked={{}}
                nights={Math.max(0, trip.days.length - 1)}
                travellers={trip.travellers}
              />
            </div>

            <aside className="space-y-3 lg:sticky lg:top-[82px]">
              <TripMap
                days={trip.days}
                activeDayId={selectedDay?.id}
                onActiveDay={(id) => {
                  setActiveDayId(id);
                  setSelectedStopId(null);
                }}
                selectedStopId={selectedStopId}
                onSelectStop={setSelectedStopId}
                extraPoints={mapExtra}
                onExpand={() => setFocusMapOpen(true)}
              />

              {compareStays.length ? (
                <div className="rounded-[12px] border border-line bg-surface p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">
                      Stay comparison
                    </p>
                    <button
                      type="button"
                      onClick={() => setCompareStayIds([])}
                      className="text-[9.5px] font-semibold text-muted hover:text-forest"
                    >
                      Clear
                    </button>
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {compareStays.map((stay) => (
                      <li
                        key={stay.id}
                        className="rounded-[7px] border border-line bg-ground/30 px-2 py-1.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="min-w-0 truncate text-[11px] font-semibold text-ink">
                            {stay.name}
                          </p>
                          <button
                            type="button"
                            onClick={() => handleSelectStay(null, stay)}
                            className="shrink-0 rounded-[5px] bg-forest px-1.5 py-0.5 text-[8.5px] font-bold text-cream"
                          >
                            Use
                          </button>
                        </div>
                        <p className="text-[9px] text-muted">
                          {stay.pricePerNight != null
                            ? `${inr(stay.pricePerNight)}/night${stay.priceStatus === "live" ? "" : " (est.)"}`
                            : "Price unavailable"}{" "}
                          · {stay.rating ? `${stay.rating}★` : "no rating"} ·{" "}
                          {stay.walkMins} min walk ·{" "}
                          {stay.ac ? "AC" : "AC unverified"} ·{" "}
                          {stay.attachedBathroom
                            ? "attached bath"
                            : "bath unverified"}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <div className="rounded-[12px] border border-line bg-surface p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">
                    Running total
                  </p>
                  <Badge tone={budget.remaining < 0 ? "demo" : "forest"}>
                    {budget.remaining < 0 ? "Over budget" : "Within budget"}
                  </Badge>
                </div>
                <p className="mt-1 text-[26px] leading-none font-extrabold tracking-[-0.03em] text-ink">
                  {inr(budget.total)}
                </p>
                <dl className="mt-3 space-y-1.5 border-t border-line pt-3 text-[11.5px]">
                  <div className="flex justify-between">
                    <dt className="text-muted">Per person</dt>
                    <dd className="font-semibold text-ink">
                      {inr(budget.perPerson)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Daily average</dt>
                    <dd className="font-semibold text-ink">
                      {inr(budget.daily)}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-muted">Remaining</dt>
                    <dd
                      className={
                        budget.remaining < 0
                          ? "font-semibold text-[#a4471f]"
                          : "font-semibold text-forest"
                      }
                    >
                      {budget.remaining < 0
                        ? `– ${inr(Math.abs(budget.remaining))}`
                        : inr(budget.remaining)}
                    </dd>
                  </div>
                </dl>
                <a
                  href="#budget"
                  className="mt-3 flex items-center justify-center gap-1.5 rounded-[8px] border border-line py-2 text-[11.5px] font-semibold text-forest transition-colors hover:border-sage:hover:bg-sage-soft/50"
                >
                  Refine the budget <ArrowRight size={12} />
                </a>
              </div>

              <div className="rounded-[12px] border border-line bg-surface p-4">
                <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">
                  In this plan
                </p>
                <div className="mt-2.5 space-y-2.5">
                  {trip.stay ? (
                    <div className="flex items-start gap-2.5">
                      {trip.stay.image ? (
                        <img
                          src={trip.stay.image}
                          alt=""
                          className="h-11 w-14 shrink-0 rounded-[5px] object-cover"
                        />
                      ) : (
                        <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-[5px] border border-line bg-ground text-sage">
                          <BedDouble size={15} />
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12px] font-bold text-ink">
                          {trip.stay.name}
                        </p>
                        <p className="text-[10.5px] text-muted">
                          {inr(trip.stay.pricePerNight)}/night ·{" "}
                          {trip.stay.location}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStay(null)}
                        className="rounded p-1 text-muted hover:bg-terra-soft hover:text-[#a4471f]"
                        aria-label="Remove stay from trip"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
                        <BedDouble size={13} className="text-sage" /> No stay
                        chosen
                      </p>
                      <Link
                        to="/stays"
                        className="text-[11px] font-semibold text-forest hover:underline"
                      >
                        Find one
                      </Link>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
                    <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
                      <Wallet size={13} className="text-sage" />{" "}
                      {trip.days.length} days planned
                    </p>
                    <span className="text-[11px] font-semibold text-ink">
                      {stopCount} stops
                    </span>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>

        <AddStopDialog
          open={Boolean(addTarget)}
          onClose={() => setAddTarget(null)}
          onAdd={(attractionId) => {
            const place = attractions.find((item) => item.id === attractionId);
            if (place && addTarget) {
              handleAddNearby(addTarget, {
                ...place,
                tier: classifyStop(place),
                visitMins: place.duration,
                why: "Added from your place library",
              });
            }
            setAddTarget(null);
          }}
          dayLabel={addTargetIndex >= 0 ? `day ${addTargetIndex + 1}` : null}
          initialDestination={addDestination}
        />

        <BlockEditorDialog
          open={Boolean(blockEditor)}
          onClose={() => setBlockEditor(null)}
          onSave={handleSaveBlock}
          block={blockEditor?.block || null}
          presetType={blockEditor?.preset || "visit"}
          stops={editorDay?.stops || []}
          dayLabel={
            blockEditor
              ? `Day ${trip.days.findIndex((day) => day.id === blockEditor.dayId) + 1}`
              : ""
          }
        />

        <Modal
          open={adjustOpen}
          onClose={() => setAdjustOpen(false)}
          title="Adjust my day"
          description="Shift, skip or relax the plan. Pinned stops, chosen restaurants and existing notes survive every option."
          size="lg"
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10.5px] text-muted">
                {trip.days.length > 1
                  ? "Only the selected day changes."
                  : "Changes apply to this day immediately."}
              </p>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setAdjustOpen(false)}
              >
                Done
              </Button>
            </div>
          }
        >
          <div className="space-y-4">
            <div>
              <label className="label" htmlFor="adjust-day">
                Day
              </label>
              <select
                id="adjust-day"
                className="input"
                value={adjustDay?.id || ""}
                onChange={(event) => setAdjustDayId(event.target.value)}
              >
                {trip.days.map((day, index) => (
                  <option key={day.id} value={day.id}>
                    Day {index + 1} ·{" "}
                    {day.date ? dateLabel(day.date) : "undated"} ·{" "}
                    {day.zoneName || trip.destination || "no zone"}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="label">I am running late</p>
              <div className="flex flex-wrap gap-2">
                {[15, 30, 60].map((minutes) => (
                  <Button
                    key={minutes}
                    size="sm"
                    variant="secondary"
                    onClick={() => shiftRemainingStops(minutes)}
                  >
                    + {minutes} min
                  </Button>
                ))}
              </div>
              <p className="mt-1 text-[10px] text-muted">
                Only stops that have not started yet move. Nothing is deleted.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-line pt-3">
              <Button size="sm" variant="secondary" onClick={relaxDay}>
                Relax the schedule
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setAdjustOpen(false)}
              >
                Find another restaurant →
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setAdjustOpen(false)}
              >
                Change transport →
              </Button>
            </div>
            <p className="text-[10px] text-muted">
              “Relax” drops the last optional, unpinned stop. Use the food and
              transport pages to change those choices without touching the rest
              of the day.
            </p>

            <div className="border-t border-line pt-3">
              <p className="label">Skip or report a closure</p>
              <ul className="space-y-1.5">
                {(adjustDay?.stops || []).map((stop) => (
                  <li
                    key={stop.id}
                    className="flex items-center justify-between gap-2 rounded-[7px] border border-line bg-ground/35 px-2.5 py-1.5"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[11.5px] font-semibold text-ink">
                        {stop.name}
                        {stop.pinned ? " · pinned" : ""}
                      </span>
                      <span className="text-[9.5px] text-muted">
                        {stop.time || "—"} · {duration(stop.duration || 45)}
                        {stop.visited ? " · visited" : ""}
                        {stop.skipped ? " · already skipped" : ""}
                      </span>
                    </span>
                    {!stop.visited && !stop.skipped ? (
                      <span className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => skipInAdjust(stop)}
                          className="rounded-[5px] border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-muted hover:border-sage hover:text-forest"
                        >
                          Skip
                        </button>
                        <button
                          type="button"
                          onClick={() => skipInAdjust(stop, true)}
                          className="rounded-[5px] border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-[#a4471f] hover:border-terra"
                        >
                          Closed
                        </button>
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
              {!adjustDay?.stops?.length ? (
                <p className="text-[11px] text-muted">
                  Nothing on this day yet.
                </p>
              ) : null}
            </div>
          </div>
        </Modal>

        <button
          type="button"
          onClick={() => setFocusMapOpen(true)}
          className="fixed right-4 bottom-[74px] z-40 flex items-center gap-2 rounded-full bg-forest px-4 py-2.5 text-[12px] font-bold text-cream shadow-lift transition-transform active:scale-[0.97] lg:hidden"
          aria-label="Open the full trip map"
        >
          <MapIcon size={14} /> Map
        </button>

        <MapFocus
          open={focusMapOpen}
          onClose={() => setFocusMapOpen(false)}
          days={trip.days}
          startDate={trip.startDate}
          activeDayId={selectedDay?.id}
          onActiveDay={(id) => {
            setActiveDayId(id);
            setSelectedStopId(null);
          }}
          selectedStopId={selectedStopId}
          onSelectStop={setSelectedStopId}
          extraPoints={mapExtra}
        />

        <Modal
          open={confirmReset}
          onClose={() => setConfirmReset(false)}
          title="Start a new trip?"
          description="This clears the itinerary you are editing now."
          size="sm"
          footer={
            <div className="flex justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setConfirmReset(false)}
              >
                Keep planning
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  resetTrip();
                  setConfirmReset(false);
                  setSelectedStopId(null);
                  toast(
                    "Itinerary cleared. Start with a blank day or load the sample trip.",
                    "info",
                  );
                }}
              >
                Clear itinerary
              </Button>
            </div>
          }
        >
          <p className="text-[12.5px] leading-relaxed text-muted">
            Anything you have saved to My Trips stays there. This only resets
            the draft you are working on.
          </p>
        </Modal>
      </div>
    </>
  );
}
