import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  CloudOff,
  Download,
  HardDrive,
  ListChecks,
  MapPin,
  RefreshCw,
  Trash2,
  Wifi,
  WifiOff,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import {
  clearOfflineSnapshot,
  readOfflineSnapshot,
  saveOfflineSnapshot,
  snapshotAge,
} from "../lib/offline";
import { addDays, dateLabel } from "../lib/format";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const stopCount = (snapshot) =>
  (snapshot?.trip?.days || []).reduce(
    (sum, day) => sum + (day.stops || []).length,
    0,
  );

export default function Offline() {
  useSeo({
    title: "Offline Snapshot: Keep the Trip on This Device",
    description: "Download an offline copy of your itinerary, stay, bookings and checklist before you travel.",
    path: "/offline",
    private: true,
  });
  const { trip } = useTrip();
  const toast = useToast();
  const [snapshot, setSnapshot] = useState(() => readOfflineSnapshot());
  const [online, setOnline] = useState(
    typeof navigator === "undefined" ? true : navigator.onLine,
  );

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  const save = () => {
    const next = saveOfflineSnapshot(trip);
    if (!next) {
      toast("Add at least one itinerary day before saving a copy.", "error");
      return;
    }
    setSnapshot(next);
    toast("Offline snapshot saved on this device.");
  };

  const clear = () => {
    clearOfflineSnapshot();
    setSnapshot(null);
    toast("Offline snapshot removed from this device.");
  };

  const age = useMemo(
    () => (snapshot ? snapshotAge(snapshot.savedAt) : null),
    [snapshot],
  );

  return (
    <>
      <PageHeader
        eyebrow="Offline copy"
        title="Keep the trip"
        accent="when the signal goes."
        description="A snapshot of the itinerary, stay, bookings and checklist is stored on this device. It is explicitly a copy: prices and times are as you last saved them, not live."
        breadcrumb={[
          { label: "Home", to: "/" },
          { label: "Command centre", to: "/command" },
          { label: "Offline" },
        ]}
        action={
          <>
            <Button variant="secondary" size="sm" onClick={save}>
              <Download size={13} /> Save snapshot now
            </Button>
            {snapshot ? (
              <Button variant="ghost" size="sm" onClick={clear}>
                <Trash2 size={13} /> Remove
              </Button>
            ) : null}
          </>
        }
      />

      <section className="mx-auto max-w-[1080px] px-5 py-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
          <div className="space-y-4">
            <section className="rounded-[12px] border border-line bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="eyebrow mb-1">Status</p>
                  <h2 className="flex items-center gap-2 text-[18px] font-bold tracking-[-0.01em] text-ink">
                    {online ? (
                      <>
                        <Wifi size={16} className="text-forest" /> Connected
                      </>
                    ) : (
                      <>
                        <WifiOff size={16} className="text-terra" /> Offline
                      </>
                    )}
                  </h2>
                </div>
                <Badge tone={online ? "sage" : "terra"}>
                  {online ? "Live app available" : "Using saved data"}
                </Badge>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-muted">
                {online
                  ? "The app is online. Your trip still saves locally first, then syncs to Firebase when signed in. The snapshot below is a fallback, not a replacement."
                  : "You are offline. Pages that already loaded keep working; the saved snapshot below is the reliable copy. Anything you change now is saved on this device and syncs when the connection returns."}
              </p>
            </section>

            {snapshot ? (
              <section className="rounded-[12px] border border-line bg-surface p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="h-panel flex items-center gap-1.5">
                    <HardDrive size={14} className="text-sage-strong" /> Saved
                    copy
                  </h2>
                  <Badge tone={age?.includes("day") ? "terra" : "neutral"}>
                    Saved {age}
                  </Badge>
                </div>
                <p className="mt-1 text-[18px] font-bold tracking-[-0.01em] text-ink">
                  {snapshot.trip.name || "Untitled trip"}
                </p>
                <p className="text-[11px] text-muted">
                  {snapshot.trip.destination || "No destination"}
                  {snapshot.trip.startDate
                    ? ` · ${dateLabel(snapshot.trip.startDate)} – ${dateLabel(snapshot.trip.endDate)}`
                    : ""}
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    {
                      label: "Days",
                      value: snapshot.trip.days?.length || 0,
                      icon: CalendarDays,
                    },
                    {
                      label: "Stops",
                      value: stopCount(snapshot),
                      icon: CheckCircle2,
                    },
                    {
                      label: "Checklist",
                      value: snapshot.trip.checklist?.length || 0,
                      icon: ListChecks,
                    },
                    {
                      label: "Bookings",
                      value: snapshot.trip.documents?.length || 0,
                      icon: HardDrive,
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="rounded-[8px] border border-line bg-ground/50 px-2.5 py-2"
                    >
                      <p className="flex items-center gap-1 text-[9px] font-bold tracking-[0.08em] text-muted uppercase">
                        <row.icon size={10} /> {row.label}
                      </p>
                      <p className="mt-0.5 text-[16px] leading-none font-bold text-ink">
                        {row.value}
                      </p>
                    </div>
                  ))}
                </div>

                {snapshot.trip.stay?.name ? (
                  <p className="mt-3 flex items-start gap-1.5 rounded-[8px] border border-line bg-ground/50 px-2.5 py-2 text-[10.5px] text-muted">
                    <MapPin
                      size={11}
                      className="mt-0.5 shrink-0 text-sage-strong"
                    />
                    <span>
                      <span className="font-semibold text-ink">
                        {snapshot.trip.stay.name}
                      </span>
                      {snapshot.trip.stay.location
                        ? ` · ${snapshot.trip.stay.location}`
                        : ""}
                      {snapshot.trip.stay.pricePerNight
                        ? ` · saved rate ₹${Number(snapshot.trip.stay.pricePerNight).toLocaleString("en-IN")} a night`
                        : ""}
                    </span>
                  </p>
                ) : null}

                {snapshot.trip.days?.length ? (
                  <div className="mt-3">
                    <p className="flex items-center gap-1 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
                      <CalendarDays size={10} /> Saved itinerary
                    </p>
                    <div className="mt-1.5 space-y-1.5">
                      {snapshot.trip.days.map((day, index) => {
                        const savedDate =
                          day.date ||
                          (snapshot.trip.startDate
                            ? addDays(snapshot.trip.startDate, index)
                            : null);
                        return (
                          <details
                            key={day.id || index}
                            open={index === 0}
                            className="rounded-[8px] border border-line bg-ground/40 px-2.5 py-2"
                          >
                            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-[11px] font-bold text-ink">
                              <span>
                                Day {index + 1}
                                {savedDate
                                  ? ` · ${dateLabel(savedDate, { weekday: "short", day: "numeric", month: "short" })}`
                                  : ""}
                              </span>
                              <span className="shrink-0 text-[9.5px] font-semibold text-muted">
                                {(day.stops || []).length} stop
                                {(day.stops || []).length === 1 ? "" : "s"}
                              </span>
                            </summary>
                            {(day.stops || []).length ? (
                              <ol className="mt-1.5 space-y-1 border-t border-line/70 pt-1.5">
                                {(day.stops || []).map((stop, stopIndex) => (
                                  <li
                                    key={stop.id || stopIndex}
                                    className="flex items-start gap-2 text-[10.5px] leading-snug"
                                  >
                                    <span className="w-9 shrink-0 font-semibold text-forest">
                                      {stop.time || "—"}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                      <span
                                        className={cx(
                                          "font-semibold text-ink",
                                          stop.skipped &&
                                            "text-muted line-through opacity-70",
                                        )}
                                      >
                                        {stop.name}
                                      </span>
                                      {stop.isMeal || stop.mealType ? (
                                        <span className="ml-1 text-[9px] font-semibold tracking-[0.06em] text-terra uppercase">
                                          {stop.mealType || "meal"}
                                        </span>
                                      ) : null}
                                      {stop.duration ? (
                                        <span className="ml-1 text-muted">
                                          · {stop.duration} min
                                        </span>
                                      ) : null}
                                    </span>
                                    {stop.visited ? (
                                      <CheckCircle2
                                        size={10}
                                        className="mt-0.5 shrink-0 text-sage-strong"
                                      />
                                    ) : null}
                                  </li>
                                ))}
                              </ol>
                            ) : (
                              <p className="mt-1.5 border-t border-line/70 pt-1.5 text-[10px] text-muted">
                                No stops saved for this day.
                              </p>
                            )}
                          </details>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                <div className="mt-3 rounded-[9px] border border-line bg-ground/60 p-3">
                  <p className="text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
                    Snapshot contains
                  </p>
                  <ul className="mt-1.5 grid gap-1 text-[10.5px] text-muted sm:grid-cols-2">
                    <li>· Itinerary days and stops</li>
                    <li>· Stay name, area and rate</li>
                    <li>· Transport details</li>
                    <li>· Booking titles and references</li>
                    <li>· Checklist and personal events</li>
                    <li>· Visited and skipped marks</li>
                  </ul>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button size="sm" onClick={save}>
                    <RefreshCw size={13} /> Refresh from current trip
                  </Button>
                </div>
              </section>
            ) : (
              <EmptyState
                icon={CloudOff}
                title="No offline copy yet"
                action={
                  <Button size="sm" onClick={save}>
                    Save this trip now
                  </Button>
                }
              >
                Save a copy before a flight, a hill road or a day with patchy
                signal. It stays on this device only.
              </EmptyState>
            )}
          </div>

          <aside className="space-y-3">
            <section className="rounded-[12px] border border-line bg-surface p-4">
              <h2 className="h-panel">
                What stays honest offline
              </h2>
              <ul className="mt-2 space-y-1.5 text-[10.5px] leading-relaxed text-muted">
                <li>· The saved copy shows its age everywhere it is used.</li>
                <li>· Prices are what you last saw, not a live quote.</li>
                <li>· Schedules are plans, not confirmed departures.</li>
                <li>
                  · Weather, nearby places and new searches need a connection.
                </li>
                <li>
                  · Changes made offline are kept on this device and sync later.
                </li>
              </ul>
            </section>

            <section className="rounded-[12px] border border-line bg-forest-deep p-4 text-cream">
              <p className="text-[10px] font-bold tracking-[0.14em] text-cream/60 uppercase">
                Good habit
              </p>
              <p className="mt-1.5 text-[12px] leading-relaxed text-cream/85">
                Save a fresh snapshot the night before you leave, and again
                after you add a booking. The command centre has a shortcut here
                whenever you need the saved copy.
              </p>
              <Button to="/command" variant="soft" size="sm" className="mt-3">
                Back to command centre
              </Button>
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
