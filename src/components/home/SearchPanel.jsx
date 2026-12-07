import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, CalendarDays, IndianRupee, MapPin, Users } from "lucide-react";
import Button from "../ui/Button";
import { destinations } from "../../data/destinations";
import { nightsBetween, todayISO } from "../../lib/format";
import { apiGet } from "../../lib/api";

export default function SearchPanel({ compact = false }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    origin: "Thiruvalla",
    destination: "Fort Kochi",
    checkIn: todayISO(21),
    checkOut: todayISO(24),
    travellers: "2",
    budget: "45000",
  });
  const [error, setError] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const choices = [...new Set(["Thiruvalla", "Kochi", "Fort Kochi", ...destinations.map((d) => d.name)])];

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
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setError("");
  };

  const submit = (event) => {
    event.preventDefault();
    if (!form.destination) {
      setError("Choose where you are heading.");
      return;
    }
    if (nightsBetween(form.checkIn, form.checkOut) < 1) {
      setError("Check-out needs to be at least one night after check-in.");
      return;
    }
    const params = new URLSearchParams({
      origin: form.origin,
      destination: form.destination,
      start: form.checkIn,
      end: form.checkOut,
      travellers: form.travellers,
      budget: form.budget,
      from: "search",
    });
    navigate(`/start?${params.toString()}`);
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-[14px] border border-line bg-surface p-3 shadow-soft sm:p-4"
      aria-label="Plan a trip"
    >
      <div
        className={
          compact
            ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
            : "grid grid-cols-1 gap-x-3 gap-y-3 sm:grid-cols-2 lg:grid-cols-[1fr_1.2fr_1fr_1fr_0.8fr_1fr]"
        }
      >
        <div>
          <label className="label flex items-center gap-1.5" htmlFor="search-origin">
            <MapPin size={11} className="text-terra" /> Starting from
          </label>
          <input
            id="search-origin"
            className="input"
            list="search-origin-options"
            autoComplete="off"
            placeholder="Your city or town"
            value={form.origin}
            onChange={update("origin")}
          />
          <datalist id="search-origin-options">
            {choices.map((city) => (
              <option key={city} value={city} />
            ))}
          </datalist>
        </div>

        <div>
          <label className="label flex items-center gap-1.5" htmlFor="search-destination">
            <MapPin size={11} className="text-sage" /> Destination
          </label>
          <input
            id="search-destination"
            className="input"
            list="search-destination-options"
            autoComplete="off"
            placeholder="City, town or village in India"
            value={form.destination}
            onChange={update("destination")}
          />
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
        </div>

        <div>
          <label className="label flex items-center gap-1.5" htmlFor="search-checkin">
            <CalendarDays size={11} className="text-sage" /> Check-in
          </label>
          <input
            id="search-checkin"
            type="date"
            className="input"
            value={form.checkIn}
            min={todayISO()}
            onChange={update("checkIn")}
          />
        </div>

        <div>
          <label className="label flex items-center gap-1.5" htmlFor="search-checkout">
            <CalendarDays size={11} className="text-sage" /> Check-out
          </label>
          <input
            id="search-checkout"
            type="date"
            className="input"
            value={form.checkOut}
            min={form.checkIn}
            onChange={update("checkOut")}
          />
        </div>

        <div>
          <label className="label flex items-center gap-1.5" htmlFor="search-travellers">
            <Users size={11} className="text-sage" /> Travellers
          </label>
          <select
            id="search-travellers"
            className="input"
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

        <div>
          <label className="label flex items-center gap-1.5" htmlFor="search-budget">
            <IndianRupee size={11} className="text-sage" /> Total budget
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[13px] text-muted">
              ₹
            </span>
            <input
              id="search-budget"
              type="number"
              inputMode="numeric"
              step="1000"
              min="0"
              className="input pl-7"
              value={form.budget}
              onChange={update("budget")}
              aria-describedby="search-budget-hint"
            />
            <span id="search-budget-hint" className="sr-only">
              Total budget for the whole group, in rupees
            </span>
          </div>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-3 border-t border-line/70 pt-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="min-h-[16px] text-[11.5px] text-muted" aria-live="polite">
          {error ? (
            <span className="font-semibold text-[#a4471f]">{error}</span>
          ) : (
            <>
              <span className="font-semibold text-ink">
                {nightsBetween(form.checkIn, form.checkOut)} nights
              </span>{" "}
              · {form.origin || "somewhere"} → {form.destination} ·{" "}
              {form.budget ? `₹${Number(form.budget).toLocaleString("en-IN")} total` : "set a budget"}
            </>
          )}
        </p>
        <Button type="submit" size="md" className="w-full sm:w-auto">
          Start planning
          <ArrowRight size={16} />
        </Button>
      </div>
    </form>
  );
}
