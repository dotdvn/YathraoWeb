import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CalendarDays,
  IndianRupee,
  MapPin,
  Route,
  Users,
} from "lucide-react";
import Button from "../ui/Button";
import { destinations } from "../../data/destinations";
import { useProtectedAction } from "../../lib/useProtectedAction";
import { dateLabel, nightsBetween, todayISO } from "../../lib/format";
import { apiGet } from "../../lib/api";
import cx from "../../lib/cx";

const compactDate = (iso) => dateLabel(iso, { day: "numeric", month: "short", year: "numeric" });

function groupLabel(Icon, text, id) {
  return (
    <p id={id} className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-muted uppercase">
      <Icon size={11} className="text-sage-strong" aria-hidden="true" />
      {text}
    </p>
  );
}

export default function SearchPanel({ compact = false }) {
  const navigate = useNavigate();
  const protect = useProtectedAction();
  const [form, setForm] = useState({
    origin: "Thiruvalla",
    destination: "Fort Kochi",
    checkIn: todayISO(21),
    checkOut: todayISO(24),
    travellers: "2",
    budget: "45000",
  });
  const [errors, setErrors] = useState({});
  const [suggestions, setSuggestions] = useState([]);
  const choices = useMemo(
    () => [...new Set(["Thiruvalla", "Kochi", "Fort Kochi", ...destinations.map((d) => d.name)])],
    [],
  );

  // Debounced destination autocomplete. Any Indian town, city or landmark works.
  useEffect(() => {
    const q = form.destination.trim();
    if (q.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      apiGet("/destinations/search", { q, limit: 6 }, controller.signal)
        .then((data) => setSuggestions(data.suggestions || []))
        .catch(() => {});
    }, 320);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [form.destination]);

  const update = (key) => (event) => {
    const value = key === "budget" ? event.target.value.replace(/[^\d]/g, "").slice(0, 8) : event.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined, dates: undefined }));
  };

  const nights = nightsBetween(form.checkIn, form.checkOut);
  const budgetLabel = form.budget ? `₹${Number(form.budget).toLocaleString("en-IN")}` : "";

  const submit = (event) => {
    event.preventDefault();
    const next = {};
    if (!form.destination.trim()) next.destination = "Choose where you are heading.";
    if (!form.origin.trim()) next.origin = "Add the town you start from.";
    if (nights < 1) next.dates = "The return date must be at least one night after departure.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const params = new URLSearchParams({
      origin: form.origin,
      destination: form.destination,
      start: form.checkIn,
      end: form.checkOut,
      travellers: form.travellers,
      budget: form.budget,
      from: "search",
    });
    const go = () => navigate(`/start?${params.toString()}`);
    protect(
      {
        title: "Sign in to start planning",
        description:
          "Create an account to turn this draft into a real trip — dates, rooms, budget and all.",
      },
      go,
    );
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      aria-label="Plan a trip"
      className={cx(
        "overflow-hidden rounded-[16px] border border-line-strong bg-surface shadow-lift",
        compact && "shadow-soft",
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-line bg-shell/55 px-4 py-2 sm:px-5">
        <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-forest uppercase">
          <Route size={13} strokeWidth={2} aria-hidden="true" />
          Trip planner
        </p>
        <p className="text-[11.5px] font-medium text-muted">
          <span className="font-bold text-ink">{nights}</span> {nights === 1 ? "night" : "nights"}
          <span className="mx-1.5 text-line-strong">·</span>
          {compactDate(form.checkIn)} &rarr; {compactDate(form.checkOut)}
        </p>
      </div>

      <div
        className={cx(
          "grid grid-cols-2 gap-x-3 gap-y-3 px-4 pt-3.5 pb-3.5 sm:gap-x-5 sm:px-5",
          compact ? "" : "lg:grid-cols-12 lg:items-start",
        )}
      >
        {/* Journey */}
        <div
          role="group"
          aria-labelledby="planner-journey"
          className={compact ? "col-span-2" : "col-span-2 lg:col-span-4"}
        >
          {groupLabel(Route, "Journey", "planner-journey")}
          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label className="sr-only" htmlFor="search-origin">
                Starting from
              </label>
              <div className="relative">
                <MapPin
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-terra"
                />
                <input
                  id="search-origin"
                  className={cx("input h-11 pl-9", errors.origin && "border-[#a4471f]")}
                  list="search-origin-options"
                  autoComplete="off"
                  placeholder="Starting from"
                  value={form.origin}
                  onChange={update("origin")}
                  aria-invalid={Boolean(errors.origin)}
                  aria-describedby={errors.origin ? "planner-origin-error" : undefined}
                />
              </div>
              <datalist id="search-origin-options">
                {choices.map((city) => (
                  <option key={city} value={city} />
                ))}
              </datalist>
              {errors.origin ? (
                <p id="planner-origin-error" role="alert" className="mt-1 text-[11px] font-semibold text-[#a4471f]">
                  {errors.origin}
                </p>
              ) : null}
            </div>

            <div>
              <label className="sr-only" htmlFor="search-destination">
                Destination
              </label>
              <div className="relative">
                <MapPin
                  size={14}
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-forest"
                />
                <input
                  id="search-destination"
                  className={cx(
                    "input h-11 pl-9 font-semibold",
                    errors.destination && "border-[#a4471f]",
                  )}
                  list="search-destination-options"
                  autoComplete="off"
                  placeholder="Where to?"
                  value={form.destination}
                  onChange={update("destination")}
                  aria-invalid={Boolean(errors.destination)}
                  aria-describedby={errors.destination ? "planner-destination-error" : undefined}
                />
              </div>
              <datalist id="search-destination-options">
                {suggestions.map((s) => (
                  <option key={`${s.name}-${s.lat}-${s.lng}`} value={s.name}>
                    {s.secondary}
                  </option>
                ))}
                {!suggestions.length &&
                  destinations.map((d) => (
                    <option key={d.slug} value={d.name}>
                      {d.state}
                    </option>
                  ))}
              </datalist>
              {errors.destination ? (
                <p
                  id="planner-destination-error"
                  role="alert"
                  className="mt-1 text-[11px] font-semibold text-[#a4471f]"
                >
                  {errors.destination}
                </p>
              ) : null}
            </div>
          </div>

        </div>

        {/* Dates */}
        <div role="group" aria-labelledby="planner-dates" className={compact ? "col-span-2" : "col-span-2 lg:col-span-4"}>
          {groupLabel(CalendarDays, "Dates", "planner-dates")}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-muted" htmlFor="search-checkin">
                Departure
              </label>
              <input
                id="search-checkin"
                type="date"
                className={cx("input h-11", errors.dates && "border-[#a4471f]")}
                value={form.checkIn}
                min={todayISO()}
                onChange={update("checkIn")}
                aria-invalid={Boolean(errors.dates)}
                aria-describedby={errors.dates ? "planner-dates-error" : undefined}
              />
            </div>
            <div>
              <label className="mb-1 block text-[10.5px] font-semibold text-muted" htmlFor="search-checkout">
                Return
              </label>
              <input
                id="search-checkout"
                type="date"
                className={cx("input h-11", errors.dates && "border-[#a4471f]")}
                value={form.checkOut}
                min={form.checkIn}
                onChange={update("checkOut")}
                aria-invalid={Boolean(errors.dates)}
                aria-describedby={errors.dates ? "planner-dates-error" : undefined}
              />
            </div>
          </div>
          {errors.dates ? (
            <p id="planner-dates-error" role="alert" className="mt-1 text-[11px] font-semibold text-[#a4471f]">
              {errors.dates}
            </p>
          ) : (
            <p className="mt-1 text-[10.5px] leading-snug font-medium text-muted-soft">
              {compactDate(form.checkIn)} &rarr; {compactDate(form.checkOut)}
            </p>
          )}
        </div>

        {/* Travellers */}
        <div role="group" aria-labelledby="planner-travellers" className={compact ? "col-span-1" : "col-span-1 lg:col-span-2"}>
          {groupLabel(Users, "Travellers", "planner-travellers")}
          <label className="sr-only" htmlFor="search-travellers">
            Number of travellers
          </label>
          <select
            id="search-travellers"
            className="input h-11"
            value={form.travellers}
            onChange={update("travellers")}
          >
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <option key={n} value={n}>
                {n} {n === 1 ? "traveller" : "travellers"}
              </option>
            ))}
          </select>
        </div>

        {/* Budget */}
        <div role="group" aria-labelledby="planner-budget" className={compact ? "col-span-1" : "col-span-1 lg:col-span-2"}>
          {groupLabel(IndianRupee, "Total trip budget", "planner-budget")}
          <label className="sr-only" htmlFor="search-budget">
            Total trip budget in rupees
          </label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] font-semibold text-muted"
            >
              ₹
            </span>
            <input
              id="search-budget"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              className="input h-11 pl-7 font-semibold"
              placeholder="45,000"
              value={form.budget ? Number(form.budget).toLocaleString("en-IN") : ""}
              onChange={update("budget")}
              aria-describedby="search-budget-hint"
            />
            <span id="search-budget-hint" className="sr-only">
              Whole-group budget in rupees. Type digits only; the total is grouped Indian style.
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-line bg-shell/30 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="text-[11.5px] leading-relaxed text-muted" aria-live="polite">
          <span className="font-semibold text-ink">
            {form.origin || "Where you start"} &rarr; {form.destination || "where you go"}
          </span>
          <span className="mx-1.5 text-line-strong">·</span>
          {compactDate(form.checkIn)} to {compactDate(form.checkOut)}
          <span className="mx-1.5 text-line-strong">·</span>
          {form.travellers} {form.travellers === "1" ? "traveller" : "travellers"}
          {budgetLabel ? (
            <>
              <span className="mx-1.5 text-line-strong">·</span>
              <span className="price font-semibold text-ink">{budgetLabel} total</span>
            </>
          ) : null}
        </p>
        <Button type="submit" size="md" className="w-full sm:w-auto">
          Start planning
          <ArrowRight size={16} aria-hidden="true" />
        </Button>
      </div>
    </form>
  );
}
