import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  Bell,
  CalendarDays,
  CheckCircle2,
  Clock,
  Compass,
  IndianRupee,
  ListChecks,
  Map as MapIcon,
  MapPin,
  Navigation,
  Play,
  Share2,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import SmartImage from "../components/ui/SmartImage";
import QuickExpense from "../components/budget/QuickExpense";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import { destinations } from "../data/destinations";
import { buildTripAlerts, fetchTripForecast } from "../lib/alerts";
import {
  dayDate,
  dayIndexById,
  resolveCover,
  selectedRestaurants,
  toMinutes,
  tripDateRange,
  tripProgress,
  upcomingBookings,
} from "../lib/tripIntel";
import { dateLabel, inr, longDate, todayISO } from "../lib/format";
import cx from "../lib/cx";

const SEVERITY_STYLE = {
  critical: { badge: "terra", icon: AlertTriangle, label: "Act now" },
  warning: { badge: "gold", icon: AlertTriangle, label: "Check" },
  info: { badge: "sage", icon: Bell, label: "Note" },
};

const directionsUrl = (stop) => {
  if (stop?.lat == null || stop?.lng == null) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop?.name || "")}`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${stop.lat},${stop.lng}&travelmode=walking`;
};

function StatCard({ icon: Icon, label, value, note, tone = "forest" }) {
  return (
    <div className="rounded-[11px] border border-line bg-surface p-3.5">
      <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.12em] text-muted uppercase">
        <Icon size={12} className={tone === "terra" ? "text-terra" : "text-sage-strong"} />
        {label}
      </div>
      <p className="mt-1.5 text-[17px] leading-tight font-bold tracking-[-0.01em] text-ink">{value}</p>
      {note ? <p className="mt-0.5 truncate text-[10.5px] text-muted">{note}</p> : null}
    </div>
  );
}

export default function CommandCentre() {
  const {
    trip,
    budget,
    updateStop,
  } = useTrip();
  const toast = useToast();
  const navigate = useNavigate();
  const [forecast, setForecast] = useState(null);

  const destination = useMemo(() => {
    const name = String(trip.destination || "").toLowerCase();
    return destinations.find((d) => name.includes(d.name.toLowerCase())) || null;
  }, [trip.destination]);

  const cover = resolveCover(trip, destination);
  const progress = tripProgress(trip);
  const bookings = useMemo(() => upcomingBookings(trip), [trip]);
  const restaurants = useMemo(() => selectedRestaurants(trip), [trip]);

  const alerts = useMemo(() => buildTripAlerts(trip, { forecast }), [trip, forecast]);
  const warnings = alerts.filter((alert) => alert.severity !== "info").slice(0, 3);

  useEffect(() => {
    if (!destination) return undefined;
    let alive = true;
    const controller = new AbortController();
    fetchTripForecast(trip, { signal: controller.signal })
      .then((data) => {
        if (alive) setForecast(data);
      })
      .catch(() => {});
    return () => {
      alive = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [destination?.slug, trip.startDate, trip.endDate]);

  const next = progress.next;
  const nextDayIndex = next?.index ?? progress.activeIndex;
  const nextDate = next?.date || progress.activeDate;
  const planned = budget?.total || 0;
  const cap = Number(trip.budget) || 0;
  const remaining = cap - planned;
  const actual = Object.entries(trip.actualExpenses || {}).reduce(
    (sum, [, value]) => sum + (Number(value) || 0),
    0,
  );

  const empty = !trip.days.some((day) => (day.stops || []).length);

  const markNextVisited = () => {
    if (!next) return;
    updateStop(next.day.id, next.stop.id, { visited: true, skipped: false });
    toast(`${next.stop.name} marked visited.`);
  };

  const openDay = (index) => {
    navigate(`/plan?day=${index}`);
  };

  return (
    <>
      <PageHeader
        eyebrow="Trip command centre"
        title="Everything about this trip,"
        accent="in one place."
        description="Progress, the next stop, what you have booked and what needs attention. Everything below is built from your saved trip — no invented prices or schedules."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Command centre" }]}
        action={
          <>
            <QuickExpense label="Quick expense" />
            <Button to="/plan" variant="secondary" size="sm">
              <CalendarDays size={13} /> Open planner
            </Button>
            <Button to="/companion" size="sm">
              <Compass size={13} /> Today
            </Button>
          </>
        }
      />

      <section className="mx-auto max-w-[1560px] px-5 py-6 lg:px-8">
        {/* Cover band */}
        <div className="relative overflow-hidden rounded-[14px] border border-line bg-forest-deep">
          <div className="absolute inset-0">
            <SmartImage
              src={cover.image}
              alt={destination?.imageAlt || "Trip cover"}
              className="opacity-70"
            />
            <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-forest-deep/92 via-forest-deep/70 to-forest-deep/25" />
          </div>
          <div className="relative flex flex-col gap-5 p-5 sm:p-7 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p className="text-[10px] font-bold tracking-[0.18em] text-cream/65 uppercase">
                {trip.destination || "Destination not set"} · {tripDateRange(trip)}
              </p>
              <h2 className="mt-2 max-w-[22ch] font-serif text-[34px] leading-[0.98] text-cream sm:text-[44px]">
                {cover.title}
              </h2>
              <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-cream/75">
                {cover.subtitle || destination?.blurb || "A trip you are still shaping."}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-cream/12 px-2.5 py-1 text-[10.5px] font-semibold text-cream/90">
                  {trip.travellers} traveller{trip.travellers === 1 ? "" : "s"}
                </span>
                <span className="rounded-full bg-cream/12 px-2.5 py-1 text-[10.5px] font-semibold text-cream/90">
                  {trip.days.length} day{trip.days.length === 1 ? "" : "s"}
                </span>
                <Link
                  to="/cover"
                  className="rounded-full border border-cream/25 px-2.5 py-1 text-[10.5px] font-semibold text-cream transition-colors hover:bg-cream/10"
                >
                  Design the cover
                </Link>
              </div>
            </div>

            <div className="shrink-0 rounded-[11px] border border-cream/20 bg-forest-deep/55 p-3.5 backdrop-blur-sm sm:min-w-[220px]">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[10px] font-bold tracking-[0.14em] text-cream/65 uppercase">Progress</p>
                <p className="text-[12px] font-bold text-cream">{progress.percent}%</p>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-cream/20">
                <div className="h-full rounded-full bg-terra transition-[width] duration-500" style={{ width: `${progress.percent}%` }} />
              </div>
              <p className="mt-2 text-[11px] text-cream/75">
                {progress.visited} of {progress.totalStops} stops marked visited
                {progress.skipped ? ` · ${progress.skipped} skipped` : ""}
              </p>
            </div>
          </div>
        </div>

        {empty ? (
          <div className="mt-6">
            <EmptyState
              icon={Compass}
              title="This trip has no stops yet"
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button to="/plan" size="sm"><Sparkles size={13} /> Generate a plan</Button>
                  <Button to="/variants" variant="secondary" size="sm"><ListChecks size={13} /> Compare variants</Button>
                </div>
              }
            >
              Generate a plan from your dates and budget, or add places yourself in the planner. The command
              centre fills in from there.
            </EmptyState>
          </div>
        ) : null}

        {/* Stat row */}
        <div className="mt-5 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={MapPin}
            label="Next stop"
            value={next?.stop?.name || "Nothing scheduled"}
            note={
              next
                ? `Day ${nextDayIndex + 1} · ${next.stop.time || "time not set"}${nextDate ? ` · ${dateLabel(nextDate)}` : ""}`
                : "Mark a stop visited to move forward"
            }
          />
          <StatCard
            icon={Wallet}
            label="Remaining budget"
            value={cap ? inr(Math.max(0, remaining)) : "No ceiling set"}
            note={cap ? `${inr(planned)} planned of ${inr(cap)}` : `${inr(planned)} planned`}
            tone={remaining < 0 ? "terra" : "forest"}
          />
          <StatCard
            icon={BedDouble}
            label="Staying at"
            value={trip.stay?.name || "No stay selected"}
            note={trip.stay ? `${trip.stay.city || ""}${trip.stay.pricePerNight ? ` · ${inr(trip.stay.pricePerNight)}/night` : ""}` : "Choose a room in Stays"}
          />
          <StatCard
            icon={IndianRupee}
            label="Recorded spend"
            value={inr(actual)}
            note={trip.expenseEntries?.length ? `${trip.expenseEntries.length} entries` : "Add an expense to begin"}
            tone={cap && actual > cap ? "terra" : "forest"}
          />
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.55fr_1fr]">
          {/* Main column */}
          <div className="min-w-0 space-y-5">
            {/* Next up */}
            <section className="rounded-[12px] border border-line bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="eyebrow mb-1">Next up</p>
                  <h2 className="text-[18px] font-bold tracking-[-0.02em] text-ink">
                    {next ? next.stop.name : "Nothing left for today"}
                  </h2>
                </div>
                {nextDate ? (
                  <Badge tone="sage">
                    <Clock size={11} /> {next.stop.time || "Time open"}
                  </Badge>
                ) : null}
              </div>

              {next ? (
                <>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                    {next.stop.address || `${next.day.zoneName || trip.destination || ""}`}
                    {next.stop.duration ? ` · about ${next.stop.duration} min` : ""}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button href={directionsUrl(next.stop)} target="_blank" rel="noreferrer" size="sm">
                      <Navigation size={13} /> Navigate
                    </Button>
                    <Button variant="secondary" size="sm" onClick={markNextVisited}>
                      <CheckCircle2 size={13} /> Mark visited
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openDay(nextDayIndex)}>
                      <CalendarDays size={13} /> Edit day {nextDayIndex + 1}
                    </Button>
                    <Button variant="ghost" size="sm" to={`/playback?day=${nextDayIndex}`}>
                      <Play size={13} /> Play route
                    </Button>
                  </div>
                </>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button variant="secondary" size="sm" to="/plan">Open planner</Button>
                  <Button variant="ghost" size="sm" to="/variants">Try another plan</Button>
                </div>
              )}
            </section>

            {/* Day outline */}
            <section className="rounded-[12px] border border-line bg-surface">
              <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
                <h2 className="text-[13.5px] font-bold text-ink">Daily itinerary</h2>
                <Link to="/plan" className="text-[11px] font-semibold text-forest hover:underline">
                  Edit in planner
                </Link>
              </div>
              <ul className="divide-y divide-line">
                {trip.days.map((day, index) => {
                  const date = dayDate(trip, day, index);
                  const stops = (day.stops || []).filter((stop) => !stop.isRest);
                  const visited = stops.filter((stop) => stop.visited).length;
                  const isToday = date === todayISO();
                  return (
                    <li key={day.id}>
                      <button
                        type="button"
                        onClick={() => openDay(index)}
                        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-cream"
                      >
                        <span
                          className={cx(
                            "flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-[8px] border text-[9px] leading-none font-bold",
                            isToday ? "border-terra/50 bg-terra-soft text-[#8c431e]" : "border-line bg-cream text-muted",
                          )}
                        >
                          <span className="text-[12px]">{index + 1}</span>
                          <span className="mt-0.5 text-[7.5px] tracking-wide uppercase">Day</span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="truncate text-[13px] font-semibold text-ink">
                              {day.zoneName || (date ? longDate(date) : `Day ${index + 1}`)}
                            </span>
                            {isToday ? <Badge tone="terra">Today</Badge> : null}
                          </span>
                          <span className="mt-0.5 block truncate text-[10.5px] text-muted">
                            {stops.length ? `${stops.length} stops · ${visited} visited` : "Free day"}
                            {stops[0]?.time ? ` · from ${stops[0].time}` : ""}
                          </span>
                        </span>
                        <ArrowRight size={14} className="shrink-0 text-line-strong" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Restaurants */}
            <section className="rounded-[12px] border border-line bg-surface p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-bold text-ink">
                  <UtensilsCrossed size={14} className="text-terra" /> Chosen meals
                </h2>
                <Link to="/eat" className="text-[11px] font-semibold text-forest hover:underline">
                  Find food
                </Link>
              </div>
              {restaurants.length ? (
                <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                  {restaurants.slice(0, 6).map((row) => (
                    <li key={row.id} className="rounded-[8px] border border-line bg-cream/60 px-3 py-2">
                      <p className="truncate text-[12px] font-semibold text-ink">{row.name}</p>
                      <p className="mt-0.5 truncate text-[10px] text-muted">
                        {row.meal} · Day {row.day}
                        {row.time ? ` · ${row.time}` : ""}
                        {row.selectedByUser ? " · your pick" : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                  No meals chosen yet. The planner keeps any restaurant you explicitly select when it regenerates.
                </p>
              )}
            </section>
          </div>

          {/* Side column */}
          <div className="min-w-0 space-y-5">
            {/* Attention */}
            <section className="rounded-[12px] border border-line bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 text-[13.5px] font-bold text-ink">
                  <Bell size={14} className="text-gold" /> Needs attention
                </h2>
                <Link to="/alerts" className="text-[11px] font-semibold text-forest hover:underline">
                  All alerts
                </Link>
              </div>
              {warnings.length ? (
                <ul className="mt-3 space-y-2">
                  {warnings.map((alert) => {
                    const style = SEVERITY_STYLE[alert.severity] || SEVERITY_STYLE.info;
                    const Icon = style.icon;
                    return (
                      <li key={alert.id}>
                        <Link
                          to={alert.actionTo || "/alerts"}
                          className="flex gap-2 rounded-[8px] border border-line bg-cream/50 p-2.5 transition-colors hover:border-sage/60"
                        >
                          <Icon size={14} className="mt-0.5 shrink-0 text-terra" />
                          <span className="min-w-0">
                            <span className="block text-[11.5px] font-semibold text-ink">{alert.title}</span>
                            <span className="mt-0.5 block text-[10px] leading-snug text-muted">{alert.detail}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-muted">
                  <CheckCircle2 size={13} className="text-sage-strong" /> Nothing urgent from your current data.
                </p>
              )}
            </section>

            {/* Upcoming bookings */}
            <section className="rounded-[12px] border border-line bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[13.5px] font-bold text-ink">Upcoming bookings</h2>
                <Link to="/vault" className="text-[11px] font-semibold text-forest hover:underline">
                  Vault
                </Link>
              </div>
              {bookings.length ? (
                <ul className="mt-3 space-y-2">
                  {bookings.slice(0, 4).map((row) => (
                    <li key={row.id} className="rounded-[8px] border border-line bg-cream/50 px-3 py-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[11.5px] font-semibold text-ink">{row.label}</p>
                        <span className="shrink-0 text-[10px] text-muted">{dateLabel(row.date)}</span>
                      </div>
                      <p className="mt-0.5 truncate text-[10px] text-muted">
                        {row.type}{row.time ? ` · ${row.time}` : ""}{row.detail ? ` · ${row.detail}` : ""}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                  No dated bookings yet. Add tickets and confirmations in the travel vault.
                </p>
              )}
            </section>

            {/* Quick actions */}
            <section className="rounded-[12px] border border-line bg-surface p-4">
              <h2 className="text-[13.5px] font-bold text-ink">Trip tools</h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {[
                  { to: "/variants", label: "Compare plans", icon: ListChecks },
                  { to: "/calendar", label: "Calendar", icon: CalendarDays },
                  { to: "/checklist", label: "Checklist", icon: CheckCircle2 },
                  { to: "/nearby", label: "Around me", icon: MapPin },
                  { to: "/playback", label: "Route playback", icon: Play },
                  { to: "/alerts", label: "Alerts", icon: Bell },
                  { to: "/cover", label: "Cover designer", icon: Sparkles },
                  { to: "/share", label: "Share trip", icon: Share2 },
                  { to: "/offline", label: "Offline copy", icon: MapIcon },
                ].map((tool) => (
                  <Link
                    key={tool.to}
                    to={tool.to}
                    className="group flex items-center gap-2 rounded-[8px] border border-line bg-cream/50 px-2.5 py-2 text-[11.5px] font-semibold text-ink transition-colors hover:border-sage/60 hover:bg-sage-soft/40"
                  >
                    <tool.icon size={13} className="text-sage-strong" />
                    <span className="min-w-0 flex-1 truncate">{tool.label}</span>
                    <ArrowUpRight size={11} className="text-line-strong transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="rounded-[12px] border border-line bg-forest-deep p-4 text-cream">
              <p className="text-[10px] font-bold tracking-[0.15em] text-cream/60 uppercase">Stay in control</p>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-cream/85">
                Generated plans never delete a place you pinned or a restaurant you chose. Rebuild any time and
                compare the result first.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button to="/variants" variant="soft" size="sm">Compare variants</Button>
                <Button to="/plan" variant="secondary" size="sm">
                  Open planner <ArrowRight size={12} />
                </Button>
              </div>
            </section>
          </div>
        </div>

        <p className="mx-auto mt-6 max-w-3xl text-center text-[10.5px] leading-relaxed text-muted">
          Progress and spending come from what you marked or entered. Weather, where shown, is a live forecast
          with its source and fetch time. Nothing here is a live price, availability or reservation.
        </p>
      </section>
    </>
  );
}
