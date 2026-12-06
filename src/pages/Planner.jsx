import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Ticket,
  Trash2,
  Wallet,
  X,
} from "lucide-react";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import TripMap from "../components/planner/TripMap";
import StopRow from "../components/planner/StopRow";
import AddStopDialog from "../components/planner/AddStopDialog";
import BudgetCalculator from "../components/budget/BudgetCalculator";
import cx from "../lib/cx";
import { useTrip } from "../context/TripContext";
import { generateItinerary } from "../lib/itineraryEngine";
import { attractions } from "../data/attractions";
import { destinations } from "../data/destinations";
import { useToast } from "../context/ToastContext";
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
  dayActions,
}) {
  const totalMins = day.stops.reduce((sum, stop) => sum + (stop.duration || 0), 0);
  const entryFees = day.stops.reduce((sum, stop) => sum + (stop.fee || 0), 0);
  const date = addDays(startDate, index);

  return (
    <section
      id={`day-${day.id}`}
      className="scroll-mt-[92px] overflow-hidden rounded-[12px] border border-line bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-cream/40 px-4 py-3">
        <div>
          <p className="text-[10px] font-bold tracking-[0.16em] text-sage-strong uppercase">Day {index + 1}</p>
          <h3 className="mt-0.5 text-[14.5px] font-bold text-ink">{longDate(date)}</h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] font-semibold text-ink">
              {day.stops.length} {plural(day.stops.length, "stop")}
            </p>
            <p className="text-[10px] text-muted">
              {totalMins > 0 ? `${duration(totalMins)} of visits` : "Nothing planned yet"}
              {entryFees > 0 ? ` · ${inr(entryFees)} entry` : ""}
            </p>
          </div>
          {canRemove && (
            <button
              type="button"
              onClick={() => onRemoveDay(day.id)}
              className="rounded p-1.5 text-muted transition-colors hover:bg-terra-soft hover:text-[#a4471f]"
              aria-label={`Remove day ${index + 1}`}
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      <div className="px-3 pt-3 pb-3 sm:px-4 sm:pb-4">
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
                  onSelect={onSelectStop}
                  onUpdate={updateStop}
                  onRemove={removeStop}
                  onMove={(from, to) => moveStop(day.id, from, to)}
                  onDragStart={(dayId, from) => onDragStart(dayId, from)}
                  onDrop={(to) => onDrop(day.id, to)}
                />
              );
            })}
          </ol>
        ) : (
          <EmptyState
            compact
            icon={Ticket}
            title="A blank day"
            className="bg-cream/40"
          >
            Add two or three things, leave room for lunch, and do not over-schedule the first morning.
          </EmptyState>
        )}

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
  const {
    trip,
    setTrip,
    setField,
    addStop,
    removeStop,
    updateStop,
    moveStop,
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
  } = useTrip();
  const toast = useToast();
  const [params, setParams] = useSearchParams();

  const [activeDayId, setActiveDayId] = useState(trip.days[0]?.id);
  const [selectedStopId, setSelectedStopId] = useState(null);
  const [addTarget, setAddTarget] = useState(null);
  const [dragSource, setDragSource] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [interests, setInterests] = useState([]);
  const [selectedPlace, setSelectedPlace] = useState("");
  const [pace, setPace] = useState("balanced");
  const [maxPlaces, setMaxPlaces] = useState(8);
  const [generateOpen, setGenerateOpen] = useState(false);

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
    if (!trip.days.some((day) => day.id === activeDayId)) {
      setActiveDayId(trip.days[0]?.id);
    }
  }, [trip.days, activeDayId]);

  const addTargetIndex = trip.days.findIndex((day) => day.id === addTarget);
  const addDestination =
    trip.days.flatMap((day) => day.stops)[0]?.destination || trip.destination || "Fort Kochi";

  const startFromPrefill = () => {
    const days = Array.from({ length: Math.max(1, prefill.nights + 1) }, () => ({ id: uid("day"), stops: [] }));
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
    toast(`New ${prefill.nights}-night plan for ${prefill.destination}. Your previous itinerary is in My Trips.`);
  };

  const handleAddStop = (dayId, index) => {
    setAddTarget(dayId);
    setActiveDayId(dayId);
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
      toast(`"${record?.name || trip.name}" saved to My Trips.`);
    } catch (err) {
      toast(err.message || "Could not save this trip just now.", "error");
    }
  };

  const handleGenerateItinerary = async () => {
    const result = await generateItinerary({
      startDate: trip.startDate,
      endDate: trip.endDate,
      hotelId: trip.stay?.id || null,
      travellers: trip.travellers,
      budget: trip.budget,
      interests: interests.length > 0 ? interests : undefined,
      pace,
      maxPlaces, // pass maxPlaces through
    });
    const newDays = result.days.map((day, dIdx) => ({
      id: day.id,
      date: day.date,
      stops: day.stops.map((st) => ({
        id: st.id,
        name: st.name,
        category: st.category,
        lat: st.lat,
        lng: st.lng,
        duration: st.duration || st.stopDuration,
        fee: st.fee || 0,
        time: st.time || "10:00",
        notes: st.notes || `Day ${dIdx + 1} planned stop`,
      })),
    }));
    setTrip((prev) => ({
      ...prev,
      days: newDays,
      updatedAt: new Date().toISOString(),
    }));
    toast(`Itinerary generated for ${result.days.length} day(s). Click Regenerate to try again.`);
  };

  const budgetValues = {
    accommodationPerNight: trip.stay?.pricePerNight ?? trip.expenses.accommodationPerNight,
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

  const selectedDay = trip.days.find((day) => day.id === activeDayId) || trip.days[0];

  const metrics = useMemo(() => {
    const stops = trip.days.flatMap((day) => day.stops);
    let km = 0;
    trip.days.forEach((day) => {
      day.stops.forEach((stop, i) => {
        const next = day.stops[i + 1];
        if (next) km += legEstimate(stop, next).km || 0;
      });
    });
    return {
      stops: stops.length,
      mins: stops.reduce((sum, stop) => sum + (stop.duration || 0), 0),
      km,
      fees: stops.reduce((sum, stop) => sum + (stop.fee || 0), 0),
      emptyDays: trip.days.filter((day) => day.stops.length === 0).length,
    };
  }, [trip.days]);

  const jumpToDay = (dayId) => {
    setActiveDayId(dayId);
    setSelectedStopId(null);
    document.getElementById(`day-${dayId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    < >
      <section className="relative overflow-hidden border-b border-line bg-shell/50">
        <div aria-hidden="true" className="paper-grid pointer-events-none absolute inset-0 opacity-80" />
        <div className="relative mx-auto max-w-[1560px] px-5 py-7 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
            <div className="min-w-0 sm:flex-1">
              <p className="eyebrow mb-1.5">Trip planner</p>
              <input
                value={trip.name}
                onChange={(event) => setField("name", event.target.value)}
                aria-label="Trip name"
                className="w-full max-w-[26ch] truncate rounded-[4px] border-0 bg-transparent p-0 text-[26px] leading-tight font-extrabold tracking-[-0.035em] text-ink focus:bg-surface focus:outline-none focus:ring-2 focus:ring-forest/20 sm:text-[32px]"
              />
              <p className="mt-1.5 text-[12.5px] text-muted">
                {dateLabel(trip.startDate, { day: "numeric", month: "short" })} –{" "}
                {dateLabel(tripEnd, { day: "numeric", month: "short", year: "numeric" })} ·{" "}
                {trip.days.length} {plural(trip.days.length, "day")} · {trip.travellers}{" "}
                {plural(trip.travellers, "traveller")} · {inr(budget.total)} estimated
              </p>
            </div>
                      <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => setConfirmReset(true)}>
              <RotateCcw size={13} /> Start over
            </Button>
            <Button size="sm" onClick={handleGenerateItinerary}>
              <Sparkles size={13} /> Auto-plan
            </Button>
            <Button size="sm" onClick={handleSave}>
              <Save size={14} /> Save trip
            </Button>
          </div>
        </div>

        <div className="mt-5 grid gap-3 rounded-[10px] border border-line bg-surface p-3 sm:grid-cols-2 lg:grid-cols-4">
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
                  trip.endDate && trip.endDate < value ? value : trip.endDate || tripEnd;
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
              onChange={(event) => setField("travellers", Number(event.target.value))}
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
                onChange={(event) => setField("budget", Number(event.target.value))}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="label text-[10px] text-muted">Interests</label>
            <select
              id="trip-interests"
              className="input input-sm"
              value={interests.length > 0 ? interests[0] : ""}
              onChange={(event) => setInterests(event.target.value ? [event.target.value] : [])}
              style={{ padding: '4px 8px', minWidth: '120px' }}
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
              style={{ padding: '4px 8px', minWidth: '200px', width: 'auto' }}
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
              <button
                type="button"
                className={cx(
                  "rounded-[6px] border border-line px-2 py-1 text-[10px] transition-colors hover:border-forest hover:bg-forest/10",
                  pace === "relaxed" && "bg-forest text-cream"
                )}
                onClick={() => setPace("relaxed")}
              >
                Relaxed
              </button>
              <button
                type="button"
                className={cx(
                  "rounded-[6px] border border-line px-2 py-1 text-[10px] transition-colors hover:border-forest hover:bg-forest/10",
                  pace === "balanced" && "bg-forest text-cream"
                )}
                onClick={() => setPace("balanced")}
              >
                Balanced
              </button>
              <button
                type="button"
                className={cx(
                  "rounded-[6px] border border-line px-2 py-1 text-[10px] transition-colors hover:border-forest hover:bg-forest/10",
                  pace === "packed" && "bg-forest text-cream"
                )}
                onClick={() => setPace("packed")}
              >
                Packed
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <label className="label text-[10px] text-muted">Max places per day</label>
            <select
              id="trip-max-places"
              className="input input-sm"
              value={maxPlaces}
              onChange={(event) => setMaxPlaces(Number(event.target.value))}
              style={{ padding: '4px 8px', minWidth: '80px' }}
            >
              <option value="3">3</option>
              <option value="4">4</option>
              <option value="5">5</option>
              <option value="6" selected>
                6
              </option>
              <option value="7">7</option>
              <option value="8">8</option>
              <option value="10">10</option>
              <option value="12">12</option>
            </select>
          </div>
        </div>
        </div>
      </section>

      <div className="relative mx-auto max-w-[1560px] px-5 py-6 lg:px-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden overflow-hidden 2xl:block">
          <div className="absolute -top-24 left-0 h-[420px] w-[380px] rounded-full bg-sage-soft/60 blur-3xl" />
          <div className="absolute right-0 bottom-24 h-[380px] w-[320px] rounded-full bg-terra-soft/60 blur-3xl" />
        </div>
        <div className="relative">
        {prefill && (
          <div className="mb-5 flex flex-col gap-3 rounded-[10px] border border-terra/30 bg-terra-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[12.5px] font-bold text-ink">
                From your search: {prefill.destination} · {prefill.nights} {" "}{plural(prefill.nights, "night")} · {prefill.travellers} {" "}{plural(prefill.travellers, "traveller")} · {inr(prefill.budget)}
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                Start a fresh plan with these details?{stopCount > 0 ? " Your current itinerary will be saved to My Trips first." : ""}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button size="sm" onClick={startFromPrefill}>
                Start this trip
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setParams({}, { replace: true })}>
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
                <p className="text-[12.5px] font-bold text-ink">Not sure where to begin?</p>
                <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">
                  Load a three-day Fort Kochi itinerary and edit it from there.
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
                <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">Day outline</p>
                <span className="text-[10px] text-muted">{trip.days.length}</span>
              </div>
              <ol className="mt-2.5 space-y-0.5">
                {trip.days.map((day, index) => {
                  const mins = day.stops.reduce((sum, stop) => sum + (stop.duration || 0), 0);
                  const isActive = day.id === selectedDay?.id;
                  return (
                    <li key={day.id}>
                      <button
                        type="button"
                        onClick={() => jumpToDay(day.id)}
                        className={cx(
                          "flex w-full items-center gap-2.5 rounded-[8px] px-1.5 py-1.5 text-left transition-colors",
                          isActive ? "bg-sage-soft/70" : "hover:bg-cream"
                        )}
                      >
                        <span
                          className={cx(
                            "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10.5px] font-bold",
                            day.stops.length
                              ? "bg-forest text-cream"
                              : "border border-dashed border-line-strong text-muted"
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
                            {day.stops.length
                              ? `${day.stops.length} ${plural(day.stops.length, "stop")} · ${duration(mins)}`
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
              <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">At a glance</p>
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
                  <dd className="font-semibold text-ink">{inr(metrics.fees)}</dd>
                </div>
                <div className="flex justify-between gap-2 border-t border-line pt-1.5">
                  <dt className="text-muted">Per person</dt>
                  <dd className="font-semibold text-forest">{inr(budget.perPerson)}</dd>
                </div>
              </dl>
              {metrics.emptyDays > 0 && (
                <p className="mt-2.5 rounded-[6px] bg-cream px-2 py-1.5 text-[10px] leading-relaxed text-muted">
                  {metrics.emptyDays} {plural(metrics.emptyDays, "day")} still open.
                </p>
              )}
            </div>

            <div className="mt-3 rounded-[12px] border border-line bg-cream/70 p-3.5">
              <p className="font-serif text-[16px] leading-tight text-forest">Leave an afternoon loose.</p>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                Two or three stops a day leaves room for the chai stall, the wrong turn and the thing you did not plan for.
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
                selectedStopId={selectedStopId}
                onSelectStop={setSelectedStopId}
                onAddStop={handleAddStop}
                onRemoveDay={removeDay}
                canRemove={false}
                updateStop={updateStop}
                removeStop={removeStop}
                moveStop={moveStop}
                onDragStart={(dayId, fromIndex) => setDragSource({ dayId, index: fromIndex })}
                onDrop={handleDrop}
              />
            ))}

            <button
              type="button"
              onClick={() => setDateRange(trip.startDate, addDays(trip.endDate || tripEnd, 1))}
              className="flex w-full items-center justify-center gap-2 rounded-[12px] border border-dashed border-line-strong py-3.5 text-[12.5px] font-semibold text-muted transition-colors hover:border-forest hover:bg-surface hover:text-forest"
            >
              <Plus size={14} /> Add another day
            </button>

            <p className="text-[11px] leading-relaxed text-muted">
              Drag a stop by its handle, or use the arrow buttons, to reorder. Travel times are estimates based on
              straight-line distance at an average road speed of 24 km/h — they are a planning guide, not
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
            />

            <div className="rounded-[12px] border border-line bg-surface p-4">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">Running total</p>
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
                  <dd className="font-semibold text-ink">{inr(budget.perPerson)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Daily average</dt>
                  <dd className="font-semibold text-ink">{inr(budget.daily)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-muted">Remaining</dt>
                  <dd className={budget.remaining < 0 ? "font-semibold text-[#a4471f]" : "font-semibold text-forest"}>
                    {budget.remaining < 0 ? `– ${inr(Math.abs(budget.remaining))}` : inr(budget.remaining)}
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
              <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">In this plan</p>
              <div className="mt-2.5 space-y-2.5">
                {trip.stay ? (
                  <div className="flex items-start gap-2.5">
                    {trip.stay.image ? (
                      <img src={trip.stay.image} alt="" className="h-11 w-14 shrink-0 rounded-[5px] object-cover" />
                    ) : (
                      <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-[5px] border border-line bg-cream text-sage">
                        <BedDouble size={15} />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-bold text-ink">{trip.stay.name}</p>
                      <p className="text-[10.5px] text-muted">
                        {inr(trip.stay.pricePerNight)}/night · {trip.stay.location}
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
                      <BedDouble size={13} className="text-sage" /> No stay chosen
                    </p>
                    <Link to="/stays" className="text-[11px] font-semibold text-forest hover:underline">
                      Find one
                    </Link>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2 border-t border-line pt-2.5">
                  <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
                    <Wallet size={13} className="text-sage" /> {trip.days.length} days planned
                  </p>
                  <span className="text-[11px] font-semibold text-ink">{stopCount} stops</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
        </div>

        <AddStopDialog
          open={Boolean(addTarget)}
          onClose={() => setAddTarget(null)}
          onAdd={(attractionId) => addStop(addTarget, attractionId)}
          dayLabel={addTargetIndex >= 0 ? `day ${addTargetIndex + 1}` : null}
          initialDestination={addDestination}
        />

        <Modal
          open={confirmReset}
          onClose={() => setConfirmReset(false)}
          title="Start a new trip?"
          description="This clears the itinerary you are editing now."
          size="sm"
          footer={
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setConfirmReset(false)}>
                Keep planning
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  resetTrip();
                  setConfirmReset(false);
                  setSelectedStopId(null);
                  toast("Itinerary cleared. Start with a blank day or load the sample trip.", "info");
                }}
              >
                Clear itinerary
              </Button>
            </div>
          }
        >
          <p className="text-[12.5px] leading-relaxed text-muted">
            Anything you have saved to My Trips stays there. This only resets the draft you are working on.
          </p>
        </Modal>
        </div>
      </ >
  );
}