import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  BellOff,
  Check,
  CheckCircle2,
  CloudSun,
  ExternalLink,
  Info,
  RotateCcw,
  ShieldCheck,
  X,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import { useTrip } from "../context/TripContext";
import { buildTripAlerts, fetchTripForecast } from "../lib/alerts";
import { readStore, writeStore } from "../lib/storage";
import { dateLabel } from "../lib/format";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const READ_KEY = "alertsRead";
const DISMISSED_KEY = "alertsDismissed";

const SEVERITY = {
  critical: {
    badge: "terra",
    label: "Act now",
    icon: AlertTriangle,
    frame: "border-terra/35 bg-terra-soft/45",
    iconClass: "text-terra",
  },
  warning: {
    badge: "neutral",
    label: "Check",
    icon: AlertTriangle,
    frame: "border-[#c9a227]/35 bg-[#fbf4dc]/70",
    iconClass: "text-[#9a7b12]",
  },
  info: {
    badge: "sage",
    label: "Note",
    icon: Info,
    frame: "border-line bg-ground/60",
    iconClass: "text-sage-strong",
  },
};

const relative = (iso) => {
  if (!iso) return "source time unknown";
  const diff = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diff) || diff < 0) return "just now";
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} hr ago`;
  return `${Math.round(hours / 24)} day${hours >= 48 ? "s" : ""} ago`;
};

const FILTERS = [
  { id: "all", label: "Everything" },
  { id: "critical", label: "Act now" },
  { id: "warning", label: "Check" },
  { id: "info", label: "Notes" },
  { id: "unread", label: "Unread" },
];

export default function Alerts() {
  useSeo({
    title: "Trip Alerts and Notices",
    description: "Notices about your trip: opening hours, closures and things that changed while you planned.",
    path: "/alerts",
    private: true,
  });

  const { trip } = useTrip();
  const [forecast, setForecast] = useState(null);
  const [loadingForecast, setLoadingForecast] = useState(true);
  const [read, setRead] = useState(() => readStore(READ_KEY, []));
  const [dismissed, setDismissed] = useState(() => readStore(DISMISSED_KEY, []));
  const [filter, setFilter] = useState("all");
  const [showDismissed, setShowDismissed] = useState(false);

  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    setLoadingForecast(true);
    fetchTripForecast(trip, { signal: controller.signal })
      .then((data) => {
        if (alive) setForecast(data);
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setLoadingForecast(false);
      });
    return () => {
      alive = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trip.destination, trip.startDate, trip.endDate]);

  const alerts = useMemo(() => buildTripAlerts(trip, { forecast }), [trip, forecast]);
  const readSet = useMemo(() => new Set(read), [read]);
  const dismissedSet = useMemo(() => new Set(dismissed), [dismissed]);

  const visible = alerts.filter((alert) => {
    if (showDismissed) return dismissedSet.has(alert.id);
    if (dismissedSet.has(alert.id)) return false;
    if (filter === "unread") return !readSet.has(alert.id);
    if (filter === "all") return true;
    return alert.severity === filter;
  });

  const unreadCount = alerts.filter((alert) => !readSet.has(alert.id) && !dismissedSet.has(alert.id)).length;

  const markAllRead = () => {
    const next = [...new Set([...read, ...alerts.map((alert) => alert.id)])];
    setRead(next);
    writeStore(READ_KEY, next);
  };

  const toggleRead = (id) => {
    const next = readSet.has(id) ? read.filter((row) => row !== id) : [...read, id];
    setRead(next);
    writeStore(READ_KEY, next);
  };

  const dismiss = (id) => {
    const next = [...new Set([...dismissed, id])];
    setDismissed(next);
    writeStore(DISMISSED_KEY, next);
  };

  const restore = (id) => {
    const next = dismissed.filter((row) => row !== id);
    setDismissed(next);
    writeStore(DISMISSED_KEY, next);
  };

  const reset = () => {
    setRead([]);
    setDismissed([]);
    writeStore(READ_KEY, []);
    writeStore(DISMISSED_KEY, []);
  };

  const counts = alerts.reduce(
    (acc, alert) => {
      if (dismissedSet.has(alert.id)) return acc;
      acc[alert.severity] = (acc[alert.severity] || 0) + 1;
      return acc;
    },
    { critical: 0, warning: 0, info: 0 },
  );

  return (
    <>
      <PageHeader
        eyebrow="Alert centre"
        title="What needs your"
        accent="attention."
        description="Every alert is derived from your own trip, verified opening hours or a live forecast that names its source. Nothing is invented and no alert claims live availability."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Command centre", to: "/command" }, { label: "Alerts" }]}
        action={
          <>
            <Button variant="secondary" size="sm" onClick={markAllRead} disabled={!unreadCount}>
              <Check size={13} /> Mark all read
            </Button>
            <Button to="/command" size="sm">
              Command centre <ArrowUpRight size={12} />
            </Button>
          </>
        }
        stats={[
          { label: "Act now", value: counts.critical || 0 },
          { label: "To check", value: counts.warning || 0 },
          { label: "Unread", value: unreadCount },
        ]}
      />

      <section className="mx-auto max-w-[1280px] px-5 py-6 lg:px-8">
        <div className="grid gap-2.5 sm:grid-cols-3">
          {[
            { key: "critical", label: "Act now", icon: AlertTriangle, tone: "text-terra" },
            { key: "warning", label: "Check", icon: AlertTriangle, tone: "text-[#9a7b12]" },
            { key: "info", label: "Notes", icon: Info, tone: "text-sage-strong" },
          ].map((row) => (
            <div key={row.key} className="rounded-[11px] border border-line bg-surface p-3.5">
              <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
                <row.icon size={12} className={row.tone} /> {row.label}
              </p>
              <p className="mt-1.5 text-[22px] leading-none font-bold text-ink">{counts[row.key] || 0}</p>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[11px] border border-line bg-surface px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {FILTERS.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setFilter(entry.id);
                  setShowDismissed(false);
                }}
                aria-pressed={filter === entry.id && !showDismissed}
                className={cx(
                  "inline-flex min-h-11 items-center rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors sm:min-h-0 sm:text-[11px]",
                  filter === entry.id && !showDismissed
                    ? "border-forest bg-forest text-cream"
                    : "border-line bg-ground/60 text-ink hover:border-sage",
                )}
              >
                {entry.label}
                {entry.id === "unread" && unreadCount ? ` (${unreadCount})` : ""}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowDismissed((value) => !value)}
              aria-pressed={showDismissed}
              className={cx(
                "inline-flex min-h-11 items-center rounded-full border px-3 py-1 text-[11.5px] font-semibold transition-colors sm:min-h-0 sm:text-[11px]",
                showDismissed
                  ? "border-forest bg-forest text-cream"
                  : "border-line bg-ground/60 text-ink hover:border-sage",
              )}
            >
              Dismissed ({dismissed.length})
            </button>
          </div>
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-muted transition-colors hover:text-ink"
          >
            <RotateCcw size={11} /> Reset read &amp; dismissed
          </button>
        </div>

        {loadingForecast ? (
          <p className="mt-3 flex items-center gap-1.5 text-[11px] text-muted" role="status">
            <CloudSun size={12} /> Checking the live forecast for {trip.destination || "your destination"}…
          </p>
        ) : forecast?.status === "ready" ? (
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-muted">
            <CloudSun size={12} className="text-sage-strong" />
            Live forecast from {forecast.source}, fetched {relative(forecast.fetchedAt)}.
            <a
              href="https://open-meteo.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-0.5 font-semibold text-forest hover:underline"
            >
              Source <ExternalLink size={10} />
            </a>
          </p>
        ) : (
          <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-muted">
            <CloudSun size={12} /> Weather alerts are unavailable right now, so none are shown. Schedule and booking
            checks still work offline.
          </p>
        )}

        {visible.length ? (
          <ul className="mt-4 space-y-2.5">
            {visible.map((alert) => {
              const style = SEVERITY[alert.severity] || SEVERITY.info;
              const Icon = style.icon;
              const isRead = readSet.has(alert.id);
              return (
                <li
                  key={alert.id}
                  className={cx(
                    "rounded-[11px] border p-3.5 transition-colors sm:p-4",
                    style.frame,
                    !isRead && !showDismissed && "ring-1 ring-forest/10",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-current/10 bg-surface/70">
                      <Icon size={15} className={style.iconClass} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[13.5px] font-bold text-ink">{alert.title}</h2>
                        <Badge tone={style.badge}>{style.label}</Badge>
                        {!isRead ? <span className="h-1.5 w-1.5 rounded-full bg-terra" aria-label="Unread" /> : null}
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-ink/80">{alert.detail}</p>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[10px] text-muted">
                        <ShieldCheck size={11} />
                        <span className="font-semibold text-ink/70">{alert.source?.label}</span>
                        {alert.source?.detail ? <span>· {alert.source.detail}</span> : null}
                        <span>· {relative(alert.source?.updatedAt)}</span>
                        {alert.source?.url ? (
                          <a
                            href={alert.source.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-0.5 font-semibold text-forest hover:underline"
                          >
                            open source <ExternalLink size={9} />
                          </a>
                        ) : null}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        {alert.actionTo ? (
                          <Link
                            to={alert.actionTo}
                            className="inline-flex items-center gap-1 rounded-[6px] bg-forest px-2.5 py-1.5 text-[10.5px] font-semibold text-cream transition-colors hover:bg-forest-deep"
                          >
                            {alert.actionLabel || "Open"} <ArrowUpRight size={10} />
                          </Link>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => toggleRead(alert.id)}
                          className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-surface px-2.5 py-1.5 text-[10.5px] font-semibold text-ink transition-colors hover:border-sage"
                        >
                          {isRead ? <Bell size={10} /> : <Check size={10} />}
                          {isRead ? "Mark unread" : "Mark read"}
                        </button>
                        {showDismissed ? (
                          <button
                            type="button"
                            onClick={() => restore(alert.id)}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-surface px-2.5 py-1.5 text-[10.5px] font-semibold text-ink transition-colors hover:border-sage"
                          >
                            <RotateCcw size={10} /> Restore
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => dismiss(alert.id)}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-line bg-surface px-2.5 py-1.5 text-[10.5px] font-semibold text-muted transition-colors hover:text-ink"
                          >
                            <X size={10} /> Dismiss
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="mt-4">
            <EmptyState
              icon={showDismissed ? BellOff : CheckCircle2}
              title={showDismissed ? "Nothing dismissed" : "Nothing needs attention"}
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button to="/plan" variant="secondary" size="sm">Open planner</Button>
                  <Button to="/command" size="sm">Command centre</Button>
                </div>
              }
            >
              {showDismissed
                ? "Alerts you dismiss appear here so you can bring them back."
                : "Schedule clashes, verified closures, budget pressure, departures and live weather advisories will appear here as soon as your trip produces one."}
            </EmptyState>
          </div>
        )}

        <p className="mt-5 rounded-[10px] border border-line bg-ground/60 px-3.5 py-3 text-[10.5px] leading-relaxed text-muted">
          Alerts are advisory. Opening hours are only used when a curated record is marked verified; unverified
          hours never become a closure warning. Read and dismissed state is stored on this device
          {trip.startDate ? ` for the trip starting ${dateLabel(trip.startDate)}` : ""}.
        </p>
      </section>
    </>
  );
}
