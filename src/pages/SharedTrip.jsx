import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BedDouble,
  BusFront,
  CalendarDays,
  Clock,
  MapPin,
  Route as RouteIcon,
  UtensilsCrossed,
} from "lucide-react";
import Logo from "../components/brand/Logo";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";
import Skeleton from "../components/ui/Skeleton";
import SmartImage from "../components/ui/SmartImage";
import { loadSharedTrip } from "../lib/share";
import { dateLabel, duration, longDate, plural } from "../lib/format";
import { useSeo } from "../lib/seo";
import { blockDuration, blockEndLabel, blockType, isTravelType } from "../lib/itineraryBlocks";

const stopsFor = (day) => (day.stops || []).filter((stop) => stop.name);
const blocksFor = (day) => (day.blocks || []).filter(Boolean);
const plannedCount = (day) => {
  const blocks = blocksFor(day);
  if (blocks.length) return blocks.filter((block) => !isTravelType(block.type)).length;
  return stopsFor(day).length;
};

export default function SharedTrip() {
  useSeo({
    title: "Shared itinerary",
    description: "An itinerary someone shared with you. Check the link owner if the page does not open.",
    private: true,
    path: "/s/share",
  });

  const { token } = useParams();
  const [state, setState] = useState({ status: "loading", data: null, error: "" });

  useEffect(() => {
    let alive = true;
    loadSharedTrip(token)
      .then((data) => {
        if (!alive) return;
        if (!data?.snapshot) setState({ status: "missing", data: null, error: "" });
        else setState({ status: "ready", data, error: "" });
      })
      .catch((error) => {
        if (alive) setState({ status: "error", data: null, error: error.message || "Could not load this link." });
      });
    return () => {
      alive = false;
    };
  }, [token]);

  const snapshot = state.data?.snapshot;
  const totalStops = useMemo(
    () => (snapshot?.days || []).reduce((sum, day) => sum + plannedCount(day), 0),
    [snapshot],
  );

  return (
    <div className="min-h-screen bg-ground">
      <header className="border-b border-line bg-ground/90">
        <div className="mx-auto flex h-[64px] max-w-[1100px] items-center justify-between gap-4 px-5">
          <Link to="/" aria-label="Yathrao home"><Logo /></Link>
          <Badge tone="sage">Read-only trip</Badge>
        </div>
      </header>

      {state.status === "loading" ? (
        <div className="mx-auto max-w-[1000px] space-y-3 px-5 py-10">
          <Skeleton className="h-[240px] rounded-[14px]" />
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-[120px] rounded-[10px]" />
          <Skeleton className="h-[120px] rounded-[10px]" />
        </div>
      ) : state.status === "missing" ? (
        <div className="mx-auto max-w-lg px-5 py-20 text-center">
          <AlertCircle size={26} className="mx-auto text-terra" />
          <h1 className="mt-3 font-display text-[30px] text-ink">This link has been revoked</h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted">
            The traveller removed this shared trip, or the link is incorrect. Nothing about the trip is stored at
            this address any more.
          </p>
          <Button to="/" size="sm" className="mt-4"><ArrowLeft size={13} /> Go to Yathrao</Button>
        </div>
      ) : state.status === "error" ? (
        <div className="mx-auto max-w-lg px-5 py-20 text-center">
          <AlertCircle size={26} className="mx-auto text-terra" />
          <h1 className="mt-3 font-display text-[28px] text-ink">The link could not be opened</h1>
          <p className="mt-2 text-[13px] text-muted">{state.error}</p>
          <Button variant="secondary" size="sm" className="mt-4" onClick={() => window.location.reload()}>Try again</Button>
        </div>
      ) : (
        <main className="mx-auto max-w-[1000px] px-5 py-6 sm:py-8">
          <div className="relative overflow-hidden rounded-[14px] border border-line bg-forest-deep">
            {snapshot.cover?.image ? (
              <div className="absolute inset-0">
                <SmartImage src={snapshot.cover.image} alt="" className="opacity-75" />
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-forest-deep via-forest-deep/65 to-forest-deep/20" />
              </div>
            ) : null}
            <div className="relative p-5 sm:p-8">
              <p className="text-[10px] font-bold tracking-[0.18em] text-cream/65 uppercase">
                {snapshot.destination || "A trip"} {snapshot.startDate ? `· ${dateLabel(snapshot.startDate)} – ${dateLabel(snapshot.endDate)}` : ""}
              </p>
              <h1 className="mt-2 max-w-[24ch] font-display text-[34px] leading-[1.02] text-cream sm:text-[46px]">
                {snapshot.cover?.title || snapshot.name}
              </h1>
              {snapshot.cover?.subtitle ? (
                <p className="mt-2 max-w-lg text-[12.5px] leading-relaxed text-cream/75">{snapshot.cover.subtitle}</p>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2 text-[10.5px] font-semibold text-cream/90">
                <span className="rounded-full bg-ground/12 px-2.5 py-1">{snapshot.days.length} days</span>
                <span className="rounded-full bg-ground/12 px-2.5 py-1">{totalStops} stops</span>
                <span className="rounded-full bg-ground/12 px-2.5 py-1">
                  {snapshot.travellers} traveller{snapshot.travellers === 1 ? "" : "s"}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
            <div className="space-y-3">
              {snapshot.days.map((day, index) => {
                const stops = stopsFor(day);
                const blocks = blocksFor(day);
                const count = plannedCount(day);
                return (
                  <section key={`${day.date}-${index}`} className="overflow-hidden rounded-[12px] border border-line bg-surface">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-ground/50 px-4 py-2.5">
                      <div>
                        <p className="text-[10px] font-bold tracking-[0.1em] text-muted uppercase">Day {index + 1}</p>
                        <h2 className="text-[13.5px] font-bold text-ink">
                          {day.zoneName || (day.date ? longDate(day.date) : `Day ${index + 1}`)}
                        </h2>
                      </div>
                      <span className="text-[10.5px] text-muted">
                        {day.date ? dateLabel(day.date) : "Date not set"} · {count} {plural(count, "stop")}
                      </span>
                    </div>
                    {blocks.length ? (
                      <ol className="divide-y divide-line">
                        {blocks.map((block, blockIndex) => {
                          const type = blockType(block.type);
                          const travel = isTravelType(block.type);
                          const mins = blockDuration(block);
                          const end = blockEndLabel(block);
                          const route = block.from || block.to ? `${block.from || "Start"} → ${block.to || "Destination"}` : "";
                          return (
                            <li key={`${block.title || type.label}-${blockIndex}`} className="flex items-start gap-3 px-4 py-2.5">
                              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-ground text-[9.5px] font-bold text-muted">
                                {blockIndex + 1}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                  <span className={`text-[12.5px] font-semibold ${travel ? "text-muted" : "text-ink"}`}>
                                    {block.title || type.label}
                                  </span>
                                  <span className="flex shrink-0 items-center gap-1 text-[10px] text-muted">
                                    <Clock size={10} />
                                    {block.start ? `${block.start}${end ? `–${end}` : ""}` : "Time open"}
                                    {mins ? ` · ${duration(mins)}` : ""}
                                  </span>
                                </span>
                                {travel ? (
                                  <span className="mt-0.5 block text-[10px] leading-snug text-muted">
                                    {type.label}
                                    {route ? ` · ${route}` : ""}
                                  </span>
                                ) : block.location ? (
                                  <span className="mt-0.5 block text-[10px] leading-snug text-muted">{block.location}</span>
                                ) : null}
                              </span>
                            </li>
                          );
                        })}
                      </ol>
                    ) : stops.length ? (
                      <ol className="divide-y divide-line">
                        {stops.map((stop, stopIndex) => (
                          <li key={`${stop.name}-${stopIndex}`} className="flex items-start gap-3 px-4 py-2.5">
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line bg-ground text-[9.5px] font-bold text-muted">
                              {stopIndex + 1}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
                                <span className="text-[12.5px] font-semibold text-ink">
                                  {stop.isMeal ? <UtensilsCrossed size={11} className="mr-1 inline text-terra" /> : null}
                                  {stop.name}
                                </span>
                                <span className="flex shrink-0 items-center gap-1 text-[10px] text-muted">
                                  <Clock size={10} /> {stop.time || "Time open"}
                                  {stop.duration ? ` · ${stop.duration} min` : ""}
                                </span>
                              </span>
                              {stop.address ? <span className="mt-0.5 block text-[10px] leading-snug text-muted">{stop.address}</span> : null}
                              {stop.mealType ? <span className="mt-0.5 block text-[9.5px] font-semibold tracking-wide text-sage-strong uppercase">{stop.mealType}</span> : null}
                            </span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="px-4 py-3 text-[11px] text-muted">A free day.</p>
                    )}
                  </section>
                );
              })}
            </div>

            <aside className="space-y-3">
              {snapshot.stay?.name ? (
                <section className="rounded-[11px] border border-line bg-surface p-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
                    <BedDouble size={12} /> Staying at
                  </p>
                  <p className="mt-1.5 text-[13.5px] font-bold text-ink">{snapshot.stay.name}</p>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {[snapshot.stay.location, snapshot.stay.city].filter(Boolean).join(" · ") || "Area not published"}
                  </p>
                  <p className="mt-1.5 text-[9.5px] text-muted">Rate and booking reference are not shared.</p>
                </section>
              ) : null}

              {snapshot.transport?.operator ? (
                <section className="rounded-[11px] border border-line bg-surface p-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
                    <BusFront size={12} /> Getting there
                  </p>
                  <p className="mt-1.5 text-[12.5px] font-semibold text-ink">
                    {snapshot.transport.operator}
                    {snapshot.transport.service ? ` · ${snapshot.transport.service}` : ""}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    {snapshot.transport.depart ? `Departs ${snapshot.transport.depart}` : "Departure not shared"}
                    {snapshot.transport.arrive ? ` · arrives ${snapshot.transport.arrive}` : ""}
                  </p>
                </section>
              ) : null}

              <section className="rounded-[11px] border border-line bg-ground/60 p-4">
                <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
                  <MapPin size={12} /> About this link
                </p>
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
                  This is a read-only snapshot shared by the traveller. It excludes documents, booking references,
                  notes, expenses and personal events.
                </p>
                <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted">
                  <RouteIcon size={10} /> Times are plans, not live schedules.
                </p>
              </section>

              <Button to="/" variant="secondary" size="sm" className="w-full">
                <CalendarDays size={12} /> Plan your own trip
              </Button>
            </aside>
          </div>
        </main>
      )}
    </div>
  );
}
