import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Compass,
  IndianRupee,
  MapPin,
  Sparkles,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import PageHeader from "../components/ui/PageHeader";
import { destinations } from "../data/destinations";
import { attractions } from "../data/attractions";
import { generateItinerary } from "../lib/itineraryEngine";
import { addDays, inr, nightsBetween, todayISO } from "../lib/format";
import { useTrip } from "../context/TripContext";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import {
  CUISINE_CHOICES,
  DEFAULT_PREFERENCES,
  DIET_CHOICES,
  INTEREST_CHOICES,
  PACE_CHOICES,
  STAY_TYPE_CHOICES,
  TRANSPORT_CHOICES,
  loadPreferences,
  savePreferencesLocal,
} from "../lib/preferences";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";
import { trackEvent } from "../lib/analytics";

const STEPS = [
  { id: 0, label: "Where & when" },
  { id: 1, label: "Your style" },
  { id: 2, label: "Comfort & travel" },
];

const FIELD = "input";

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        "rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors",
        active
          ? "border-forest bg-forest text-cream"
          : "border-line text-muted hover:border-sage hover:text-forest",
      )}
    >
      {children}
    </button>
  );
}

export default function NewTrip() {
  useSeo({
    title: "Start a New Trip: Three Questions",
    description: "Start a trip in three questions: destination, dates and travellers. Then build the day by day schedule in the planner.",
    path: "/start",
    private: true,
  });

  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, saveProfile } = useAuth();
  const { newTrip, setField } = useTrip();
  const stored = useMemo(() => loadPreferences(), []);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);

  const [form, setForm] = useState(() => ({
    origin: params.get("origin") || "Thiruvalla",
    destination: params.get("destination") || "Fort Kochi",
    start: params.get("start") || todayISO(21),
    end: params.get("end") || addDays(todayISO(21), 2),
    travellers: Number(params.get("travellers")) || 2,
    budget: Number(params.get("budget")) || 45000,
    pace: stored.pace || "balanced",
    interests: stored.interests.length ? stored.interests : ["Architecture", "Photography", "Museums"],
    cuisines: stored.cuisines,
    diet: stored.diet,
    stayTypes: stored.stayTypes,
    maxNightly: stored.maxNightly || 3000,
    requireAc: stored.requireAc,
    requireBathroom: stored.requireBathroom,
    familyFriendly: stored.familyFriendly,
    transport: stored.transport,
    accessibility: stored.accessibility,
    notes: "",
  }));

  const nights = Math.max(0, nightsBetween(form.start, form.end));

  const suggestions = useMemo(() => {
    const query = form.destination.trim().toLowerCase();
    if (query.length < 2) return [];
    const places = [
      ...destinations.map((item) => ({
        name: item.name,
        secondary: `${item.state} · curated guide`,
      })),
      ...attractions.map((item) => ({
        name: item.name,
        secondary: `${item.destination} · ${item.category}`,
      })),
    ];
    const seen = new Set();
    return places
      .filter((item) => item.name.toLowerCase().includes(query))
      .filter((item) => {
        if (seen.has(item.name)) return false;
        seen.add(item.name);
        return true;
      })
      .slice(0, 8);
  }, [form.destination]);

  const set = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));
  const toggle = (key, value) =>
    setForm((prev) => ({
      ...prev,
      [key]: prev[key].includes(value)
        ? prev[key].filter((item) => item !== value)
        : [...prev[key], value],
    }));

  const canContinue = step === 0 ? Boolean(form.destination.trim()) && nights >= 1 : true;

  const build = async () => {
    setBusy(true);
    try {
      const result = generateItinerary({
        destination: form.destination,
        startDate: form.start,
        endDate: form.end,
        travellers: form.travellers,
        budget: form.budget,
        interests: form.interests,
        pace: form.pace,
      });
      const days = result.days.map((day) => ({
        id: day.id,
        date: day.date,
        zoneId: day.zoneId,
        zoneName: day.zoneName,
        endLimit: day.endLimit,
        pace: day.pace,
        capacity: day.capacity,
        optionalNearby: day.optionalNearby,
        excluded: day.excluded,
        stops: day.stops,
      }));

      const preferences = {
        ...DEFAULT_PREFERENCES,
        cuisines: form.cuisines,
        diet: form.diet,
        budget: [],
        pace: form.pace,
        interests: form.interests,
        stayTypes: form.stayTypes,
        maxNightly: form.maxNightly,
        requireAc: form.requireAc,
        requireBathroom: form.requireBathroom,
        familyFriendly: form.familyFriendly,
        accessibility: form.accessibility,
        transport: form.transport,
        notes: form.notes,
      };
      savePreferencesLocal(preferences);
      if (user && saveProfile) {
        await saveProfile({ preferences }).catch(() => {});
      }

      newTrip({
        name: `${form.destination}${nights ? ` · ${nights + 1} days` : ""}`,
        destination: form.destination,
        origin: form.origin,
        startDate: form.start,
        endDate: form.end,
        travellers: form.travellers,
        budget: form.budget,
        days,
        expenses: {
          accommodationPerNight: Math.min(Number(form.maxNightly) || 3000, 3000),
        },
      });
      trackEvent("planner_draft_created", {
        destination: form.destination,
        days: nights + 1,
        travellers: form.travellers,
      });
      toast(`A ${nights + 1}-day draft for ${form.destination} is ready. Everything stays editable.`);
      navigate("/plan");
    } catch (error) {
      toast(error.message || "Could not build that draft just now.", "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Create a trip"
        title="Three questions, then a"
        accent="real plan"
        description="Nothing here is compulsory. The draft starts with your dates, budget and style, and every stop stays yours to change."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Start a trip" }]}
      />

      <section className="mx-auto max-w-[1180px] px-5 py-8 lg:px-8">
        <ol className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          {STEPS.map((entry, index) => {
            const active = step === index;
            const done = step > index;
            return (
              <li key={entry.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => (index <= step ? setStep(index) : null)}
                  className={cx(
                    "flex items-center gap-1.5 rounded-full border px-3 py-1.5 transition-colors",
                    active
                      ? "border-forest bg-forest text-cream"
                      : done
                        ? "border-sage/60 bg-sage-soft text-forest"
                        : "border-line text-muted",
                  )}
                >
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-ground/20 text-[9px]">
                    {done ? <Check size={10} /> : index + 1}
                  </span>
                  {entry.label}
                </button>
                {index < STEPS.length - 1 ? <span className="h-px w-6 bg-line" aria-hidden="true" /> : null}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 grid gap-5 lg:grid-cols-[1.5fr_0.8fr]">
          <div className="surface p-5 sm:p-6">
            {step === 0 ? (
              <div className="space-y-4">
                <div>
                  <label className="label flex items-center gap-1.5" htmlFor="trip-origin">
                    <MapPin size={11} className="text-terra" /> Starting from
                  </label>
                  <input
                    id="trip-origin"
                    className={FIELD}
                    value={form.origin}
                    onChange={(event) => set("origin", event.target.value)}
                    placeholder="Your city or town"
                  />
                  <p className="mt-1 text-[10.5px] text-muted">
                    Used to work out the first and last transfer. Not a booking.
                  </p>
                </div>

                <div>
                  <label className="label flex items-center gap-1.5" htmlFor="trip-destination">
                    <Compass size={11} className="text-sage" /> Destination
                  </label>
                  <input
                    id="trip-destination"
                    className={FIELD}
                    list="trip-destinations"
                    value={form.destination}
                    onChange={(event) => set("destination", event.target.value)}
                    placeholder="Any town or city in India"
                    autoComplete="off"
                  />
                  <datalist id="trip-destinations">
                    {suggestions.map((item) => (
                      <option key={item.name} value={item.name}>
                        {item.secondary}
                      </option>
                    ))}
                    {!suggestions.length
                      ? destinations.map((item) => <option key={item.slug} value={item.name} />)
                      : null}
                  </datalist>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {destinations.slice(0, 5).map((item) => (
                      <Chip
                        key={item.slug}
                        active={form.destination === item.name}
                        onClick={() => set("destination", item.name)}
                      >
                        {item.name}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className="label flex items-center gap-1.5" htmlFor="trip-start">
                      <CalendarDays size={11} className="text-sage" /> Start
                    </label>
                    <input
                      id="trip-start"
                      type="date"
                      min={todayISO()}
                      className={FIELD}
                      value={form.start}
                      onChange={(event) => {
                        const start = event.target.value;
                        setForm((prev) => ({
                          ...prev,
                          start,
                          end: prev.end <= start ? addDays(start, 2) : prev.end,
                        }));
                      }}
                    />
                  </div>
                  <div>
                    <label className="label flex items-center gap-1.5" htmlFor="trip-end">
                      <CalendarDays size={11} className="text-sage" /> End
                    </label>
                    <input
                      id="trip-end"
                      type="date"
                      min={addDays(form.start, 1)}
                      className={FIELD}
                      value={form.end}
                      onChange={(event) => set("end", event.target.value)}
                    />
                  </div>
                  <div>
                    <label className="label flex items-center gap-1.5" htmlFor="trip-travellers">
                      <Users size={11} className="text-sage" /> Travellers
                    </label>
                    <select
                      id="trip-travellers"
                      className={FIELD}
                      value={form.travellers}
                      onChange={(event) => set("travellers", Number(event.target.value))}
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => (
                        <option key={count} value={count}>
                          {count}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-[11.5px] text-muted">
                  {nights ? `${nights} nights · ${nights + 1} days` : "Choose at least one night"} — dates
                  stay editable in the planner.
                </p>
              </div>
            ) : null}

            {step === 1 ? (
              <div className="space-y-5">
                <div>
                  <label className="label flex items-center gap-1.5" htmlFor="trip-budget">
                    <IndianRupee size={11} className="text-sage" /> Total budget for the group
                  </label>
                  <input
                    id="trip-budget"
                    type="number"
                    min="0"
                    step="1000"
                    inputMode="numeric"
                    className={FIELD}
                    value={form.budget}
                    onChange={(event) => set("budget", Number(event.target.value))}
                  />
                  <p className="mt-1 text-[10.5px] text-muted">
                    A ceiling, not a promise. The budget page compares it with what you actually spend.
                  </p>
                </div>

                <div>
                  <p className="label">Travel pace</p>
                  <div className="flex flex-wrap gap-1.5">
                    {PACE_CHOICES.map((pace) => (
                      <button
                        key={pace}
                        type="button"
                        onClick={() => set("pace", pace)}
                        className={cx(
                          "rounded-[8px] border px-3 py-1.5 text-[11.5px] font-semibold capitalize transition-colors",
                          form.pace === pace
                            ? "border-forest bg-forest text-cream"
                            : "border-line text-muted hover:border-sage hover:text-forest",
                        )}
                      >
                        {pace}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="label">Interests</p>
                  <div className="flex flex-wrap gap-1.5">
                    {INTEREST_CHOICES.map((interest) => (
                      <Chip key={interest} active={form.interests.includes(interest)} onClick={() => toggle("interests", interest)}>
                        {interest}
                      </Chip>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="label flex items-center gap-1.5">
                      <UtensilsCrossed size={11} className="text-sage" /> Food you like
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {CUISINE_CHOICES.slice(0, 6).map((cuisine) => (
                        <Chip key={cuisine} active={form.cuisines.includes(cuisine)} onClick={() => toggle("cuisines", cuisine)}>
                          {cuisine}
                        </Chip>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="label">Diet</p>
                    <div className="flex flex-wrap gap-1.5">
                      {DIET_CHOICES.map((diet) => (
                        <Chip key={diet} active={form.diet.includes(diet)} onClick={() => toggle("diet", diet)}>
                          {diet.replace("-", " ")}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : null}

            {step === 2 ? (
              <div className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="trip-nightly">
                      Accommodation ceiling, per night
                    </label>
                    <input
                      id="trip-nightly"
                      type="number"
                      min="0"
                      step="500"
                      className={FIELD}
                      value={form.maxNightly}
                      onChange={(event) => set("maxNightly", Number(event.target.value))}
                    />
                    <p className="mt-1 text-[10.5px] text-muted">
                      Used as a filter in the stay finder. Taxes are shown when a provider supplies them.
                    </p>
                  </div>
                  <div>
                    <p className="label">Property type</p>
                    <div className="flex flex-wrap gap-1.5">
                      {STAY_TYPE_CHOICES.map((type) => (
                        <Chip key={type} active={form.stayTypes.includes(type)} onClick={() => toggle("stayTypes", type)}>
                          {type}
                        </Chip>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4">
                  {[
                    ["requireAc", "AC room"],
                    ["requireBathroom", "Attached bathroom"],
                    ["familyFriendly", "Family friendly"],
                  ].map(([key, label]) => (
                    <label key={key} className="flex items-center gap-2 text-[12px] text-ink">
                      <input
                        type="checkbox"
                        checked={form[key]}
                        onChange={(event) => set(key, event.target.checked)}
                        className="h-4 w-4 rounded border-line accent-[#214c3b]"
                      />
                      {label}
                    </label>
                  ))}
                </div>

                <div>
                  <p className="label">Getting there</p>
                  <div className="flex flex-wrap gap-1.5">
                    {TRANSPORT_CHOICES.map((mode) => (
                      <Chip key={mode} active={form.transport.includes(mode)} onClick={() => toggle("transport", mode)}>
                        {mode}
                      </Chip>
                    ))}
                  </div>
                  <p className="mt-1.5 text-[10.5px] text-muted">
                    No live timetable is connected; the transport page links to provider search and labels
                    every duration as an estimate.
                  </p>
                </div>

                <div>
                  <label className="label" htmlFor="trip-notes">
                    Anything else? (optional)
                  </label>
                  <textarea
                    id="trip-notes"
                    rows={3}
                    className={cx(FIELD, "resize-y")}
                    placeholder="Step-free access, a quiet room, no early starts…"
                    value={form.notes}
                    onChange={(event) => set("notes", event.target.value)}
                  />
                </div>

                <div className="rounded-[10px] border border-line bg-ground/60 p-4">
                  <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">Review</p>
                  <p className="mt-1.5 text-[13px] font-semibold text-ink">
                    {form.origin || "Somewhere"} → {form.destination} · {nights + 1} days ·{" "}
                    {form.travellers} {form.travellers === 1 ? "traveller" : "travellers"}
                  </p>
                  <p className="mt-1 text-[11.5px] text-muted">
                    Budget {inr(form.budget)} · {form.pace} pace · stays up to {inr(form.maxNightly)} a night
                  </p>
                  <p className="mt-1 text-[11.5px] text-muted">
                    {form.interests.length ? form.interests.join(" · ") : "No interests selected — a balanced mix"}
                  </p>
                </div>
              </div>
            ) : null}

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setStep((value) => Math.max(0, value - 1))}
                disabled={step === 0}
              >
                <ArrowLeft size={14} /> Back
              </Button>
              {step < 2 ? (
                <Button size="sm" onClick={() => setStep((value) => value + 1)} disabled={!canContinue}>
                  Continue <ArrowRight size={14} />
                </Button>
              ) : (
                <Button size="sm" onClick={build} disabled={busy}>
                  {busy ? "Building…" : "Build my draft"}
                  <Sparkles size={14} />
                </Button>
              )}
            </div>
          </div>

          <aside className="space-y-3">
            <div className="surface overflow-hidden">
              <img
                src={destinations.find((item) => item.name === form.destination)?.image || "/images/dest-kochi.jpg"}
                alt=""
                className="h-36 w-full object-cover"
              />
              <div className="p-4">
                <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">Your draft</p>
                <h2 className="mt-1 font-display text-[22px] leading-tight text-ink">
                  {form.destination || "Where to?"}
                </h2>
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                  Yathrao builds a starting itinerary from the curated places it actually has for this
                  destination. You add, remove and reorder everything afterwards.
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <Badge tone="forest">{nights + 1} days</Badge>
                  <Badge tone="neutral">{inr(form.budget)} budget</Badge>
                  <Badge tone="neutral">{form.pace}</Badge>
                </div>
              </div>
            </div>

            <div className="rounded-[10px] border border-line bg-sage-soft/40 p-4">
              <p className="text-[11.5px] leading-relaxed text-forest">
                <span className="font-bold">What this does not do:</span> it never books anything, never
                claims a room is available, and never hides a place because of a preference. It simply
                makes the first plan and shows the arithmetic.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
