import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  CalendarPlus,
  Cloud,
  CloudOff,
  Download,
  HardDrive,
  Loader2,
  MapPin,
  Plus,
  Ticket,
  Trash2,
  UtensilsCrossed,
  UserRound,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Badge from "../components/ui/Badge";
import CloudSaveDialog from "../components/trips/CloudSaveDialog";
import { useTrip } from "../context/TripContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { dateLabel, inr, plural, todayISO } from "../lib/format";
import { destinations } from "../data/destinations";
import { readStore, writeStore } from "../lib/storage";

const imageFor = (name = "") =>
  destinations.find((destination) => name.toLowerCase().includes(destination.name.toLowerCase()))?.image ||
  null;

const statusOf = (saved) => {
  const today = todayISO();
  const start = saved.startDate || today;
  const end = saved.endDate || start;
  if (end < today) return "completed";
  if (start <= today && today <= end) return "ongoing";
  return "upcoming";
};

const dayCount = (saved) =>
  saved.nightCount != null ? saved.nightCount + 1 : saved.days?.length || 1;

const progressOf = (saved) => {
  const status = statusOf(saved);
  if (status === "completed") return 100;
  if (status === "upcoming") return 0;
  const total = Math.max(1, dayCount(saved));
  const elapsed = Math.max(1, Math.ceil((new Date(todayISO()) - new Date(saved.startDate)) / 86400000) + 1);
  return Math.min(100, Math.round((elapsed / total) * 100));
};

const GROUPS = [
  { id: "ongoing", label: "Happening now", tone: "forest" },
  { id: "upcoming", label: "Coming up", tone: "sage" },
  { id: "completed", label: "Already travelled", tone: "neutral" },
];

export default function Trips() {
  const {
    savedTrips,
    localTrips,
    trip,
    tripEnd,
    stopCount,
    budget,
    loadTrip,
    deleteSavedTrip,
    saveCurrentTrip,
    newTrip,
    sync,
  } = useTrip();
  const { user, openAuth } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(null);
  const [cloudOpen, setCloudOpen] = useState(false);
  const [exporting, setExporting] = useState(null);
  const [savedDestinations, setSavedDestinations] = useState(() => readStore("savedDestinations", []));
  const [savedFood, setSavedFood] = useState(() => readStore("savedFood", []));
  const [savedStays, setSavedStays] = useState(() => readStore("savedStays", []));

  const localCount = localTrips.length;
  const guest = !user;

  const grouped = useMemo(() => {
    const groups = { ongoing: [], upcoming: [], completed: [] };
    for (const saved of savedTrips) groups[statusOf(saved)].push(saved);
    groups.ongoing.sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""));
    groups.upcoming.sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""));
    groups.completed.sort((a, b) => (b.endDate || "").localeCompare(a.endDate || ""));
    return groups;
  }, [savedTrips]);

  const savedPlaces = savedDestinations
    .map((slug) => destinations.find((destination) => destination.slug === slug))
    .filter(Boolean);

  const openSaved = (saved) => {
    loadTrip(saved);
    navigate("/plan");
  };

  const exportSaved = async (saved) => {
    setExporting(saved.id);
    try {
      await loadTrip(saved);
      navigate(`/plan/print/${encodeURIComponent(saved.id)}`);
    } catch (err) {
      toast(err.message || "Could not open the itinerary for printing.", "error");
    } finally {
      setExporting(null);
    }
  };

  const lastSynced = sync.lastSyncedAt
    ? new Date(sync.lastSyncedAt).toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  const startNew = () => navigate("/start");

  const removeDestination = (slug) => {
    const next = savedDestinations.filter((item) => item !== slug);
    setSavedDestinations(next);
    writeStore("savedDestinations", next);
    toast("Destination removed from saved places.", "info");
  };

  const removeFood = (id) => {
    const next = savedFood.filter((item) => item.id !== id);
    setSavedFood(next);
    writeStore("savedFood", next);
  };

  const removeStay = (id) => {
    const next = savedStays.filter((item) => item.id !== id);
    setSavedStays(next);
    writeStore("savedStays", next);
  };

  return (
    <>
      <PageHeader
        eyebrow="My trips"
        title="Everything you have"
        accent="planned so far"
        description="Upcoming, happening now and already travelled — plus the places you saved while browsing. One place, no separate wishlist app."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "My trips" }]}
        action={
          <div className="flex items-center gap-2">
            {guest ? (
              <Button variant="secondary" size="sm" onClick={() => setCloudOpen(true)}>
                <Cloud size={13} /> Save to cloud
              </Button>
            ) : null}
            <Button size="sm" onClick={startNew}>
              <Plus size={13} /> New trip
            </Button>
          </div>
        }
      />

      <section className="mx-auto max-w-[1560px] px-5 py-7 lg:px-8">
        {guest ? (
          <div className="mb-5 flex flex-col gap-3 rounded-[10px] border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2.5 text-[12px] leading-relaxed text-muted">
              <HardDrive size={15} className="mt-0.5 shrink-0 text-sage-strong" />
              <span>
                <span className="font-semibold text-ink">Guest mode · saved on this device only.</span>{" "}
                Your itineraries, hotels, restaurants, notes and expenses are stored in this browser.
                They will not sync to another device, and clearing browser data or using private
                browsing will erase them.{" "}
                <button
                  type="button"
                  onClick={() => setCloudOpen(true)}
                  className="font-semibold text-forest underline decoration-line-strong underline-offset-4 hover:decoration-forest"
                >
                  Keep them with an account
                </button>
                .
              </span>
            </p>
            <Button variant="secondary" size="sm" onClick={openAuth} className="shrink-0">
              <UserRound size={13} /> Sign in
            </Button>
          </div>
        ) : (
          <div className="mb-5 flex flex-col gap-3 rounded-[10px] border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2.5 text-[12px] leading-relaxed text-muted">
              <Cloud size={15} className="mt-0.5 shrink-0 text-sage-strong" />
              <span>
                <span className="font-semibold text-ink">
                  Synced to your account{lastSynced ? ` · last saved ${lastSynced}` : ""}.
                </span>{" "}
                {localCount
                  ? `${localCount} ${plural(localCount, "trip")} still live only on this device.`
                  : "Everything on this device is already in your account."}
              </span>
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setCloudOpen(true)}
              className="shrink-0"
            >
              <CloudOff size={13} /> {localCount ? "Import device trips" : "Cloud options"}
            </Button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.55fr_0.75fr]">
          <div className="space-y-7">
            {GROUPS.map((group) => {
              const rows = grouped[group.id];
              if (group.id === "completed" && !rows.length) return null;
              return (
                <section key={group.id}>
                  <div className="flex items-baseline justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2 className="font-display text-[20px] leading-none text-ink">{group.label}</h2>
                      <Badge tone={group.tone}>{rows.length}</Badge>
                    </div>
                    {group.id === "upcoming" ? (
                      <Link to="/explore" className="text-[10.5px] font-semibold text-forest hover:underline">
                        Find somewhere new
                      </Link>
                    ) : null}
                  </div>

                  {!rows.length ? (
                    <div className="mt-2 rounded-[10px] border border-dashed border-line-strong bg-shell/50 px-4 py-5 text-[11.5px] text-muted">
                      {group.id === "ongoing"
                        ? "Nothing is running today. Your next trip will appear here on its start date."
                        : group.id === "upcoming"
                          ? "No upcoming trips. Start with dates and Yathrao will draft the first plan."
                          : "Completed trips will be archived here."}
                    </div>
                  ) : (
                    <ul className="mt-2.5 space-y-3">
                      {rows.map((saved) => {
                        const status = statusOf(saved);
                        const progress = progressOf(saved);
                        const image = saved.cover?.image || imageFor(saved.destination);
                        const title = saved.cover?.title || saved.name;
                        return (
                          <li
                            key={saved.id}
                            className="group surface overflow-hidden transition-[border-color,box-shadow] duration-300 hover:border-sage/60 hover:shadow-soft"
                          >
                            <div className="grid sm:grid-cols-[190px_1fr]">
                              <div className="relative h-36 overflow-hidden bg-shell sm:h-full">
                                {image ? (
                                  <img
                                    src={image}
                                    alt=""
                                    loading="lazy"
                                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                                  />
                                ) : (
                                  <div className="flex h-full items-center justify-center text-muted">
                                    <MapPin size={20} />
                                  </div>
                                )}
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-0 bg-gradient-to-t from-forest-deep/50 via-transparent to-transparent"
                                />
                                <span className="absolute top-2.5 left-2.5">
                                  <Badge tone={status === "ongoing" ? "forest" : "neutral"}>
                                    {status === "ongoing" ? "Now" : status === "upcoming" ? "Upcoming" : "Travelled"}
                                  </Badge>
                                </span>
                                <span className="absolute bottom-2.5 left-2.5 font-display text-[13px] text-cream/90 italic">
                                  {dayCount(saved)} days
                                </span>
                              </div>
                              <div className="p-4 sm:p-5">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="geo-label text-[9px]">{saved.destination}</p>
                                    <h3 className="mt-1 truncate font-display text-[22px] leading-tight text-ink">
                                      {title}
                                    </h3>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-[15px] font-extrabold text-forest">{inr(saved.total || 0)}</p>
                                    <p className="text-[10px] text-muted">{inr(saved.perPerson || 0)}/person</p>
                                  </div>
                                </div>

                                <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2.5 text-[10.5px] text-muted">
                                  <span className="inline-flex items-center gap-1">
                                    <CalendarDays size={10} />
                                    {dateLabel(saved.startDate, { day: "numeric", month: "short" })} –{" "}
                                    {dateLabel(saved.endDate || saved.startDate, {
                                      day: "numeric",
                                      month: "short",
                                      year: "numeric",
                                    })}
                                  </span>
                                                                      <span>{saved.travellers} {plural(saved.travellers, "traveller")}</span>
                                  <span>{saved.stopCount ?? 0} stops</span>
                                </p>

                                <div className="mt-2.5">
                                  <div className="flex items-center justify-between text-[9.5px] text-muted">
                                    <span>Trip progress</span>
                                    <span>{progress}%</span>
                                  </div>
                                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-shell">
                                    <div
                                      className="h-full rounded-full bg-forest transition-[width] duration-500"
                                      style={{ width: `${progress}%` }}
                                    />
                                  </div>
                                </div>

                                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                                  <p className="text-[10px] text-muted">
                                    Saved {saved.savedAt ? dateLabel(saved.savedAt.slice(0, 10), { day: "numeric", month: "short" }) : "recently"}
                                  </p>
                                  <div className="flex items-center gap-2">
                                    {confirming === saved.id ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            deleteSavedTrip(saved.id);
                                            setConfirming(null);
                                            toast("Trip deleted.", "info");
                                          }}
                                          className="text-[11px] font-semibold text-[#a4471f] hover:underline"
                                        >
                                          Confirm delete
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirming(null)}
                                          className="text-[11px] font-semibold text-muted hover:underline"
                                        >
                                          Cancel
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => exportSaved(saved)}
                                          aria-label={`Export ${saved.name} as PDF`}
                                          title="Print or save as PDF"
                                          disabled={exporting === saved.id}
                                          className="rounded p-1.5 text-muted transition-colors hover:bg-sage-soft hover:text-forest disabled:opacity-60"
                                        >
                                          {exporting === saved.id ? (
                                            <Loader2 size={13} className="animate-spin" />
                                          ) : (
                                            <Download size={13} />
                                          )}
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setConfirming(saved.id)}
                                          aria-label={`Delete ${saved.name}`}
                                          className="rounded p-1.5 text-muted transition-colors hover:bg-terra-soft hover:text-[#a4471f]"
                                        >
                                          <Trash2 size={13} />
                                        </button>
                                        <Button size="xs" variant="secondary" onClick={() => openSaved(saved)}>
                                          Open <ArrowRight size={11} />
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>

          <aside className="space-y-4">
            <section className="surface overflow-hidden">
              <div className="border-b border-line bg-ground/50 px-4 py-3">
                <p className="eyebrow">Working draft</p>
                <h2 className="mt-1 truncate font-display text-[20px] leading-tight text-ink">{trip.name}</h2>
              </div>
              <div className="p-4">
                <p className="text-[11.5px] text-muted">
                  {dateLabel(trip.startDate, { day: "numeric", month: "short" })} –{" "}
                  {dateLabel(tripEnd, { day: "numeric", month: "short" })} · {trip.days.length}{" "}
                  {plural(trip.days.length, "day")} · {stopCount} {plural(stopCount, "stop")}
                </p>
                <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
                  <p className="text-[11px] text-muted">Planned</p>
                  <p className="text-[16px] font-extrabold text-forest">{inr(budget.total)}</p>
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  <Button size="sm" to="/plan">
                    Continue planning <ArrowRight size={13} />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      try {
                        await saveCurrentTrip();
                        toast(`“${trip.name}” saved to My Trips.`);
                      } catch (error) {
                        toast(error.message || "Could not save this trip just now.", "error");
                      }
                    }}
                  >
                    Save this draft
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { newTrip({ name: "My trip" }); navigate("/plan"); }}>
                    Start a fresh draft
                  </Button>
                </div>
              </div>
            </section>

            <section className="surface p-4">
              <div className="flex items-center justify-between">
                <h2 className="h-panel flex items-center gap-1.5">
                  <MapPin size={13} className="text-sage-strong" /> Saved destinations
                </h2>
                <Badge tone="neutral">{savedPlaces.length}</Badge>
              </div>
              {savedPlaces.length ? (
                <ul className="mt-2 space-y-1.5">
                  {savedPlaces.map((destination) => (
                    <li key={destination.slug} className="flex items-center justify-between gap-2 border-t border-line pt-1.5 first:border-0 first:pt-0">
                      <Link to={`/explore/${destination.slug}`} className="truncate text-[11.5px] font-semibold text-forest hover:underline">
                        {destination.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeDestination(destination.slug)}
                        className="text-muted hover:text-[#a4471f]"
                        aria-label={`Remove ${destination.name}`}
                      >
                        <Trash2 size={11} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                  Save a destination while exploring and it waits here.
                </p>
              )}
            </section>

            <section className="surface p-4">
              <div className="flex items-center justify-between">
                <h2 className="h-panel flex items-center gap-1.5">
                  <UtensilsCrossed size={13} className="text-sage-strong" /> Saved food
                </h2>
                <Badge tone="neutral">{savedFood.length}</Badge>
              </div>
              {savedFood.length ? (
                <ul className="mt-2 space-y-1.5">
                  {savedFood.slice(0, 8).map((place) => (
                    <li key={place.id} className="flex items-center justify-between gap-2 border-t border-line pt-1.5 first:border-0 first:pt-0">
                      <span className="min-w-0">
                        <span className="block truncate text-[11.5px] font-semibold text-ink">{place.name}</span>
                        <span className="text-[10px] text-muted">{place.destination}</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFood(place.id)}
                        className="text-muted hover:text-[#a4471f]"
                        aria-label={`Remove ${place.name}`}
                      >
                        <Trash2 size={11} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                  Save cafés and restaurants while browsing food.
                </p>
              )}
              <Button to="/eat" variant="ghost" size="xs" className="mt-2">
                Browse food <ArrowRight size={11} />
              </Button>
            </section>

            <section className="surface p-4">
              <div className="flex items-center justify-between">
                <h2 className="h-panel flex items-center gap-1.5">
                  <BedDouble size={13} className="text-sage-strong" /> Shortlisted stays
                </h2>
                <Badge tone="neutral">{savedStays.length}</Badge>
              </div>
              {savedStays.length ? (
                <ul className="mt-2 space-y-1.5">
                  {savedStays.slice(0, 6).map((stay) => (
                    <li key={stay.id} className="flex items-center justify-between gap-2 border-t border-line pt-1.5 first:border-0 first:pt-0">
                      <span className="min-w-0">
                        <span className="block truncate text-[11.5px] font-semibold text-ink">{stay.name}</span>
                        <span className="text-[10px] text-muted">
                          {stay.city || stay.location || "—"}
                          {stay.pricePerNight ? ` · ${inr(stay.pricePerNight)}` : ""}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => removeStay(stay.id)}
                        className="text-muted hover:text-[#a4471f]"
                        aria-label={`Remove ${stay.name}`}
                      >
                        <Trash2 size={11} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                  Shortlist properties in the stay finder to compare them later.
                </p>
              )}
              <Button to="/stays" variant="ghost" size="xs" className="mt-2">
                Find a stay <ArrowRight size={11} />
              </Button>
            </section>

            {guest ? (
              <section className="rounded-[10px] border border-line bg-sage-soft/40 p-4">
                <p className="text-[11.5px] leading-relaxed text-[#3f5748]">
                  <span className="font-semibold">Device-only notice.</span> Everything here lives in
                  this browser. It may not sync, and clearing browser data will erase it. Saved
                  destinations, food and stays are never uploaded, even after you sign in.
                </p>
                <Button variant="secondary" size="xs" className="mt-2.5" onClick={() => setCloudOpen(true)}>
                  <Cloud size={12} /> Keep with an account
                </Button>
              </section>
            ) : null}
          </aside>
        </div>

        {!savedTrips.length ? (
          <div className="mt-6">
            <EmptyState
              icon={Ticket}
              title={guest ? "No trips saved on this device yet" : "No cloud trips yet"}
              action={
                <Button size="sm" onClick={startNew}>
                  <CalendarPlus size={13} /> Create a trip
                </Button>
              }
            >
              {guest
                ? "Build an itinerary, then press Save trip in the planner. It stays in this browser with its dates, stops and planned cost — no account needed."
                : localCount
                  ? "Save a new trip, or import the ones still stored on this device so they sync across devices."
                  : "Build an itinerary, then press Save trip in the planner. It will sync to your account automatically."}
            </EmptyState>
            {!guest && localCount ? (
              <div className="mt-3 flex justify-center">
                <Button variant="secondary" size="sm" onClick={() => setCloudOpen(true)}>
                  <CloudOff size={13} /> Import {localCount} device {plural(localCount, "trip")}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </section>

      <CloudSaveDialog open={cloudOpen} onClose={() => setCloudOpen(false)} />
    </>
  );
}
