import { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  BookOpen,
  Camera,
  Check,
  ImagePlus,
  MapPin,
  PenLine,
  Trash2,
  X,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import { addDays, dateLabel, todayISO } from "../lib/format";
import { prepareJournalPhoto } from "../lib/journalPhoto";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const MOODS = ["Quiet", "Bright", "Rainy", "Long day", "Worth repeating"];

function emptyDraft() {
  return {
    date: todayISO(),
    place: "",
    title: "",
    body: "",
    mood: "Quiet",
    stopId: "",
    photo: "",
  };
}

/**
 * Digital travel journal. Entries live on the trip document, so they save with
 * the same Firestore/local-draft autosave the planner uses. Visited stops are
 * the itinerary's own stops, marked here and in the planner alike.
 */
export default function Journal() {
  useSeo({
    title: "Trip Journal: What the Journey Felt Like",
    description: "Write a page for each day of your trip, with the places, times and notes that mattered.",
    path: "/journal",
    private: true,
  });

  const { trip, addJournalEntry, updateJournalEntry, removeJournalEntry, updateStop } = useTrip();
  const toast = useToast();
  const [draft, setDraft] = useState(emptyDraft);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);

  const entries = useMemo(
    () => [...(trip.journal || [])].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)),
    [trip.journal],
  );

  const stops = useMemo(
    () =>
      trip.days.flatMap((day) =>
        (day.stops || []).map((stop) => ({ ...stop, dayId: day.id })),
      ),
    [trip.days],
  );

  const plannedDates = useMemo(
    () => trip.days.map((day, index) => day.date || addDays(trip.startDate, index)),
    [trip.days, trip.startDate],
  );

  const photos = entries.filter((entry) => entry.photo).length;
  const daysWritten = new Set(entries.map((entry) => entry.date)).size;

  const pickPhoto = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const url = await prepareJournalPhoto(file, trip.id);
      setDraft((prev) => ({ ...prev, photo: url }));
      toast("Photo added to this page.");
    } catch (err) {
      toast(err.message || "That photo could not be added.", "error");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const save = (event) => {
    event.preventDefault();
    if (!draft.title.trim() && !draft.body.trim()) {
      toast("Give the page a title or a few words first.", "error");
      return;
    }
    addJournalEntry({
      date: draft.date,
      place: draft.place.trim(),
      title: draft.title.trim() || draft.place.trim() || "A page from the road",
      body: draft.body.trim(),
      mood: draft.mood,
      stopId: draft.stopId || null,
      photo: draft.photo || null,
    });
    setDraft(emptyDraft());
    toast("Page saved to your journal.");
  };

  const toggleVisited = (stop) => {
    updateStop(stop.dayId, stop.id, { visited: !stop.visited });
    toast(
      stop.visited ? `${stop.name} marked not visited.` : `${stop.name} marked visited.`,
      "info",
    );
  };

  return (
    <>
      <PageHeader
        eyebrow="Journal"
        title="What the trip actually felt like,"
        accent="in your own words"
        description="Notes, photographs and the places you ticked off. Pages save with the trip, so they travel to every device you sign in on."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Plan", to: "/plan" }, { label: "Journal" }]}
        action={
          <Button to="/plan" variant="secondary" size="sm">
            Back to the plan
          </Button>
        }
      />

      <section className="mx-auto max-w-[1460px] px-5 py-7 lg:px-8">
        <div className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-[12px] border border-line bg-surface px-4 py-3">
          <Stat label="Pages" value={entries.length} />
          <Divider />
          <Stat label="Days written" value={daysWritten} />
          <Divider />
          <Stat label="Photographs" value={photos} />
          <Divider />
          <Stat label="Places visited" value={stops.filter((stop) => stop.visited).length} />
          <span className="w-full text-[10.5px] text-muted sm:ml-auto sm:w-auto">
            {trip.name} · {trip.destination || "no destination set"}
          </span>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-4 lg:sticky lg:top-[82px]">
            <form onSubmit={save} className="surface p-4">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">
                <PenLine size={12} /> New page
              </p>

              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="journal-date">Date</label>
                  <input
                    id="journal-date"
                    type="date"
                    className="input input-sm"
                    value={draft.date}
                    onChange={(event) => setDraft((prev) => ({ ...prev, date: event.target.value }))}
                  />
                </div>
                <div>
                  <label className="label" htmlFor="journal-mood">Mood</label>
                  <select
                    id="journal-mood"
                    className="input input-sm"
                    value={draft.mood}
                    onChange={(event) => setDraft((prev) => ({ ...prev, mood: event.target.value }))}
                  >
                    {MOODS.map((mood) => (
                      <option key={mood} value={mood}>{mood}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-2.5">
                <label className="label" htmlFor="journal-place">Place</label>
                <input
                  id="journal-place"
                  className="input input-sm"
                  placeholder="Fort Kochi, by the nets"
                  value={draft.place}
                  onChange={(event) => setDraft((prev) => ({ ...prev, place: event.target.value }))}
                  list="journal-places"
                />
                <datalist id="journal-places">
                  <option value={trip.destination || ""} />
                  {stops.map((stop, index) => (
                    <option key={`${stop.dayId}-${stop.id}-${index}`} value={stop.name} />
                  ))}
                </datalist>
              </div>

              <div className="mt-2.5">
                <label className="label" htmlFor="journal-stop">Attach to a stop</label>
                <select
                  id="journal-stop"
                  className="input input-sm"
                  value={draft.stopId}
                  onChange={(event) => {
                    const stop = stops.find((row) => row.id === event.target.value);
                    setDraft((prev) => ({
                      ...prev,
                      stopId: event.target.value,
                      place: stop ? stop.name : prev.place,
                    }));
                  }}
                >
                  <option value="">No stop — just a memory</option>
                  {stops.map((stop, index) => (
                    <option key={`opt-${stop.dayId}-${stop.id}-${index}`} value={stop.id}>
                      {stop.name} · {stop.time || "unscheduled"}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mt-2.5">
                <label className="label" htmlFor="journal-title">Title</label>
                <input
                  id="journal-title"
                  className="input input-sm"
                  placeholder="The morning the rain held off"
                  value={draft.title}
                  onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value }))}
                />
              </div>

              <div className="mt-2.5">
                <label className="label" htmlFor="journal-body">Notes</label>
                <textarea
                  id="journal-body"
                  rows={5}
                  className="input"
                  placeholder="What you ate, who you met, what you would do differently…"
                  value={draft.body}
                  onChange={(event) => setDraft((prev) => ({ ...prev, body: event.target.value }))}
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="chip min-h-11 !py-2 !text-[11.5px]"
                  disabled={busy}
                >
                  <ImagePlus size={13} /> {busy ? "Preparing…" : draft.photo ? "Replace photo" : "Add a photo"}
                </button>
                {draft.photo ? (
                  <span className="relative">
                    <img src={draft.photo} alt="Selected for this page" className="h-10 w-14 rounded-[5px] border border-line object-cover" />
                    <button
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, photo: "" }))}
                      className="absolute -top-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-muted hover:text-terra-strong"
                      aria-label="Remove selected photo"
                    >
                      <X size={13} />
                    </button>
                  </span>
                ) : null}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => pickPhoto(event.target.files?.[0])}
                />
              </div>

              <Button type="submit" size="sm" className="mt-3 w-full" disabled={busy}>
                <BookOpen size={14} /> Save page
              </Button>
              <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
                Pages save with the trip draft. Photos go to Firebase Storage when you are signed in;
                otherwise a compressed copy stays with the trip on this device.
              </p>
            </form>

            <div className="surface p-4">
              <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">
                <MapPin size={12} /> Places visited
              </p>
              {stops.length ? (
                <ul className="mt-2 max-h-[260px] space-y-1 overflow-y-auto pr-1">
                  {stops.map((stop, stopIndex) => (
                    <li key={`${stop.dayId}-${stop.id}-${stopIndex}`}>
                      <button
                        type="button"
                        onClick={() => toggleVisited(stop)}
                        className={cx(
                          "flex min-h-11 w-full items-center gap-2 rounded-[7px] border px-2 py-2 text-left transition-colors",
                          stop.visited
                            ? "border-sage bg-sage-soft/60 text-forest"
                            : "border-line text-ink hover:border-sage",
                        )}
                      >
                        <span
                          className={cx(
                            "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border",
                            stop.visited ? "border-forest bg-forest text-cream" : "border-line-strong",
                          )}
                        >
                          {stop.visited ? <Check size={10} strokeWidth={3} /> : null}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[11.5px] font-semibold">{stop.name}</span>
                        <span className="shrink-0 text-[10.5px] text-muted">
                          {dateLabel(plannedDates[trip.days.findIndex((day) => day.id === stop.dayId)] || trip.startDate)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-2 text-[11.5px] text-muted">
                  Add stops in the{" "}
                  <Link to="/plan" className="font-semibold text-forest underline">planner</Link>{" "}
                  and they become places you can tick off here.
                </p>
              )}
            </div>
          </div>

          <div className="min-w-0">
            {entries.length ? (
              <ol className="space-y-4">
                {entries.map((entry) => (
                  <li key={entry.id} className="overflow-hidden rounded-[12px] border border-line bg-surface">
                    {entry.photo ? (
                      <img
                        src={entry.photo}
                        alt={entry.title || "Journal photograph"}
                        loading="lazy"
                        className="h-[220px] w-full object-cover sm:h-[280px]"
                      />
                    ) : null}
                    <div className="p-4">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">
                          {dateLabel(entry.date, { weekday: "short", day: "numeric", month: "long" })}
                        </p>
                        {entry.mood ? (
                          <span className="rounded-full bg-ground px-2 py-0.5 text-[9.5px] font-semibold text-muted">
                            {entry.mood}
                          </span>
                        ) : null}
                        {entry.place ? (
                          <span className="flex items-center gap-1 text-[10px] text-muted">
                            <MapPin size={10} /> {entry.place}
                          </span>
                        ) : null}
                        <div className="ml-auto flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              let body = window.prompt("Edit this page's notes", entry.body || "");
                              if (body == null) return;
                              updateJournalEntry(entry.id, { body: body.slice(0, 4000) });
                              toast("Page updated.");
                            }}
                            className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-shell hover:text-forest"
                            aria-label={`Edit ${entry.title}`}
                          >
                            <PenLine size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!window.confirm("Delete this journal page? This cannot be undone.")) return;
                              removeJournalEntry(entry.id);
                              toast("Page removed.", "info");
                            }}
                            className="flex h-11 w-11 items-center justify-center rounded-full text-muted transition-colors hover:bg-terra-soft hover:text-terra-strong"
                            aria-label={`Delete ${entry.title}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <h2 className="mt-1.5 font-display text-[24px] leading-tight tracking-[-0.01em] text-ink">
                        {entry.title}
                      </h2>
                      {entry.body ? (
                        <p className="mt-2 max-w-[68ch] text-[13px] leading-relaxed whitespace-pre-line text-ink/85">
                          {entry.body}
                        </p>
                      ) : null}
                      {entry.stopId ? (
                        <p className="mt-3 flex items-center gap-1.5 border-t border-line pt-2 text-[10px] text-muted">
                          <Camera size={11} /> Written at a stop on this trip
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ol>
            ) : (
              <EmptyState
                icon={BookOpen}
                title="Your journal is blank"
                action={
                  <Button to="/plan" variant="secondary" size="sm">
                    Open the planner
                  </Button>
                }
              >
                Write the first page on the left — what you saw, what it cost, what you would tell a
                friend. Nothing is generated for you.
              </EmptyState>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function Stat({ label, value }) {
  return (
    <div>
      <p className="caption uppercase tracking-[0.14em]">{label}</p>
      <p className="price font-display text-[20px] leading-none text-forest">{value}</p>
    </div>
  );
}

const Divider = () => <div className="hidden h-7 w-px bg-line sm:block" aria-hidden="true" />;
