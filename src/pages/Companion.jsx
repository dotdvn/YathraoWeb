import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BedDouble,
  Check,
  ChevronRight,
  Clock,
  Compass,
  ExternalLink,
  MapPin,
  Navigation,
  NotebookPen,
  SkipForward,
  Timer,
  UtensilsCrossed,
  Wifi,
  WifiOff,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import Modal from "../components/ui/Modal";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import { dateLabel, duration, inr, longDate } from "../lib/format";
import cx from "../lib/cx";

const toMinutes = (time) => {
  if (!time || !/^\d{1,2}:\d{2}/.test(time)) return null;
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
};

const toTime = (minutes) => {
  const value = ((minutes % 1440) + 1440) % 1440;
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
};

const directionsUrl = (from, stop) => {
  const destination = stop?.lat != null ? `${stop.lat},${stop.lng}` : encodeURIComponent(stop?.name || "");
  const origin = from?.lat != null ? `&origin=${from.lat},${from.lng}` : "";
  return `https://www.google.com/maps/dir/?api=1${origin}&destination=${destination}&travelmode=walking`;
};

export default function Companion() {
  const { trip, setTrip, updateStop } = useTrip();
  const toast = useToast();
  const [tick, setTick] = useState(() => Date.now());
  const [dayId, setDayId] = useState(trip.days[0]?.id || null);
  const [noteTarget, setNoteTarget] = useState(null);
  const [noteText, setNoteText] = useState("");
  const [delayOpen, setDelayOpen] = useState(false);
  const [online, setOnline] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));

  useEffect(() => {
    const timer = setInterval(() => setTick(Date.now()), 60000);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      clearInterval(timer);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  useEffect(() => {
    if (trip.days.some((day) => day.id === dayId)) return;
    const today = new Date().toISOString().slice(0, 10);
    const todays = trip.days.find((day) => day.date === today);
    setDayId((todays || trip.days[0])?.id || null);
  }, [trip.days, dayId]);

  const day = trip.days.find((entry) => entry.id === dayId) || trip.days[0];
  const now = useMemo(() => {
    const date = new Date(tick);
    return date.getHours() * 60 + date.getMinutes();
  }, [tick]);

  const stops = day?.stops || [];
  const placed = stops.filter((stop) => !stop.isRest);
  const visited = placed.filter((stop) => stop.visited);
  const attractions = placed.filter((stop) => !stop.isMeal && stop.placeType !== "food");
  const next =
    placed.find((stop) => !stop.visited && !stop.skipped && (toMinutes(stop.time) ?? 0) + (stop.duration || 45) >= now) ||
    placed.find((stop) => !stop.visited && !stop.skipped) ||
    null;
  const nextMeal = placed.find(
    (stop) => (stop.isMeal || stop.placeType === "food" || stop.mealType) && !stop.visited && !stop.skipped,
  );
  const dayNumber = trip.days.findIndex((entry) => entry.id === day?.id) + 1;
  const isToday = day?.date === new Date().toISOString().slice(0, 10);

  const remainingMins = next
    ? (toMinutes(next.time) ?? 0) + (next.duration || 45) - now
    : 0;

  const markVisited = (stop) => {
    updateStop(day.id, stop.id, { visited: true, skipped: false });
    toast(`${stop.name} marked visited.`);
  };

  const markSkipped = (stop) => {
    updateStop(day.id, stop.id, { skipped: true, visited: false });
    toast(`${stop.name} skipped — the rest of the day is unchanged.`, "info");
  };

  const saveNote = () => {
    if (!noteTarget) return;
    updateStop(day.id, noteTarget.id, { notes: noteText });
    setNoteTarget(null);
    toast("Note saved to the stop.");
  };

  const applyDelay = (minutes) => {
    if (!day) return;
    const cutoff = now;
    setTrip((prev) => ({
      ...prev,
      days: prev.days.map((entry) => {
        if (entry.id !== day.id) return entry;
        return {
          ...entry,
          stops: entry.stops.map((stop) => {
            const start = toMinutes(stop.time);
            if (start == null || start < cutoff || stop.visited) return stop;
            return { ...stop, time: toTime(start + minutes) };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    }));
    setDelayOpen(false);
    toast(`Remaining stops moved ${minutes} minutes later. Earlier stops and notes are untouched.`);
  };

  if (!trip.days.length) {
    return (
      <>
        <PageHeader
          eyebrow="Trip companion"
          title="Your day, in your"
          accent="pocket"
          description="Once a trip has an itinerary, this page shows what is next, how to get there and what it costs."
          breadcrumb={[{ label: "Home", to: "/" }, { label: "Companion" }]}
        />
        <section className="mx-auto max-w-[900px] px-5 py-10">
          <EmptyState
            icon={Compass}
            title="No itinerary to follow yet"
            action={
              <Button to="/plan" size="sm">
                Open the planner <ArrowRight size={13} />
              </Button>
            }
          >
            Build a day or two first. The companion reads the same trip document, so there is nothing to
            set up twice.
          </EmptyState>
        </section>
      </>
    );
  }

  return (
    <>
      <PageHeader
        eyebrow="Trip companion"
        title="Today, without opening"
        accent="the whole plan"
        description="Current day, next stop and the bookings you will need. Works from the saved copy of the trip on this device."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Companion" }]}
        action={
          <Badge tone={online ? "forest" : "neutral"}>
            {online ? <Wifi size={9} /> : <WifiOff size={9} />}
            {online ? "Online" : "Offline copy"}
          </Badge>
        }
      />

      <section className="mx-auto max-w-[1180px] px-5 py-6 lg:px-8">
        <div className="flex flex-wrap gap-1.5">
          {trip.days.map((entry, index) => {
            const active = entry.id === day?.id;
            const isTodays = entry.date === new Date().toISOString().slice(0, 10);
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setDayId(entry.id)}
                aria-pressed={active}
                className={cx(
                  "rounded-[7px] border px-3 py-1.5 text-[11px] font-semibold transition-colors",
                  active
                    ? "border-forest bg-forest text-cream"
                    : "border-line bg-surface text-muted hover:border-sage hover:text-forest",
                )}
              >
                Day {index + 1}
                {entry.date ? ` · ${dateLabel(entry.date)}` : ""}
                {isTodays ? " · today" : ""}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
          <div className="space-y-4">
            <section className="surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-cream/50 px-4 py-3">
                <div>
                  <p className="eyebrow">Day {dayNumber} · {isToday ? "today" : day?.date ? longDate(day.date) : "undated"}</p>
                  <h2 className="mt-1 font-serif text-[24px] leading-tight text-ink">
                    {day.zoneName || trip.destination || "Your day"}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-forest">
                    {visited.length} of {placed.length} done
                  </p>
                  <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-shell">
                    <div
                      className="h-full rounded-full bg-forest transition-[width] duration-500"
                      style={{ width: `${placed.length ? (visited.length / placed.length) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              </div>

              {next ? (
                <div className="p-4 sm:p-5">
                  <p className="text-[10px] font-bold tracking-[0.14em] text-terra uppercase">
                    {isToday ? "Up next" : "First stop"}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="font-serif text-[26px] leading-tight text-ink">{next.name}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock size={11} /> {next.time || "time not set"}
                        </span>
                        <span>{duration(next.duration || 45)} suggested</span>
                        {next.fee ? <span>{inr(next.fee)} entry</span> : <span>No entry fee recorded</span>}
                        <span>{next.category || next.placeType || "stop"}</span>
                      </p>
                      {next.notes ? (
                        <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-muted">{next.notes}</p>
                      ) : null}
                    </div>
                    <div className="rounded-[8px] border border-line bg-cream/60 px-3 py-2 text-center">
                      <p className="text-[9px] font-bold tracking-[0.1em] text-muted uppercase">
                        {isToday ? "Time left" : "Planned length"}
                      </p>
                      <p className="mt-0.5 text-[15px] font-extrabold text-forest">
                        {isToday ? duration(Math.max(0, remainingMins)) : duration(next.duration || 45)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      href={directionsUrl(null, next)}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <Navigation size={13} /> Navigate
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => markVisited(next)}>
                      <Check size={13} /> Visited
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => markSkipped(next)}>
                      <SkipForward size={13} /> Skip
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setNoteTarget(next);
                        setNoteText(next.notes || "");
                      }}
                    >
                      <NotebookPen size={13} /> Note
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setDelayOpen(true)}>
                      <Timer size={13} /> I&rsquo;m late
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-5 text-center">
                  <p className="text-[14px] font-bold text-ink">Day complete</p>
                  <p className="mt-1 text-[12px] text-muted">
                    Every placed stop is marked visited or skipped. Free time is still yours.
                  </p>
                </div>
              )}
            </section>

            <section className="surface p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[13px] font-bold text-ink">Today&rsquo;s stops</h2>
                <span className="text-[10.5px] text-muted">
                  {attractions.length} attractions · {duration(attractions.reduce((sum, stop) => sum + (stop.duration || 0), 0))}
                </span>
              </div>
              <ol className="mt-3 space-y-2">
                {placed.map((stop, index) => {
                  const active = next?.id === stop.id;
                  return (
                    <li
                      key={stop.id}
                      className={cx(
                        "rounded-[8px] border p-2.5 transition-colors",
                        active ? "border-forest/40 bg-sage-soft/45" : "border-line bg-cream/35",
                        (stop.visited || stop.skipped) && "opacity-60",
                      )}
                    >
                      <div className="flex items-start gap-2.5">
                        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-[10px] font-bold text-forest">
                          {index + 1}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-x-2 text-[12.5px] font-semibold text-ink">
                            {stop.name}
                            {stop.visited ? <Badge tone="forest">Visited</Badge> : null}
                            {stop.skipped ? <Badge tone="neutral">Skipped</Badge> : null}
                          </p>
                          <p className="mt-0.5 text-[10.5px] text-muted">
                            {stop.time || "—"} · {duration(stop.duration || 45)}
                            {stop.isMeal || stop.placeType === "food" ? " · food stop" : ""}
                            {stop.selectedByUser ? " · your pick" : ""}
                          </p>
                          {stop.notes ? (
                            <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-muted">{stop.notes}</p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <a
                            href={directionsUrl(null, stop)}
                            target="_blank"
                            rel="noreferrer noopener"
                            aria-label={`Directions to ${stop.name}`}
                            className="rounded-full border border-line bg-surface p-1.5 text-muted transition-colors hover:text-forest"
                          >
                            <Navigation size={12} />
                          </a>
                          <button
                            type="button"
                            onClick={() =>
                              updateStop(day.id, stop.id, {
                                visited: !stop.visited,
                                skipped: false,
                              })
                            }
                            aria-label={stop.visited ? `Mark ${stop.name} not visited` : `Mark ${stop.name} visited`}
                            className={cx(
                              "rounded-full border p-1.5 transition-colors",
                              stop.visited
                                ? "border-forest bg-forest text-cream"
                                : "border-line bg-surface text-muted hover:text-forest",
                            )}
                          >
                            <Check size={12} />
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ol>
              {!placed.length ? (
                <p className="py-4 text-center text-[12px] text-muted">
                  No stops on this day yet. Build one in the planner.
                </p>
              ) : null}
            </section>
          </div>

          <aside className="space-y-4">
            {nextMeal ? (
              <section className="surface p-4">
                <p className="eyebrow flex items-center gap-1.5">
                  <UtensilsCrossed size={10} /> Next meal
                </p>
                <p className="mt-1.5 text-[14px] font-bold text-ink">{nextMeal.name}</p>
                <p className="mt-0.5 text-[11px] text-muted">
                  {nextMeal.mealType || (nextMeal.isMeal ? "meal break" : "food stop")} · {nextMeal.time || "time open"}
                  {nextMeal.fee ? ` · ${inr(nextMeal.fee)} typical` : ""}
                </p>
                <Button
                  to={`/eat?destination=${encodeURIComponent(trip.destination || nextMeal.destination || "")}`}
                  variant="secondary"
                  size="sm"
                  className="mt-2.5"
                >
                  Nearby alternatives
                </Button>
              </section>
            ) : (
              <section className="surface p-4">
                <p className="eyebrow">Next meal</p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                  No food stop is on this day. Yatrao never forces one — open the food page if you want to
                  add a specific place.
                </p>
                <Button to="/eat" variant="secondary" size="sm" className="mt-2.5">
                  Find somewhere
                </Button>
              </section>
            )}

            <section className="surface p-4">
              <p className="eyebrow flex items-center gap-1.5">
                <BedDouble size={10} /> Tonight
              </p>
              {trip.stay?.name ? (
                <>
                  <p className="mt-1.5 text-[13.5px] font-bold text-ink">{trip.stay.name}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                    {trip.stay.location || trip.stay.city || trip.destination}
                    {trip.stay.pricePerNight ? ` · ${inr(trip.stay.pricePerNight)} / night` : ""}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button
                      href={`https://www.google.com/maps/dir/?api=1&destination=${trip.stay.lat},${trip.stay.lng}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      variant="secondary"
                      size="sm"
                    >
                      <Navigation size={12} /> Directions
                    </Button>
                    <Button to="/stays" variant="ghost" size="sm">
                      View stay
                    </Button>
                  </div>
                </>
              ) : (
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                  No accommodation chosen. Add one in the stay finder to keep the address here.
                </p>
              )}
            </section>

            <section className="surface p-4">
              <p className="eyebrow">Bookings</p>
              {trip.documents?.length ? (
                <ul className="mt-2 space-y-2">
                  {trip.documents.slice(0, 4).map((doc) => (
                    <li key={doc.id} className="border-t border-line pt-2 first:border-0 first:pt-0">
                      <p className="text-[11.5px] font-semibold text-ink">{doc.title}</p>
                      <p className="mt-0.5 font-mono text-[10.5px] text-muted">
                        {doc.reference || doc.type}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                  No references saved. Add tickets and confirmations in the travel vault.
                </p>
              )}
              <Button to="/vault" variant="secondary" size="sm" className="mt-2.5">
                Open vault <ChevronRight size={12} />
              </Button>
            </section>

            <section className={cx(
              "rounded-[10px] border p-4",
              online ? "border-line bg-sage-soft/40" : "border-terra/30 bg-terra-soft",
            )}>
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-forest">
                {online ? <Wifi size={12} /> : <WifiOff size={12} />}
                {online ? "Saved on this device" : "You are offline"}
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-[#3f5748]">
                The current trip, addresses, notes and booking references are held in this browser&rsquo;s
                storage, so this page keeps working without a connection. Maps and directions need a
                connection when opened.
              </p>
              <p className="mt-1.5 text-[10px] text-muted">
                Last change: {trip.updatedAt ? new Date(trip.updatedAt).toLocaleString() : "not recorded"}
              </p>
            </section>
          </aside>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[10px] border border-line bg-surface px-4 py-3">
          <p className="flex items-center gap-1.5 text-[11px] text-muted">
            <MapPin size={12} /> Day {dayNumber} · {day?.zoneName || trip.destination || "unzoned"}
          </p>
          <div className="flex gap-2">
            <Button to="/plan" variant="secondary" size="sm">
              Edit this day
            </Button>
            <Button to="/budget" variant="ghost" size="sm">
              Track spending <ExternalLink size={11} />
            </Button>
          </div>
        </div>
      </section>

      <Modal
        open={Boolean(noteTarget)}
        onClose={() => setNoteTarget(null)}
        title={noteTarget ? `Note for ${noteTarget.name}` : "Add a note"}
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setNoteTarget(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={saveNote}>
              Save note
            </Button>
          </div>
        }
      >
        <textarea
          rows={4}
          className="input resize-y"
          value={noteText}
          onChange={(event) => setNoteText(event.target.value)}
          placeholder="Gate closes at 5, ask about the courtyard…"
          data-autofocus
        />
      </Modal>

      <Modal
        open={delayOpen}
        onClose={() => setDelayOpen(false)}
        title="Running late?"
        description="Only stops that have not started yet move. Everything already visited, skipped or noted stays as it is."
      >
        <div className="grid gap-2 sm:grid-cols-3">
          {[15, 30, 60].map((minutes) => (
            <Button key={minutes} variant="secondary" onClick={() => applyDelay(minutes)}>
              + {minutes} minutes
            </Button>
          ))}
        </div>
      </Modal>
    </>
  );
}
