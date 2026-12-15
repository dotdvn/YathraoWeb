import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  Plus,
  Route,
  Trash2,
  X,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import { addDays, dateLabel, longDate, todayISO } from "../lib/format";
import { dayDate } from "../lib/tripIntel";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const isoOf = (year, month, day) => {
  const d = new Date(year, month, day, 12, 0, 0);
  const offset = d.getTimezoneOffset();
  return new Date(d.getTime() - offset * 60000).toISOString().slice(0, 10);
};

const monthMeta = (iso) => {
  const base = iso ? new Date(`${iso}T12:00:00`) : new Date();
  return { year: base.getFullYear(), month: base.getMonth() };
};

export default function Calendar() {
  useSeo({
    title: "Trip Calendar: Every Day on One Screen",
    description: "See every day of your trip laid out together, with stops and times.",
    path: "/calendar",
    private: true,
  });

  const { trip, addPersonalEvent, removePersonalEvent } = useTrip();
  const toast = useToast();
  const initial = monthMeta(trip.startDate || todayISO());
  const [cursor, setCursor] = useState(initial);
  const [selected, setSelected] = useState(trip.startDate || todayISO());
  const [eventOpen, setEventOpen] = useState(false);
  const [draft, setDraft] = useState({ title: "", date: trip.startDate || todayISO(), time: "", notes: "" });

  const tripDays = useMemo(
    () =>
      trip.days.map((day, index) => ({
        index,
        day,
        date: dayDate(trip, day, index),
        stops: (day.stops || []).filter((stop) => !stop.isRest),
      })),
    [trip],
  );

  const byDate = useMemo(() => {
    const map = new Map();
    for (const row of tripDays) {
      if (row.date) map.set(row.date, row);
    }
    return map;
  }, [tripDays]);

  const eventsByDate = useMemo(() => {
    const map = new Map();
    for (const event of trip.personalEvents || []) {
      if (!event.date) continue;
      const list = map.get(event.date) || [];
      list.push(event);
      map.set(event.date, list);
    }
    return map;
  }, [trip.personalEvents]);

  const grid = useMemo(() => {
    const first = new Date(cursor.year, cursor.month, 1, 12);
    const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
    const startOffset = (first.getDay() + 6) % 7; // Monday-first
    const cells = [];
    for (let i = 0; i < startOffset; i += 1) cells.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      cells.push(isoOf(cursor.year, cursor.month, day));
    }
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [cursor]);

  const monthLabel = new Date(cursor.year, cursor.month, 1, 12).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const move = (delta) => {
    const next = new Date(cursor.year, cursor.month + delta, 1, 12);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  };

  const today = todayISO();
  const selectedRow = byDate.get(selected) || null;
  const selectedEvents = eventsByDate.get(selected) || [];
  const selectedDate = selected;

  const openEvent = () => {
    setDraft((prev) => ({ ...prev, date: selectedDate }));
    setEventOpen(true);
  };

  const saveEvent = () => {
    if (!draft.title.trim()) {
      toast("Give the event a short title first.", "error");
      return;
    }
    if (!draft.date) {
      toast("Choose a date for the event.", "error");
      return;
    }
    addPersonalEvent(draft);
    toast(`Added “${draft.title.trim()}” to ${dateLabel(draft.date)}.`);
    setDraft({ title: "", date: selectedDate, time: "", notes: "" });
    setEventOpen(false);
  };

  const tripSpan = trip.startDate
    ? `${dateLabel(trip.startDate)} – ${dateLabel(trip.endDate || trip.startDate)}`
    : "Dates not set";

  return (
    <>
      <PageHeader
        eyebrow="Trip calendar"
        title="Your trip, spread across"
        accent="the month."
        description="Itinerary days, travel time and personal reminders in one calendar. Personal events you add here are saved with this trip and never shared publicly."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Command centre", to: "/command" }, { label: "Calendar" }]}
        action={
          <>
            <Button variant="secondary" size="sm" onClick={openEvent}>
              <Plus size={13} /> Add an event
            </Button>
            <Button to="/plan" size="sm">
              <CalendarDays size={13} /> Open planner
            </Button>
          </>
        }
        stats={[
          { label: "Itinerary days", value: tripDays.length },
          {
            label: "Stops",
            value: tripDays.reduce((sum, row) => sum + row.stops.length, 0),
          },
          { label: "Personal events", value: (trip.personalEvents || []).length },
        ]}
      />

      <section className="mx-auto max-w-[1280px] px-5 py-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => move(-1)}
              aria-label="Previous month"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-sage"
            >
              <ChevronLeft size={16} />
            </button>
            <h2 className="min-w-[160px] text-center font-display text-[19px] leading-none text-ink">{monthLabel}</h2>
            <button
              type="button"
              onClick={() => move(1)}
              aria-label="Next month"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-ink transition-colors hover:border-sage"
            >
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => {
                setCursor(initial);
                setSelected(trip.startDate || today);
              }}
              className="ml-1 flex min-h-11 items-center rounded-full border border-line bg-ground/60 px-3 text-[11.5px] font-semibold text-ink transition-colors hover:border-sage"
            >
              Trip
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sage">{tripSpan}</Badge>
            <span className="text-[10.5px] text-muted">{tripDays.length} itinerary days</span>
          </div>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.45fr_1fr]">
          <div className="overflow-hidden rounded-[12px] border border-line bg-surface">
            <div className="grid grid-cols-7 border-b border-line bg-ground/60">
              {WEEKDAYS.map((label) => (
                <div
                  key={label}
                  className="px-0.5 py-2 text-center text-[10px] font-bold tracking-[0.06em] text-muted uppercase sm:px-1 sm:tracking-[0.1em]"
                >
                  {label}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {grid.map((iso, index) => {
                if (!iso) {
                  return <div key={`empty-${index}`} className="min-h-[74px] border-r border-b border-line bg-ground/25" />;
                }
                const row = byDate.get(iso);
                const events = eventsByDate.get(iso) || [];
                const isToday = iso === today;
                const isSelected = iso === selected;
                const stops = row?.stops || [];
                return (
                  <button
                    key={iso}
                    type="button"
                    onClick={() => setSelected(iso)}
                    aria-pressed={isSelected}
                    className={cx(
                      "relative min-h-[74px] border-r border-b border-line p-1.5 text-left transition-colors sm:min-h-[86px]",
                      isSelected ? "bg-sage-soft/50" : "hover:bg-ground/60",
                      isToday && !isSelected && "bg-[#fbf4dc]/50",
                    )}
                  >
                    <span className="flex items-center justify-between gap-1">
                      <span
                        className={cx(
                          "flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[10.5px] font-bold",
                          isToday ? "bg-forest text-cream" : "text-ink",
                        )}
                      >
                        {Number(iso.slice(-2))}
                      </span>
                      {row ? (
                        <span className="rounded-full bg-forest/10 px-1.5 py-0.5 text-[9px] font-bold text-forest">
                          D{row.index + 1}
                        </span>
                      ) : null}
                    </span>
                    {stops.length ? (
                      <span className="mt-1 block truncate text-[10px] leading-snug text-muted">
                        {stops.length}
                        <span className="hidden sm:inline">
                          {" "}stop{stops.length === 1 ? "" : "s"}
                          {stops[0]?.time ? ` · ${stops[0].time}` : ""}
                        </span>
                      </span>
                    ) : null}
                    {events.length ? (
                      <span className="mt-1 flex flex-wrap gap-0.5">
                        {events.slice(0, 3).map((event) => (
                          <span key={event.id} className="h-1.5 w-1.5 rounded-full bg-terra" title={event.title} />
                        ))}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-3 px-3 py-2 text-[9.5px] text-muted">
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-forest/20" /> Itinerary day</span>
              <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-terra" /> Personal event</span>
              <span>Monday-first week</span>
            </div>
          </div>

          <div className="space-y-3">
            <section className="rounded-[12px] border border-line bg-surface p-4">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="eyebrow mb-1">Selected day</p>
                  <h2 className="mt-0.5 font-display text-[22px] leading-tight text-ink">{longDate(selected)}</h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedRow ? (
                    <Button variant="secondary" size="sm" to={`/playback?day=${selectedRow.index}`}>
                      <Route size={12} /> Play
                    </Button>
                  ) : null}
                  <Button variant="ghost" size="sm" onClick={openEvent}>
                    <Plus size={12} /> Event
                  </Button>
                </div>
              </div>

              {selectedRow ? (
                <div className="mt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge tone="forest">Day {selectedRow.index + 1}</Badge>
                    {selectedRow.day.zoneName ? <Badge tone="sage">{selectedRow.day.zoneName}</Badge> : null}
                    <Link
                      to={`/plan?day=${selectedRow.index}`}
                      className="ml-auto text-[10.5px] font-semibold text-forest hover:underline"
                    >
                      Edit day
                    </Link>
                  </div>
                  {selectedRow.stops.length ? (
                    <ol className="mt-2.5 space-y-1.5">
                      {selectedRow.stops.map((stop) => (
                        <li key={stop.id} className="flex items-start gap-2 rounded-[7px] border border-line bg-ground/40 px-2 py-1.5">
                          <span className="w-9 shrink-0 pt-0.5 text-[10px] font-semibold text-muted">{stop.time || "—"}</span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[11.5px] font-semibold text-ink">{stop.name}</span>
                            <span className="block text-[9.5px] text-muted">
                              {stop.duration ? `${stop.duration} min` : "Duration not set"}
                              {stop.visited ? " · visited" : ""}
                              {stop.isMeal ? " · meal" : ""}
                            </span>
                          </span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
                      <Clock size={12} /> A free day in the plan.
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                  No itinerary day on this date. Select a day with a “D” badge, or add a personal reminder instead.
                </p>
              )}
            </section>

            <section className="rounded-[12px] border border-line bg-surface p-4">
              <h2 className="flex items-center gap-1.5 font-display text-[20px] leading-tight text-ink">
                <CalendarDays size={15} className="text-terra" /> Personal events
              </h2>
              {selectedEvents.length ? (
                <ul className="mt-2.5 space-y-1.5">
                  {selectedEvents.map((event) => (
                    <li key={event.id} className="flex items-start gap-2 rounded-[7px] border border-line bg-ground/40 px-2.5 py-2">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11.5px] font-semibold text-ink">
                          {event.time ? `${event.time} · ` : ""}
                          {event.title}
                        </span>
                        {event.notes ? <span className="block text-[10px] leading-snug text-muted">{event.notes}</span> : null}
                      </span>
                      <button
                        type="button"
                        onClick={() => removePersonalEvent(event.id)}
                        aria-label={`Remove ${event.title}`}
                        className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-terra after:absolute after:-inset-1 after:content-['']"
                      >
                        <Trash2 size={14} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[11px] text-muted">Nothing personal on this day. Add a reminder below.</p>
              )}

              {eventOpen ? (
                <div className="mt-3 rounded-[8px] border border-line bg-ground/50 p-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10.5px] font-bold tracking-[0.08em] text-muted uppercase">New event</p>
                    <button
                      type="button"
                      onClick={() => setEventOpen(false)}
                      aria-label="Close event form"
                      className="flex h-11 w-11 items-center justify-center rounded-full text-muted hover:text-ink"
                    >
                      <X size={15} />
                    </button>
                  </div>
                  <label className="label mt-2 block" htmlFor="event-title">Title</label>
                  <input
                    id="event-title"
                    className="input input-sm"
                    value={draft.title}
                    onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
                    placeholder="Call the homestay, meet Priya…"
                    maxLength={100}
                    data-autofocus
                  />
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor="event-date">Date</label>
                      <input
                        id="event-date"
                        type="date"
                        className="input input-sm"
                        value={draft.date}
                        onChange={(event) => setDraft((prev) => ({ ...prev, date: event.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="label" htmlFor="event-time">Time</label>
                      <input
                        id="event-time"
                        type="time"
                        className="input input-sm"
                        value={draft.time}
                        onChange={(event) => setDraft((prev) => ({ ...prev, time: event.target.value }))}
                      />
                    </div>
                  </div>
                  <label className="label mt-2 block" htmlFor="event-notes">Notes (optional)</label>
                  <input
                    id="event-notes"
                    className="input input-sm"
                    value={draft.notes}
                    onChange={(event) => setDraft((prev) => ({ ...prev, notes: event.target.value }))}
                    maxLength={200}
                  />
                  <div className="mt-2.5 flex justify-end gap-1.5">
                    <Button variant="ghost" size="xs" onClick={() => setEventOpen(false)}>Cancel</Button>
                    <Button size="xs" onClick={saveEvent}>Save event</Button>
                  </div>
                </div>
              ) : (
                <Button variant="secondary" size="sm" className="mt-2.5 w-full" onClick={openEvent}>
                  <Plus size={12} /> Add an event on {dateLabel(selected)}
                </Button>
              )}
            </section>

            {!trip.startDate ? (
              <EmptyState icon={MapPin} compact title="Trip dates are not set" action={<Button to="/start" size="sm">Set dates</Button>}>
                Set a start and end date so the calendar can place each itinerary day on the right square.
              </EmptyState>
            ) : null}
          </div>
        </div>
      </section>
    </>
  );
}
