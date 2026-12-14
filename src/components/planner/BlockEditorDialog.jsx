import { useEffect, useMemo, useState } from "react";
import { Check, Clock3, Link2, Loader2, MapPin, Wand2 } from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import cx from "../../lib/cx";
import { duration } from "../../lib/format";
import {
  BLOCK_TYPES,
  QUICK_DURATIONS,
  TRAVEL_MODE_OPTIONS,
  blockDuration,
  blockEnd,
  blockType,
  estimateBlockDuration,
  isTravelType,
  makeBlock,
  modeForType,
  toClock,
  toMinutes,
} from "../../lib/itineraryBlocks";
import BlockIcon from "./BlockIcon";

const GROUPS = [
  { key: "all", label: "All types" },
  { key: "plan", label: "Places & plans" },
  { key: "travel", label: "Journeys" },
];

/**
 * Create or edit one itinerary block. Everything except the type is optional,
 * so a traveller can save a half-filled block and finish it later. Start and end
 * time can both be typed; typing an end time sets the duration from it. From and
 * To are free text, with the day's stops offered as suggestions.
 */
export default function BlockEditorDialog({
  open,
  onClose,
  onSave,
  dayLabel = "",
  block = null,
  presetType = "visit",
  stops = [],
}) {
  const [draft, setDraft] = useState(() => block || makeBlock({ type: presetType }));
  const [group, setGroup] = useState("all");
  const [estimating, setEstimating] = useState(false);
  const [estimate, setEstimate] = useState(null);
  const [hours, setHours] = useState("0");
  const [minutes, setMinutes] = useState("0");
  const [error, setError] = useState("");

  // Re-seed the form each time the dialog opens on a different block.
  useEffect(() => {
    if (!open) return;
    const next = block || makeBlock({ type: presetType });
    setDraft(next);
    setGroup("all");
    setEstimate(null);
    setError("");
    const mins = blockDuration(next);
    setHours(String(Math.floor(mins / 60)));
    setMinutes(String(mins % 60));
  }, [open, block, presetType]);

  const type = blockType(draft.type);
  const travel = isTravelType(type.key);
  const end = blockEnd(draft);
  const durationMins = blockDuration(draft);

  const visibleTypes = useMemo(
    () =>
      group === "all"
        ? BLOCK_TYPES
        : BLOCK_TYPES.filter((row) => row.group === group),
    [group],
  );

  const setField = (key, value) =>
    setDraft((prev) => ({ ...prev, [key]: value }));

  const setType = (key) => {
    const nextType = blockType(key);
    setDraft((prev) => ({
      ...prev,
      type: key,
      mode: isTravelType(key) ? prev.mode || modeForType(key) : prev.mode,
    }));
    setEstimate(null);
    if (nextType && durationMins === 0) {
      const defaults = estimateBlockDuration({ type: key }, { stops });
      if (defaults.mins) {
        setField("duration", defaults.mins);
        setField("durationSource", "auto");
        setHours(String(Math.floor(defaults.mins / 60)));
        setMinutes(String(defaults.mins % 60));
      }
    }
  };

  const applyEstimate = () => {
    setEstimating(true);
    // The estimate is synchronous: distance and type defaults are local, and
    // the same helper the timeline uses. The short delay only shows the state.
    setTimeout(() => {
      const result = estimateBlockDuration(draft, { stops });
      setEstimate(result);
      if (result.mins) {
        setDraft((prev) => ({
          ...prev,
          duration: result.mins,
          durationSource: "auto",
          distanceKm: result.distanceKm ?? prev.distanceKm ?? null,
        }));
        setHours(String(Math.floor(result.mins / 60)));
        setMinutes(String(result.mins % 60));
      }
      setEstimating(false);
    }, 180);
  };

  const setManualDuration = (mins) => {
    const value = Math.max(0, Math.round(mins));
    setDraft((prev) => ({ ...prev, duration: value, durationSource: "manual" }));
    setHours(String(Math.floor(value / 60)));
    setMinutes(String(value % 60));
  };

  const commitManualParts = (nextHours, nextMinutes) => {
    const h = Math.max(0, Math.min(23, Number(nextHours) || 0));
    const m = Math.max(0, Math.min(59, Number(nextMinutes) || 0));
    setHours(String(h));
    setMinutes(String(m));
    setManualDuration(h * 60 + m);
  };

  const startOwner = stops.find((stop) => stop.id === draft.fromStopId);
  const endOwner = stops.find((stop) => stop.id === draft.toStopId);

  /** Type an end time and we keep the start, then set the duration from it. */
  const setEndTime = (value) => {
    const startMins = toMinutes(draft.start);
    const endMins = toMinutes(value);
    if (endMins == null || startMins == null) {
      // No start time yet, or the field was cleared: drop the duration.
      setDraft((prev) => ({ ...prev, duration: 0, durationSource: "manual" }));
      setHours("0");
      setMinutes("0");
      return;
    }
    let diff = endMins - startMins;
    if (diff < 0) diff += 1440; // a finish after midnight
    setManualDuration(diff);
  };

  const switchMode = (mode) => setDraft((prev) => ({ ...prev, mode }));

  const handleSave = () => {
    if (!draft.start && !draft.title && !durationMins) {
      setError("Add a title, a start time or a duration to keep this block.");
      return;
    }
    const title =
      String(draft.title || "").trim() ||
      (travel
        ? `${travelTypeLabel(draft.type)} to ${endOwner?.name || draft.to || "the next stop"}`
        : type.label);
    onSave({
      ...draft,
      title,
      notes: String(draft.notes || "").trim(),
      location: String(draft.location || "").trim(),
      duration: durationMins,
      cost:
        draft.cost === "" || draft.cost == null ? null : Number(draft.cost) || 0,
      from: travel ? draft.from || startOwner?.name || "" : draft.from,
      to: travel ? draft.to || endOwner?.name || "" : draft.to,
      derived: false,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={block ? "Edit block" : "Add a block"}
      description={
        dayLabel
          ? `${dayLabel} · everything is optional except a way to recognise the block.`
          : "Everything is optional except a way to recognise the block."
      }
      footer={
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[10.5px] leading-relaxed text-muted">
            {end != null
              ? `Estimated end ${toClock(end)}${draft.durationSource === "auto" ? " · duration is an automatic estimate" : " · duration entered by you"}`
              : "Add an estimated start time to see the end time."}
          </p>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSave}>
              <Check size={14} /> {block ? "Save block" : "Add block"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {error ? (
          <p className="rounded-[7px] border border-terra/40 bg-terra-soft px-2.5 py-1.5 text-[11px] font-semibold text-terra-strong">
            {error}
          </p>
        ) : null}

        <div>
          <div className="flex items-center justify-between gap-2">
            <p className="label mb-0">Activity type</p>
            <div className="flex gap-1">
              {GROUPS.map((row) => (
                <button
                  key={row.key}
                  type="button"
                  onClick={() => setGroup(row.key)}
                  className={cx(
                    "rounded-full px-2 py-0.5 text-[9.5px] font-semibold transition-colors",
                    group === row.key
                      ? "bg-forest/20 text-forest"
                      : "text-muted hover:text-ink",
                  )}
                >
                  {row.label}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {visibleTypes.map((row) => {
              const active = row.key === draft.type;
              return (
                <button
                  key={row.key}
                  type="button"
                  onClick={() => setType(row.key)}
                  aria-pressed={active}
                  className={cx(
                    "flex items-start gap-2 rounded-[8px] border px-2 py-1.5 text-left transition-colors",
                    active
                      ? "border-forest bg-sage-soft/60"
                      : "border-line bg-ground/35 hover:border-sage",
                  )}
                >
                  <span
                    className={cx(
                      "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                      active
                        ? "bg-forest text-cream"
                        : "bg-surface text-sage-strong",
                    )}
                  >
                    <BlockIcon type={row.key} size={13} />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[11px] font-semibold text-ink">
                      {row.label}
                    </span>
                    <span className="block truncate text-[9.5px] text-muted">
                      {row.hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="block-title">
              Title
            </label>
            <input
              id="block-title"
              className="input"
              data-autofocus
              value={draft.title}
              placeholder={
                travel
                  ? `e.g. ${travelTypeLabel(draft.type)} to Mattancherry`
                  : `e.g. ${type.key === "food" ? "Breakfast at a bakery" : type.label}`
              }
              onChange={(event) => setField("title", event.target.value)}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label" htmlFor="block-location">
              Location
            </label>
            <div className="relative">
              <MapPin
                size={13}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted"
              />
              <input
                id="block-location"
                className="input pl-7"
                value={draft.location}
                placeholder="Place or area"
                onChange={(event) => setField("location", event.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="block-start">
              Estimated start time
            </label>
            <input
              id="block-start"
              type="time"
              className="input"
              value={draft.start || ""}
              onChange={(event) => setField("start", event.target.value)}
            />
          </div>

          <div>
            <label className="label" htmlFor="block-end">
              Estimated end time
            </label>
            <input
              id="block-end"
              type="time"
              className="input"
              value={end != null ? toClock(end) : ""}
              onChange={(event) => setEndTime(event.target.value)}
            />
            <p className="mt-1 text-[9.5px] leading-snug text-muted">
              {draft.start
                ? "Type an estimated end time and the duration follows it."
                : "Add an estimated start time first, then type the end time here."}
            </p>
          </div>
        </div>

        {travel ? (
          <div className="rounded-[9px] border border-line bg-ground/40 p-2.5">
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="block-from">
                  From
                </label>
                <input
                  id="block-from"
                  className="input"
                  list="block-from-stops"
                  value={draft.from || ""}
                  placeholder="Type a place, or pick a stop"
                  onChange={(event) => {
                    const value = event.target.value;
                    const stop = matchStop(value, stops);
                    setDraft((prev) => ({
                      ...prev,
                      from: value,
                      fromStopId: stop?.id || "",
                    }));
                    setEstimate(null);
                  }}
                />
                <datalist id="block-from-stops">
                  {stops.map((stop) => (
                    <option key={stop.id} value={stop.name} />
                  ))}
                </datalist>
                <p className="mt-1 text-[9.5px] leading-snug text-muted">
                  {startOwner
                    ? `Linked to your stop “${startOwner.name}”.`
                    : "Free text. Pick a stop to get a distance estimate."}
                </p>
              </div>
              <div>
                <label className="label" htmlFor="block-to">
                  To
                </label>
                <input
                  id="block-to"
                  className="input"
                  list="block-to-stops"
                  value={draft.to || ""}
                  placeholder="Type a place, or pick a stop"
                  onChange={(event) => {
                    const value = event.target.value;
                    const stop = matchStop(value, stops);
                    setDraft((prev) => ({
                      ...prev,
                      to: value,
                      toStopId: stop?.id || "",
                    }));
                    setEstimate(null);
                  }}
                />
                <datalist id="block-to-stops">
                  {stops.map((stop) => (
                    <option key={stop.id} value={stop.name} />
                  ))}
                </datalist>
                <p className="mt-1 text-[9.5px] leading-snug text-muted">
                  {endOwner
                    ? `Linked to your stop “${endOwner.name}”.`
                    : "Free text. Pick a stop to get a distance estimate."}
                </p>
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold tracking-[0.08em] text-muted uppercase">
                Mode
              </span>
              {TRAVEL_MODE_OPTIONS.map((mode) => (
                <button
                  key={mode.key}
                  type="button"
                  onClick={() => {
                    switchMode(mode.key);
                    setEstimate(null);
                  }}
                  className={cx(
                    "rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors",
                    (draft.mode || "walk") === mode.key
                      ? "border-forest bg-forest text-cream"
                      : "border-line text-muted hover:border-sage hover:text-forest",
                  )}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            {draft.distanceKm != null ? (
              <p className="mt-1.5 text-[10px] text-muted">
                About {draft.distanceKm} km straight-line between the two stops.
                Add the real route time if you know it.
              </p>
            ) : null}
          </div>
        ) : null}

        <div className="rounded-[9px] border border-line bg-ground/30 p-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="label mb-0">Estimated duration</p>
            <div className="flex items-center gap-1 rounded-full border border-line bg-surface p-0.5">
              <button
                type="button"
                onClick={applyEstimate}
                className={cx(
                  "flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold transition-colors",
                  draft.durationSource === "auto"
                    ? "bg-forest text-cream"
                    : "text-muted hover:text-forest",
                )}
                aria-pressed={draft.durationSource === "auto"}
              >
                {estimating ? (
                  <Loader2 size={10} className="animate-spin" />
                ) : (
                  <Wand2 size={10} />
                )}
                Automatic
              </button>
              <button
                type="button"
                onClick={() => setManualDuration(durationMins)}
                className={cx(
                  "flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-semibold transition-colors",
                  draft.durationSource === "manual"
                    ? "bg-forest text-cream"
                    : "text-muted hover:text-forest",
                )}
                aria-pressed={draft.durationSource === "manual"}
              >
                <Clock3 size={10} /> Manual
              </button>
            </div>
          </div>

          <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_auto]">
            <div className="flex flex-wrap items-center gap-1.5">
              <label className="sr-only" htmlFor="block-hours">
                Hours
              </label>
              <input
                id="block-hours"
                type="number"
                min="0"
                max="23"
                className="w-[58px] rounded-[6px] border border-line bg-surface px-2 py-1.5 text-[12px] text-ink focus:border-forest focus:outline-none"
                value={hours}
                onChange={(event) => commitManualParts(event.target.value, minutes)}
              />
              <span className="text-[10.5px] text-muted">h</span>
              <label className="sr-only" htmlFor="block-minutes">
                Minutes
              </label>
              <input
                id="block-minutes"
                type="number"
                min="0"
                max="59"
                className="w-[58px] rounded-[6px] border border-line bg-surface px-2 py-1.5 text-[12px] text-ink focus:border-forest focus:outline-none"
                value={minutes}
                onChange={(event) => commitManualParts(hours, event.target.value)}
              />
              <span className="text-[10.5px] text-muted">m</span>
              <span
                className={cx(
                  "ml-1 rounded-full px-1.5 py-0.5 text-[9px] font-bold tracking-[0.06em] uppercase",
                  draft.durationSource === "auto"
                    ? "bg-sage-soft text-forest"
                    : "bg-terra-soft text-terra-strong",
                )}
              >
                {draft.durationSource === "auto" ? "Automatic" : "Manual"}
              </span>
            </div>
            <div className="flex items-center justify-end gap-1">
              {QUICK_DURATIONS.map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => setManualDuration(mins)}
                  className={cx(
                    "rounded-full border px-1.5 py-0.5 text-[9.5px] font-semibold transition-colors",
                    durationMins === mins
                      ? "border-forest bg-forest/15 text-forest"
                      : "border-line text-muted hover:border-sage hover:text-forest",
                  )}
                >
                  {mins < 60 ? `${mins}m` : mins === 60 ? "1h" : "2h"}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2 text-[10px]">
            <button
              type="button"
              onClick={applyEstimate}
              className="flex items-center gap-1 font-semibold text-forest hover:underline"
            >
              <Wand2 size={10} />
              {estimating ? "Estimating…" : "Estimate for me"}
            </button>
            <span className="text-muted">
              {durationMins > 0
                ? `${duration(durationMins)} total`
                : "No duration yet"}
            </span>
            {end != null ? (
              <span className="text-muted">
                Ends {toClock(end)}
                {toMinutes(draft.start) != null && toMinutes(draft.start) + durationMins > 1440
                  ? " (next day)"
                  : ""}
              </span>
            ) : null}
          </div>

          {estimate ? (
            <p
              className={cx(
                "mt-1.5 rounded-[6px] px-2 py-1.5 text-[10px] leading-relaxed",
                estimate.source === "auto"
                  ? "bg-sage-soft/50 text-ink"
                  : "bg-terra-soft/60 text-terra-strong",
              )}
            >
              {estimate.source === "auto"
                ? `Automatic: ${duration(estimate.mins)} · ${estimate.basis}`
                : estimate.basis}
            </p>
          ) : null}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="block-cost">
              Cost (optional)
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[12px] text-muted">
                ₹
              </span>
              <input
                id="block-cost"
                type="number"
                min="0"
                step="10"
                className="input pl-6"
                value={draft.cost ?? ""}
                placeholder="0"
                onChange={(event) => setField("cost", event.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="block-link">
              Booking or reference link
            </label>
            <div className="relative">
              <Link2
                size={13}
                className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-muted"
              />
              <input
                id="block-link"
                type="url"
                className="input pl-7"
                value={draft.link || ""}
                placeholder="https://…"
                onChange={(event) => setField("link", event.target.value)}
              />
            </div>
          </div>
        </div>

        <div>
          <label className="label" htmlFor="block-notes">
            Description or notes
          </label>
          <textarea
            id="block-notes"
            rows={3}
            className="input resize-y"
            value={draft.notes || ""}
            placeholder="Tickets, who to ask for, what to order…"
            onChange={(event) => setField("notes", event.target.value)}
          />
        </div>

        <label className="flex items-center gap-2 rounded-[7px] border border-line bg-ground/40 px-2.5 py-2 text-[11.5px] font-semibold text-ink">
          <input
            type="checkbox"
            checked={Boolean(draft.done)}
            onChange={(event) => setField("done", event.target.checked)}
            className="h-4 w-4 accent-[#b5cba6]"
          />
          Mark this block as done
        </label>
      </div>
    </Modal>
  );
}

function travelTypeLabel(key) {
  return blockType(key).short;
}

/** Match typed place text to one of the day's stops, ignoring case. */
function matchStop(value, stops) {
  const text = String(value || "").trim().toLowerCase();
  if (!text) return null;
  return (stops || []).find((stop) => String(stop.name || "").trim().toLowerCase() === text) || null;
}
