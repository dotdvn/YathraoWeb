import { useEffect, useMemo } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { useTrip } from "../context/TripContext";
import { destinations } from "../data/destinations";
import { addDays, dateLabel, duration, inr, longDate, plural } from "../lib/format";
import { budgetCategories } from "../data/budget";
import { useSeo } from "../lib/seo";
import {
  blockDuration,
  blockEndLabel,
  blockType,
  dayPlanSummary,
  isTravelType,
} from "../lib/itineraryBlocks";

/**
 * A designed, print-first itinerary. The browser's own "Save as PDF" produces
 * the document — no rendering service, no new dependency. Everything printed
 * here comes from the traveller's own trip: no invented bookings or prices.
 */
function RouteSketch({ stops, height = 132 }) {
  const points = stops.filter(
    (stop) => stop.lat != null && stop.lng != null && Number.isFinite(Number(stop.lat)),
  );
  if (points.length < 2) return null;
  const lats = points.map((p) => Number(p.lat));
  const lngs = points.map((p) => Number(p.lng));
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  const spanLat = Math.max(0.0001, maxLat - minLat);
  const spanLng = Math.max(0.0001, maxLng - minLng);
  const pad = 8;
  const coords = points.map((point) => ({
    x: pad + ((Number(point.lng) - minLng) / spanLng) * (100 - pad * 2),
    y: pad + ((maxLat - Number(point.lat)) / spanLat) * (60 - pad * 2),
    name: point.name,
  }));

  return (
    <svg
      viewBox="0 0 100 60"
      width="100%"
      height={height}
      role="img"
      aria-label={`Route sketch: ${points.map((point) => point.name).join(" to ")}`}
      style={{ display: "block" }}
    >
      <polyline
        points={coords.map((c) => `${c.x},${c.y}`).join(" ")}
        fill="none"
        stroke="#244c3b"
        strokeWidth="0.8"
        strokeDasharray="2 2"
      />
      {coords.map((c, index) => (
        <g key={`${c.name}-${index}`}>
          <circle cx={c.x} cy={c.y} r="2.6" fill="#244c3b" />
          <text
            x={c.x}
            y={c.y + 1}
            textAnchor="middle"
            fontSize="2.4"
            fontWeight="700"
            fill="#fffefa"
          >
            {index + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}

export default function ItineraryPrint() {
  // A print view of the traveller's own trip. Private, never indexed.
  useSeo({
    title: "Itinerary",
    description:
      "A print-friendly itinerary of the trip, day by day, with times, stops, stay and expenses.",
    path: "/plan/print",
    private: true,
  });

  const { trip, budget, tripEnd, savedTrips, loadTrip } = useTrip();
  const { tripId } = useParams();

  // Direct links (e.g. from a trip card) load that itinerary first.
  useEffect(() => {
    if (!tripId || tripId === trip.id) return;
    const saved = savedTrips.find((item) => item.id === tripId);
    if (saved) loadTrip(saved).catch(() => {});
    // savedTrips can arrive after mount for a signed-in traveller.
  }, [tripId, savedTrips, trip.id, loadTrip]);

  const destination = destinations.find((item) =>
    (trip.destination || "").toLowerCase().includes(item.name.toLowerCase()),
  );
  const coverImage = trip.cover?.image || destination?.image || "/images/hero.jpg";

  const totals = useMemo(() => {
    const summaries = trip.days.map(dayPlanSummary);
    return {
      stops: summaries.reduce((sum, day) => sum + day.stops, 0),
      fees: summaries.reduce((sum, day) => sum + day.fees, 0),
      mins: summaries.reduce((sum, day) => sum + day.mins, 0),
    };
  }, [trip.days]);

  useEffect(() => {
    const previous = document.title;
    document.title = `${trip.name} — itinerary`;
    return () => {
      document.title = previous;
    };
  }, [trip.name]);

  return (
    <div className="min-h-screen bg-shell print:bg-white">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 py-2.5 backdrop-blur">
        <Link to="/plan" className="flex items-center gap-1.5 text-[12px] font-semibold text-forest">
          <ArrowLeft size={14} /> Back to the planner
        </Link>
        <div className="flex items-center gap-3">
          <p className="hidden text-[11px] text-muted sm:block">
            Choose “Save as PDF” in the print dialog.
          </p>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-2 rounded-full bg-forest px-4 py-2 text-[12px] font-bold text-cream transition-colors hover:bg-forest-deep"
          >
            <Printer size={14} /> Print or save as PDF
          </button>
        </div>
      </div>

      <article className="mx-auto max-w-[210mm] bg-surface px-6 py-8 text-ink shadow-soft sm:px-10 print:max-w-none print:px-0 print:py-0 print:shadow-none">
        {/* Cover */}
        <header className="relative overflow-hidden rounded-[12px] border border-line print:rounded-none">
          <img
            src={coverImage}
            alt={destination?.imageAlt || `${trip.destination || "Trip"} cover photograph`}
            className="h-[240px] w-full object-cover sm:h-[300px] print:h-[210px]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#12281e]/85 via-[#12281e]/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-cream print:p-4">
            <p className="text-[9px] font-bold tracking-[0.22em] text-cream/80 uppercase">
              Yathrao · itinerary
            </p>
            <h1 className="mt-1 font-display text-[30px] leading-[1.02] tracking-[-0.02em] sm:text-[38px] print:text-[26px]">
              {trip.name}
            </h1>
            <p className="mt-1.5 text-[11.5px] text-cream/85">
              {trip.destination || destination?.name || "Destination to be decided"} ·{" "}
              {dateLabel(trip.startDate, { day: "numeric", month: "short" })} –{" "}
              {dateLabel(tripEnd, { day: "numeric", month: "short", year: "numeric" })} ·{" "}
              {trip.travellers} {plural(trip.travellers, "traveller")}
            </p>
          </div>
        </header>

        {/* Summary */}
        <section className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-y border-line py-3 sm:grid-cols-4">
          {[
            { label: "Days", value: trip.days.length },
            { label: "Stops", value: totals.stops },
            { label: "Entry fees", value: inr(totals.fees) },
            { label: "Estimated total", value: inr(budget.total) },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="text-[8.5px] font-bold tracking-[0.14em] text-muted uppercase">{stat.label}</p>
              <p className="mt-0.5 font-display text-[19px] leading-none text-ink">{stat.value}</p>
            </div>
          ))}
        </section>

        {/* Schedule */}
        <section className="mt-5">
          <h2 className="font-display text-[22px] leading-tight tracking-[-0.01em] text-ink">
            Day by day
          </h2>
          <p className="mt-0.5 text-[10px] text-muted">
            Times are the plan, not a promise. Travel estimates assume 24 km/h on open roads.
          </p>

          <div className="mt-3 space-y-4">
            {trip.days.map((day, index) => {
              const date = day.date || addDays(trip.startDate, index);
              const dayStops = (day.stops || []).filter((stop) => !stop.skipped);
              const savedBlocks = Array.isArray(day.blocks)
                ? day.blocks.filter(Boolean)
                : [];
              const rows = savedBlocks.length
                ? savedBlocks.map((block) => {
                    const type = blockType(block.type);
                    const travel = isTravelType(type.key);
                    const route =
                      block.from || block.to
                        ? `${block.from || "Start"} → ${block.to || "Destination"}`
                        : "";
                    const start = block.start || "";
                    const end = blockEndLabel(block);
                    return {
                      id: block.id,
                      time: start ? (end ? `${start}–${end}` : start) : "—",
                      name: block.title || type.label,
                      detail: travel ? `Travel · ${route}`.replace(/ · $/, "") : block.location || "",
                      notes: block.notes || "",
                      mins: blockDuration(block),
                      cost: Number(block.cost) || 0,
                      travel,
                    };
                  })
                : dayStops.map((stop) => ({
                    id: stop.id,
                    time: stop.time || "—",
                    name: stop.name,
                    detail: "",
                    notes: stop.notes || "",
                    mins: Number(stop.duration) || 0,
                    cost: Number(stop.fee) || 0,
                    travel: false,
                  }));
              const plan = dayPlanSummary(day);
              const sketchStops = savedBlocks.length
                ? dayStops.filter((stop) =>
                    savedBlocks.some((block) => block.stopId === stop.id),
                  )
                : dayStops;
              return (
                <div key={day.id} className="break-inside-avoid rounded-[10px] border border-line print:rounded-none">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line bg-ground/60 px-3 py-2 print:bg-white">
                    <p className="text-[11px] font-bold text-ink">
                      Day {index + 1} · {longDate(date)}
                    </p>
                    <p className="text-[9px] text-muted">
                      {day.zoneName || trip.destination || ""}
                      {plan.stops ? ` · ${plan.stops} ${plural(plan.stops, "stop")}` : ""}
                      {plan.mins ? ` · ${duration(plan.mins)}` : ""}
                      {plan.fees ? ` · ${inr(plan.fees)} entry` : ""}
                    </p>
                  </div>

                  {rows.length ? (
                    <table className="w-full text-[10px]">
                      <thead>
                        <tr className="text-left text-[8px] font-bold tracking-[0.1em] text-muted uppercase">
                          <th className="px-3 py-1.5 font-bold">Time</th>
                          <th className="px-2 py-1.5 font-bold">Place</th>
                          <th className="px-2 py-1.5 font-bold">Visit</th>
                          <th className="px-3 py-1.5 text-right font-bold">Entry</th>
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((row) => (
                          <tr key={row.id} className="border-t border-line/70">
                            <td className="w-20 px-3 py-1.5 align-top font-semibold whitespace-nowrap text-ink">
                              {row.time}
                            </td>
                            <td className="px-2 py-1.5 align-top">
                              <span className="font-semibold text-ink">{row.name}</span>
                              {row.detail ? (
                                <span className="mt-0.5 block text-[9px] leading-snug text-muted">{row.detail}</span>
                              ) : null}
                              {row.notes ? (
                                <span className="mt-0.5 block text-[9px] leading-snug text-muted">{row.notes}</span>
                              ) : null}
                            </td>
                            <td className="px-2 py-1.5 align-top whitespace-nowrap text-muted">
                              {row.mins ? duration(row.mins) : "—"}
                            </td>
                            <td className="px-3 py-1.5 text-right align-top whitespace-nowrap text-muted">
                              {row.cost > 0 ? inr(row.cost) : row.travel ? "—" : "free"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="px-3 py-2.5 text-[10px] text-muted">Nothing planned for this day yet.</p>
                  )}

                  <RouteSketch stops={sketchStops} height={96} />
                </div>
              );
            })}
          </div>
        </section>

        {/* Practicalities */}
        <section className="mt-5 grid gap-4 sm:grid-cols-2">
          <div className="break-inside-avoid">
            <h2 className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase">Accommodation</h2>
            {trip.stay ? (
              <div className="mt-1.5 rounded-[8px] border border-line p-2.5">
                <p className="text-[11px] font-bold text-ink">{trip.stay.name}</p>
                <p className="text-[9.5px] text-muted">{trip.stay.location || trip.stay.city || ""}</p>
                <p className="mt-1 text-[9.5px] text-ink">
                  {trip.stay.pricePerNight != null
                    ? `${inr(trip.stay.pricePerNight)} / night${trip.stay.priceStatus === "live" ? " (live)" : " (planning estimate)"}`
                    : "Price not recorded"}
                </p>
                {trip.stay.bookingUrl ? (
                  <p className="mt-1 truncate text-[8.5px] text-muted">{trip.stay.bookingUrl}</p>
                ) : null}
              </div>
            ) : (
              <p className="mt-1.5 text-[10px] text-muted">No stay chosen yet.</p>
            )}
          </div>

          <div className="break-inside-avoid">
            <h2 className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase">Getting there</h2>
            {trip.transport ? (
              <div className="mt-1.5 rounded-[8px] border border-line p-2.5">
                <p className="text-[11px] font-bold text-ink">
                  {trip.transport.operator} {trip.transport.service ? `· ${trip.transport.service}` : ""}
                </p>
                <p className="text-[9.5px] text-muted">
                  {trip.transport.depart || "–"} → {trip.transport.arrive || "–"}
                  {trip.transport.price ? ` · ${inr(trip.transport.price)}` : ""}
                </p>
              </div>
            ) : (
              <p className="mt-1.5 text-[10px] text-muted">No transport chosen yet.</p>
            )}
            <h2 className="mt-3 text-[10px] font-bold tracking-[0.14em] text-muted uppercase">Useful numbers</h2>
            <ul className="mt-1.5 space-y-0.5 text-[9.5px] text-ink">
              <li>Emergency services (India): 112</li>
              <li>Tourist helpline: 1363</li>
              {(trip.documents || []).slice(0, 4).map((document) => (
                <li key={document.id || document.name} className="truncate">
                  {document.name} {document.reference ? `· ${document.reference}` : ""}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Expenses */}
        <section className="mt-5 break-inside-avoid">
          <h2 className="text-[10px] font-bold tracking-[0.14em] text-muted uppercase">Expense summary</h2>
          <table className="mt-1.5 w-full text-[10px]">
            <tbody>
              {budgetCategories.map((category) => (
                <tr key={category.key} className="border-b border-line/70">
                  <td className="py-1 pr-2 text-ink">{category.label}</td>
                  <td className="py-1 text-right font-semibold text-ink">
                    {inr(budget.lines[category.key] || 0)}
                  </td>
                </tr>
              ))}
              <tr>
                <td className="py-1.5 pr-2 text-[10.5px] font-bold text-ink">Total</td>
                <td className="py-1.5 text-right text-[11px] font-bold text-ink">{inr(budget.total)}</td>
              </tr>
              <tr>
                <td className="pr-2 text-muted">Per traveller</td>
                <td className="text-right text-muted">{inr(Math.round(budget.perPerson))}</td>
              </tr>
              <tr>
                <td className="pr-2 text-muted">Against the ceiling</td>
                <td className={`text-right ${budget.remaining < 0 ? "text-[#a4471f]" : "text-muted"}`}>
                  {budget.remaining < 0 ? `${inr(Math.abs(budget.remaining))} over` : `${inr(budget.remaining)} left`}
                </td>
              </tr>
            </tbody>
          </table>
          <p className="mt-2 text-[8.5px] leading-relaxed text-muted">
            Costs are the traveller's own planning estimates, not quotes. Confirm prices with the
            property and the operator before paying anything.
          </p>
        </section>

        <footer className="mt-6 flex items-center justify-between border-t border-line pt-2 text-[8px] text-muted">
          <span>Yathrao · {trip.name}</span>
          <span>
            Generated {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
          </span>
        </footer>
      </article>
    </div>
  );
}
