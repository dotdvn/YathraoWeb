/**
 * Travel alerts derived from the traveller's own trip and verified sources.
 *
 * Rules of this module:
 *   * an alert exists only when the data behind it exists;
 *   * live values (weather) carry their source and fetch time;
 *   * curated records that are marked "unverified" never become closure alerts;
 *   * dismissed/read state lives on the device, keyed by a stable alert id.
 */
import { destinations } from "../data/destinations";
import { fetchForecast, forecastFor, weatherAdvisory } from "./weather";
import { openStatusFor } from "./itineraryEngine";
import { addDays, toISO } from "./format";
import { dayDate, toMinutes } from "./tripIntel";

export const SEVERITY_ORDER = { critical: 0, warning: 1, info: 2 };

const destinationFor = (trip) => {
  const name = String(trip?.destination || "").toLowerCase();
  return (
    destinations.find((d) => name.includes(d.name.toLowerCase())) ||
    destinations.find((d) => d.name.toLowerCase().includes(name)) ||
    null
  );
};

const minutesLabel = (mins) => {
  const value = Math.max(0, Math.round(mins));
  if (value < 60) return `${value} min`;
  return `${Math.floor(value / 60)}h ${value % 60}m`;
};

/** Deterministic schedule, budget, booking and connection alerts. */
export function buildTripAlerts(trip, { now = new Date(), forecast = null } = {}) {
  const alerts = [];
  const today = toISO(now);
  const tripUpdated = trip?.updatedAt || new Date().toISOString();
  const travellers = Math.max(1, Number(trip?.travellers) || 1);

  (trip?.days || []).forEach((day, index) => {
    const date = dayDate(trip, day, index);
    const stops = (day.stops || []).filter((stop) => !stop.isRest);

    // Overlapping schedule (a real conflict between two timed stops).
    const timed = stops
      .map((stop) => ({ stop, start: toMinutes(stop.time) }))
      .filter((row) => row.start != null)
      .sort((a, b) => a.start - b.start);
    for (let i = 1; i < timed.length; i += 1) {
      const prev = timed[i - 1];
      const curr = timed[i];
      const prevEnd = prev.start + (prev.stop.duration || 45) + (prev.stop.travelMins || 0);
      if (curr.start < prevEnd) {
        alerts.push({
          id: `schedule-${day.id}-${prev.stop.id}-${curr.stop.id}`,
          kind: "schedule",
          severity: "warning",
          title: `Day ${index + 1}: times overlap`,
          detail: `“${prev.stop.name}” runs to about ${minutesLabel(prevEnd)} including travel, but “${curr.stop.name}” starts at ${curr.stop.time}. Move one of them.`,
          source: { label: "Your itinerary", detail: "Calculated from stop times and durations", updatedAt: tripUpdated },
          actionTo: `/plan?day=${index}`,
          actionLabel: "Edit the day",
        });
        break;
      }
    }

    // A day that runs past its own end limit.
    if (timed.length) {
      const last = timed[timed.length - 1];
      const lastEnd = last.start + (last.stop.duration || 45);
      const limit = toMinutes(day.endLimit || "19:00");
      if (limit != null && lastEnd > limit) {
        alerts.push({
          id: `overrun-${day.id}`,
          kind: "schedule",
          severity: "warning",
          title: `Day ${index + 1} runs late`,
          detail: `The last stop ends around ${minutesLabel(lastEnd)}, past the day limit of ${day.endLimit || "19:00"}.`,
          source: { label: "Your itinerary", detail: "Calculated from stop times and durations", updatedAt: tripUpdated },
          actionTo: `/plan?day=${index}`,
          actionLabel: "Review the day",
        });
      }
    }

    // Verified closures only. Unverified hours are never turned into a warning.
    for (const stop of stops) {
      const status = openStatusFor(stop, date);
      if (status.status === "closed") {
        alerts.push({
          id: `closed-${day.id}-${stop.id}`,
          kind: "closure",
          severity: "critical",
          title: `${stop.name} may be closed`,
          detail: `The verified hours record marks this place closed on ${date}. Re-check before you go, or move the stop.`,
          source: { label: "Verified opening hours", detail: status.note || "Curated hours record", updatedAt: tripUpdated },
          actionTo: `/plan?day=${index}`,
          actionLabel: "Move the stop",
        });
      }
    }

    // Past days with unvisited stops are a progress prompt, not a failure.
    if (date && date < today) {
      const unvisited = stops.filter((stop) => !stop.visited && !stop.skipped);
      if (unvisited.length) {
        alerts.push({
          id: `unvisited-${day.id}`,
          kind: "progress",
          severity: "info",
          title: `Day ${index + 1} has ${unvisited.length} unmarked stop${unvisited.length === 1 ? "" : "s"}`,
          detail: "Mark them visited or skipped so your progress total stays honest.",
          source: { label: "Your itinerary", detail: "Progress is stored on this device and synced when signed in", updatedAt: tripUpdated },
          actionTo: "/companion",
          actionLabel: "Open companion",
        });
      }
    }
  });

  // Budget warnings.
  const budgetCap = Number(trip?.budget) || 0;
  const planned = Number(trip?.budgetSummary?.total ?? trip?.total) || 0;
  // The context budget is not stored on the trip header in local mode; derive a
  // conservative check from the expense lines when the summary is absent.
  if (budgetCap) {
    const actual = Object.entries(trip?.actualExpenses || {}).reduce(
      (sum, [, value]) => sum + (Number(value) || 0),
      0,
    );
    if (actual > budgetCap) {
      alerts.push({
        id: "budget-actual-over",
        kind: "budget",
        severity: "critical",
        title: "Recorded spending is over your ceiling",
        detail: `You have recorded ₹${actual.toLocaleString("en-IN")} against a ₹${budgetCap.toLocaleString("en-IN")} ceiling.`,
        source: { label: "Your expense entries", detail: "Amounts you entered, not live prices", updatedAt: tripUpdated },
        actionTo: "/budget",
        actionLabel: "Open budget",
      });
    } else if (actual > budgetCap * 0.85) {
      alerts.push({
        id: "budget-actual-near",
        kind: "budget",
        severity: "warning",
        title: "You are close to your budget",
        detail: `Recorded spending is ₹${actual.toLocaleString("en-IN")} of ₹${budgetCap.toLocaleString("en-IN")}.`,
        source: { label: "Your expense entries", detail: "Amounts you entered, not live prices", updatedAt: tripUpdated },
        actionTo: "/budget",
        actionLabel: "Open budget",
      });
    }
  }
  if (planned && budgetCap && planned > budgetCap) {
    alerts.push({
      id: "budget-planned-over",
      kind: "budget",
      severity: "warning",
      title: "The plan is over your ceiling",
      detail: `Planned costs are ₹${planned.toLocaleString("en-IN")} against a ₹${budgetCap.toLocaleString("en-IN")} ceiling.`,
      source: { label: "Yatrao budget plan", detail: "Calculated from your own expense inputs", updatedAt: tripUpdated },
      actionTo: "/budget",
      actionLabel: "Adjust the plan",
    });
  }

  // Stay check-in / check-out reminders, only when dates are actually set.
  if (trip?.stay?.name && trip?.startDate) {
    const checkIn = trip.startDate;
    const daysAway = Math.round((new Date(`${checkIn}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000);
    if (daysAway >= 0 && daysAway <= 3) {
      alerts.push({
        id: `stay-checkin-${checkIn}`,
        kind: "stay",
        severity: "info",
        title: `Check-in at ${trip.stay.name} ${daysAway === 0 ? "today" : `in ${daysAway} day${daysAway === 1 ? "" : "s"}`}`,
        detail: "Confirm the room and keep the confirmation in your travel vault. Check-in time is not live.",
        source: { label: "Your selected stay", detail: "From your trip plan; not a live reservation", updatedAt: tripUpdated },
        actionTo: "/vault",
        actionLabel: "Open travel vault",
      });
    }
  }

  // Transport departure + a same-day connection check.
  if (trip?.transport?.depart) {
    const departDate = trip.transport.depart;
    const daysAway = Math.round((new Date(`${departDate}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000);
    if (daysAway >= 0 && daysAway <= 3) {
      alerts.push({
        id: `departure-${departDate}`,
        kind: "transport",
        severity: "warning",
        title: `${trip.transport.operator || "Transport"} departs ${daysAway === 0 ? "today" : `in ${daysAway} day${daysAway === 1 ? "" : "s"}`}`,
        detail: trip.transport.service
          ? `${trip.transport.service}. Keep the ticket and a photo ID handy.`
          : "Keep the ticket and a photo ID handy.",
        source: { label: "Your saved transport", detail: "From your trip plan; times are not live", updatedAt: tripUpdated },
        actionTo: "/transport",
        actionLabel: "Open transport",
      });
    }

    const lastDayIndex = (trip.days || []).length - 1;
    const lastDay = trip.days?.[lastDayIndex];
    const lastDate = lastDay ? dayDate(trip, lastDay, lastDayIndex) : null;
    if (lastDate === departDate && lastDay?.stops?.length) {
      const latest = lastDay.stops.reduce((max, stop) => {
        const start = toMinutes(stop.time);
        if (start == null) return max;
        return Math.max(max, start + (stop.duration || 45));
      }, 0);
      const departureTime = toMinutes(trip.transport.departTime || "");
      if (departureTime != null && latest + 75 > departureTime) {
        alerts.push({
          id: `connection-${departDate}`,
          kind: "transport",
          severity: "critical",
          title: "Tight connection on departure day",
          detail: `Your last stop ends around ${minutesLabel(latest)} and departure is at ${trip.transport.departTime}. Leave at least 75 minutes for the transfer.`,
          source: { label: "Your itinerary & transport", detail: "Calculated from saved times; not a live schedule", updatedAt: tripUpdated },
          actionTo: `/plan?day=${lastDayIndex}`,
          actionLabel: "Trim the last day",
        });
      }
    }
  }

  // Weather advisories, only when a live forecast was supplied.
  if (forecast?.status === "ready") {
    (trip?.days || []).forEach((day, index) => {
      const date = dayDate(trip, day, index);
      const entry = forecastFor(forecast, date);
      if (!entry) return;
      const advisory = weatherAdvisory(entry);
      if (!advisory) return;
      alerts.push({
        id: `weather-${date}`,
        kind: "weather",
        severity: advisory.tone === "rain" ? "warning" : "info",
        title: `Day ${index + 1}: ${entry.label.toLowerCase()}`,
        detail: advisory.text,
        source: {
          label: "Open-Meteo forecast",
          detail: "Live forecast, not a guarantee",
          updatedAt: forecast.fetchedAt,
          url: "https://open-meteo.com/",
        },
        actionTo: `/plan?day=${index}`,
        actionLabel: "Adjust the day",
      });
    });
  }

  // Deduplicate by id and sort by severity.
  const seen = new Set();
  return alerts
    .filter((alert) => {
      if (seen.has(alert.id)) return false;
      seen.add(alert.id);
      return true;
    })
    .sort((a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9));
}

/** Fetch a 7-day forecast for the trip destination. Returns null when it can't. */
export async function fetchTripForecast(trip, { signal } = {}) {
  const destination = destinationFor(trip);
  if (!destination) return null;
  const forecast = await fetchForecast(destination.lat, destination.lng, { days: 7, signal });
  return forecast?.status === "ready" ? forecast : null;
}

export { destinationFor, addDays };
