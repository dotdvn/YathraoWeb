import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, MapPin, Plus, Ticket, Trash2, UserRound } from "lucide-react";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Badge from "../components/ui/Badge";
import { useTrip } from "../context/TripContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { dateLabel, inr, plural } from "../lib/format";

export default function Trips() {
  const { savedTrips, trip, tripEnd, stopCount, budget, loadTrip, deleteSavedTrip, saveCurrentTrip, newTrip } = useTrip();
  const { user, openAuth } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(null);

  const openSaved = (saved) => {
    loadTrip(saved);
    navigate("/plan");
  };

  const startNew = () => {
    newTrip({ name: "My trip" });
    navigate("/plan");
    toast("A new trip is ready to plan.", "info");
  };

  return (
    <>
      <section className="border-b border-line bg-shell/50">
        <div className="mx-auto max-w-[1560px] px-5 py-9 lg:px-8 lg:py-12">
          <p className="eyebrow mb-2.5">My Trips</p>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="max-w-[22ch] text-[30px] leading-[1.08] font-extrabold tracking-[-0.035em] text-ink sm:text-[38px]">
                Trips you are still thinking about.
              </h1>
              <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-muted">
                {user
                  ? `Signed in as ${user.name}. Saved trips live in your Yatrao account.`
                  : "Plans are saved on this device. No account needed — though one keeps them together when you come back."}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!user && (
                <Button variant="secondary" size="sm" onClick={openAuth}>
                  Sign in
                </Button>
              )}
              <Button size="sm" onClick={startNew}>
                <Plus size={14} /> New trip
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1560px] px-5 py-8 lg:px-8">
        {!user && (
          <div className="mb-6 flex flex-col gap-3 rounded-[10px] border border-line bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <UserRound size={16} className="mt-0.5 text-sage" />
              <p className="text-[12px] leading-relaxed text-muted">
                <span className="font-semibold text-ink">Working locally.</span> Trips you build now stay in this
                browser. Sign in to save them to your account so they follow you to another device.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={openAuth} className="shrink-0">
              Create a local account
            </Button>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[16px] font-bold text-ink">Saved trips</h2>
              <p className="text-[11.5px] text-muted">
                {savedTrips.length} {plural(savedTrips.length, "trip")}
              </p>
            </div>

            <div className="mt-3 space-y-3">
              {savedTrips.length === 0 && (
                <EmptyState
                  icon={Ticket}
                  title="No saved trips yet"
                  action={
                    <Button variant="secondary" size="sm" onClick={() => navigate("/plan")}>
                      Open the planner
                    </Button>
                  }
                >
                  Build an itinerary in the planner, then press <span className="font-semibold">Save trip</span>.
                  It will appear here with its dates, stops and estimated cost.
                </EmptyState>
              )}

              {savedTrips.map((saved) => (
                <article key={saved.id} className="rounded-[12px] border border-line bg-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-[14.5px] font-bold text-ink">{saved.name}</h3>
                      <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                        <span className="flex items-center gap-1">
                          <CalendarDays size={11} />
                          {dateLabel(saved.startDate, { day: "numeric", month: "short" })} –{" "}
                          {dateLabel(saved.endDate || saved.startDate, {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin size={11} /> {saved.destination}
                        </span>
                        <span>
                          {(saved.nightCount != null ? saved.nightCount + 1 : saved.days?.length || 1)}{" "}
                          {plural(saved.nightCount != null ? saved.nightCount + 1 : saved.days?.length || 1, "day")}{" "}
                          ·{" "}
                          {saved.stopCount != null
                            ? saved.stopCount
                            : saved.days?.reduce((sum, day) => sum + day.stops.length, 0) || 0}{" "}
                          stops
                        </span>
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[15px] font-extrabold text-forest">{inr(saved.total || 0)}</p>
                      <p className="text-[10px] text-muted">{inr(saved.perPerson || 0)}/person</p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
                    <p className="text-[10.5px] text-muted">
                      {saved.travellers} {plural(saved.travellers, "traveller")} · saved{" "}
                      {saved.savedAt
                        ? dateLabel(saved.savedAt.slice(0, 10), { day: "numeric", month: "short" })
                        : "recently"}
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
                            onClick={() => setConfirming(saved.id)}
                            className="rounded p-1.5 text-muted transition-colors hover:bg-terra-soft hover:text-[#a4471f]"
                            aria-label={`Delete ${saved.name}`}
                          >
                            <Trash2 size={13} />
                          </button>
                          <Button size="xs" variant="secondary" onClick={() => openSaved(saved)}>
                            Open
                            <ArrowRight size={11} />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-[16px] font-bold text-ink">You were working on</h2>
            <div className="mt-3 overflow-hidden rounded-[12px] border border-line bg-surface">
              <div className="border-b border-line bg-cream/50 px-4 py-3">
                <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">Working draft</p>
                <h3 className="mt-0.5 truncate text-[14.5px] font-bold text-ink">{trip.name}</h3>
              </div>
              <div className="p-4">
                <p className="text-[11.5px] text-muted">
                  {dateLabel(trip.startDate, { day: "numeric", month: "short" })} –{" "}
                  {dateLabel(tripEnd, { day: "numeric", month: "short" })} · {trip.days.length}{" "}
                  {plural(trip.days.length, "day")} · {stopCount} {plural(stopCount, "stop")}
                </p>
                <div className="mt-3 flex items-baseline justify-between border-t border-line pt-3">
                  <p className="text-[11px] text-muted">Estimated</p>
                  <p className="text-[16px] font-extrabold text-forest">{inr(budget.total)}</p>
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  <Button size="sm" to="/plan">
                    Continue planning
                    <ArrowRight size={13} />
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      try {
                        await saveCurrentTrip();
                        toast(`“${trip.name}” saved to My Trips.`);
                      } catch (err) {
                        toast(err.message || "Could not save this trip just now.", "error");
                      }
                    }}
                  >
                    Save this draft
                  </Button>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-[12px] border border-line bg-surface p-4">
              <p className="text-[11.5px] leading-relaxed text-muted">
                Looking for somewhere to stay? The{" "}
                <Link to="/stays" className="font-semibold text-forest hover:underline">
                  accommodation finder
                </Link>{" "}
                shows the full cost of the stay, not just the nightly rate.
              </p>
              <Badge tone="demo" className="mt-3">
                Stored on this device
              </Badge>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
