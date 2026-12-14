import { useMemo, useState } from "react";
import {
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  GripVertical,
  Pencil,
  Plus,
  Route,
  Sparkles,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import cx from "../../lib/cx";
import { duration, inr } from "../../lib/format";
import {
  blockDuration,
  blockEnd,
  blockSubtitle,
  blockType,
  isTravelType,
  summarizeBlocks,
  toClock,
} from "../../lib/itineraryBlocks";
import BlockIcon from "./BlockIcon";

const TONE = {
  visit: {
    border: "border-l-forest",
    chip: "bg-sage-soft text-forest",
    node: "bg-forest text-cream",
  },
  travel: {
    border: "border-l-sage",
    chip: "bg-ground text-sage-strong",
    node: "border border-dashed border-sage bg-surface text-sage-strong",
  },
  food: {
    border: "border-l-terra",
    chip: "bg-terra-soft text-terra-strong",
    node: "bg-terra text-[#22160e]",
  },
  stay: {
    border: "border-l-sage-strong",
    chip: "bg-sage-soft text-sage-strong",
    node: "bg-sage-strong text-[#101208]",
  },
  shopping: {
    border: "border-l-terra-strong",
    chip: "bg-terra-soft/70 text-terra-strong",
    node: "bg-terra-soft text-terra-strong",
  },
  rest: {
    border: "border-l-line-strong",
    chip: "bg-ground text-muted",
    node: "border border-line bg-surface text-muted",
  },
  custom: {
    border: "border-l-forest",
    chip: "bg-sage-soft text-forest",
    node: "bg-forest/70 text-cream",
  },
};

function Chip({ label, value, hint, tone = "plain" }) {
  return (
    <div
      className={cx(
        "rounded-[8px] border px-2 py-1.5",
        tone === "warn"
          ? "border-terra/40 bg-terra-soft/60"
          : "border-line bg-ground/40",
      )}
    >
      <p className="text-[9px] font-bold tracking-[0.1em] text-muted uppercase">
        {label}
      </p>
      <p
        className={cx(
          "mt-0.5 text-[12.5px] leading-tight font-semibold",
          tone === "warn" ? "text-terra-strong" : "text-ink",
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-0.5 text-[9px] text-muted">{hint}</p> : null}
    </div>
  );
}

/**
 * The vertical timeline for one day. It shows the schedule in time order, keeps
 * travel visually separate, warns about overlaps, and never changes a time the
 * traveller typed.
 */
export default function ItineraryTimeline({
  day,
  index,
  blocks = [],
  stops = [],
  days = [],
  onAdd,
  onEdit,
  onUpdate,
  onRemove,
  onDuplicate,
  onMove,
  onMoveToDay,
  onFitTimes,
  onUpdateDay,
}) {
  const [dragIndex, setDragIndex] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const [confirmId, setConfirmId] = useState(null);
  const [expandedId, setExpandedId] = useState(null);

  const summary = useMemo(
    () =>
      summarizeBlocks(blocks, {
        dayStart: day?.dayStart || "09:00",
        endLimit: day?.endLimit || "22:30",
        stops,
      }),
    [day, blocks, stops],
  );

  const overlaps = new Map(summary.overlaps.map((row) => [row.id, row]));
  const gaps = new Map(summary.travelGaps.map((row) => [row.id, row]));
  const ordered = summary.items.map((item) => item.block);

  // Suggested start for a block that would otherwise overlap the one before it.
  const suggestedFor = (blockId) => {
    const position = summary.items.findIndex((item) => item.block.id === blockId);
    if (position <= 0) return "";
    const previous = summary.items[position - 1];
    if (previous.end == null) return "";
    const current = summary.items[position];
    if (current.start == null || current.start >= previous.end) return "";
    return toClock(previous.end);
  };

  return (
    <div className="rounded-[10px] border border-line bg-ground/25">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5">
        <div className="flex items-center gap-2">
          <CalendarClock size={14} className="text-forest" />
          <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">
            Schedule
          </p>
          <span className="text-[10px] text-muted">
            {summary.total ? `${summary.total} blocks` : "empty"}
            {summary.unplanned ? ` · ${summary.unplanned} without a time` : ""}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => onAdd("visit")}
            className="flex min-h-9 items-center gap-1 rounded-full bg-forest px-2.5 text-[10.5px] font-semibold text-cream transition-colors hover:bg-forest/90"
          >
            <Plus size={11} /> Add activity
          </button>
          <button
            type="button"
            onClick={() => onAdd("travel")}
            className="flex min-h-9 items-center gap-1 rounded-full border border-line px-2.5 text-[10.5px] font-semibold text-forest transition-colors hover:border-sage hover:bg-surface"
          >
            <Route size={11} /> Add travel
          </button>
          <button
            type="button"
            onClick={() => onAdd("custom")}
            className="flex min-h-9 items-center gap-1 rounded-full border border-line px-2.5 text-[10.5px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest"
          >
            <Sparkles size={11} /> Custom block
          </button>
        </div>
      </div>

      {summary.total ? (
        <div className="grid grid-cols-2 gap-1.5 px-3 pt-2.5 sm:grid-cols-4">
          <Chip label="Activities" value={String(summary.activities)} hint={`${summary.done} done`} />
          <Chip label="Starts" value={summary.firstStart || "—"} hint={summary.finish ? `finishes ${summary.finish}` : ""} />
          <Chip label="Travel" value={summary.travelMins ? duration(summary.travelMins) : "None"} />
          <Chip
            label="Free time"
            value={summary.freeLabel || "—"}
            hint={summary.overlapMins ? `${duration(summary.overlapMins)} overlapping` : "after the last block"}
            tone={summary.overlapMins || summary.lateFinish ? "warn" : "plain"}
          />
        </div>
      ) : null}

      {summary.overlaps.length || summary.travelGaps.length || summary.lateFinish ? (
        <div className="mx-3 mt-2 rounded-[7px] border border-terra/35 bg-terra-soft/50 px-2.5 py-1.5">
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold text-terra-strong">
            <TriangleAlert size={11} /> Check the schedule
          </p>
          <ul className="mt-0.5 space-y-0.5 text-[10px] leading-snug text-muted">
            {summary.overlaps.map((row) => (
              <li key={`o-${row.id}`}>
                {row.title} starts before the block above ends ({duration(row.mins)} overlap).
              </li>
            ))}
            {summary.travelGaps.map((row) => (
              <li key={`g-${row.id}`}>
                {row.title} is {duration(row.shortBy)} shorter than the planning estimate of{" "}
                {duration(row.estimateMins)}.
              </li>
            ))}
            {summary.lateFinish ? (
              <li>
                The last block runs {duration(summary.lateFinish)} past this day's cutoff.
              </li>
            ) : null}
          </ul>
          {onFitTimes && summary.overlaps.length ? (
            <button
              type="button"
              onClick={() => onFitTimes()}
              className="mt-1 rounded-full border border-terra/40 bg-surface px-2 py-0.5 text-[9.5px] font-bold text-terra-strong transition-colors hover:border-terra"
            >
              Line up the times
            </button>
          ) : null}
        </div>
      ) : null}

      {ordered.length ? (
        <ol className="px-3 py-2.5">
          {ordered.map((block, position) => {
            const type = blockType(block.type);
            const tone = TONE[type.key] || TONE.visit;
            const travel = isTravelType(type.key);
            const overlap = overlaps.get(block.id);
            const gap = gaps.get(block.id);
            const suggestion = suggestedFor(block.id);
            const open = expandedId === block.id;
            const endMins = blockEnd(block);
            const end = endMins == null ? "" : toClock(endMins);

            return (
              <li
                key={block.id}
                className={cx(
                  "relative flex gap-2 sm:gap-3",
                  position !== ordered.length - 1 && "pb-2",
                )}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(block.id);
                }}
                onDragLeave={() => setDragOver((id) => (id === block.id ? null : id))}
                onDrop={(event) => {
                  event.preventDefault();
                  if (dragIndex != null) onMove(dragIndex, position);
                  setDragIndex(null);
                  setDragOver(null);
                }}
              >
                <div className="w-[46px] shrink-0 pt-1 text-right">
                  <p className="text-[11.5px] leading-none font-bold tabular-nums text-ink">
                    {block.start || "—"}
                  </p>
                  <p className="mt-0.5 text-[9.5px] leading-none text-muted">
                    {end || "no time"}
                  </p>
                </div>

                <div className="relative flex w-5 shrink-0 justify-center">
                  <span
                    className={cx(
                      "absolute top-0 bottom-0 w-px",
                      position === ordered.length - 1 ? "hidden" : "bg-line-strong",
                    )}
                    aria-hidden="true"
                  />
                  <span
                    className={cx(
                      "relative z-10 mt-1 flex h-5 w-5 items-center justify-center rounded-full text-[9px]",
                      tone.node,
                      block.done && "opacity-70",
                    )}
                  >
                    <BlockIcon type={type.key} mode={block.mode} size={10} />
                  </span>
                </div>

                <div
                  className={cx(
                    "min-w-0 flex-1 rounded-[8px] border border-line border-l-[3px] bg-surface px-2.5 py-2 transition-shadow",
                    tone.border,
                    dragOver === block.id && "ring-2 ring-sage/40",
                    dragIndex === position && "opacity-50",
                    block.done && "bg-ground/40",
                  )}
                >
                  <div className="flex items-start gap-1.5">
                    <button
                      type="button"
                      draggable
                      onDragStart={(event) => {
                        setDragIndex(position);
                        event.dataTransfer.effectAllowed = "move";
                        try {
                          event.dataTransfer.setData("text/plain", block.id);
                        } catch {
                          /* older browsers can refuse drag data */
                        }
                      }}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDragOver(null);
                      }}
                      className="mt-0.5 shrink-0 cursor-grab touch-none text-line-strong hover:text-sage"
                      aria-label={`Drag ${block.title || type.label} to reorder`}
                    >
                      <GripVertical size={13} />
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                        <button
                          type="button"
                          onClick={() => setExpandedId(open ? null : block.id)}
                          className={cx(
                            "min-w-0 truncate text-left text-[12.5px] font-bold",
                            block.done ? "text-muted line-through" : "text-ink",
                          )}
                          aria-expanded={open}
                        >
                          {block.title || type.label}
                        </button>
                        <span
                          className={cx(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[8.5px] font-bold tracking-[0.05em] uppercase",
                            tone.chip,
                          )}
                        >
                          {type.short}
                        </span>
                        {block.durationSource === "auto" && blockDuration(block) > 0 ? (
                          <span className="hidden shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[8.5px] font-semibold text-muted sm:inline-block">
                            auto estimate
                          </span>
                        ) : null}
                        {overlap ? (
                          <span className="shrink-0 rounded-full bg-terra px-1.5 py-0.5 text-[8.5px] font-bold text-[#22160e]">
                            overlaps
                          </span>
                        ) : null}
                        {gap ? (
                          <span className="shrink-0 rounded-full bg-terra-soft px-1.5 py-0.5 text-[8.5px] font-bold text-terra-strong">
                            tight travel
                          </span>
                        ) : null}
                      </div>

                      <p className="mt-0.5 truncate text-[10px] text-muted">
                        {blockSubtitle(block, { stops })}
                        {blockDuration(block) ? ` · ${duration(blockDuration(block))}` : ""}
                        {block.cost != null && Number(block.cost) > 0 && !travel
                          ? ` · ${inr(Number(block.cost))}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onUpdate(block.id, { done: !block.done })}
                        className={cx(
                          "rounded p-1 transition-colors",
                          block.done
                            ? "text-forest"
                            : "text-muted hover:bg-sage-soft/50 hover:text-forest",
                        )}
                        aria-label={block.done ? `Mark ${block.title} as not done` : `Mark ${block.title} as done`}
                        title={block.done ? "Done — click to reopen" : "Mark as done"}
                      >
                        <CheckCircle2 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(block)}
                        className="hidden rounded p-1 text-muted transition-colors hover:bg-sage-soft/50 hover:text-forest sm:block"
                        aria-label={`Edit ${block.title || type.label}`}
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setExpandedId(open ? null : block.id)}
                        className="rounded p-1 text-muted transition-colors hover:bg-shell hover:text-ink"
                        aria-label={open ? "Hide details" : "Show details"}
                        aria-expanded={open}
                      >
                        {open ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                      </button>
                    </div>
                  </div>

                  {open ? (
                    <div className="mt-1.5 space-y-1.5 border-t border-line pt-1.5">
                      {block.notes ? (
                        <p className="text-[10.5px] leading-relaxed text-muted">{block.notes}</p>
                      ) : null}
                      {block.link ? (
                        <a
                          href={block.link}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="inline-block text-[10.5px] font-semibold text-forest underline decoration-line-strong underline-offset-2"
                        >
                          Open booking or reference
                        </a>
                      ) : null}
                      {suggestion ? (
                        <div className="flex flex-wrap items-center gap-2 rounded-[6px] bg-ground/60 px-2 py-1">
                          <p className="text-[10px] text-muted">
                            Suggested start: <span className="font-bold text-ink">{suggestion}</span> (end of the block above)
                          </p>
                          <button
                            type="button"
                            onClick={() => onUpdate(block.id, { start: suggestion })}
                            className="rounded-full bg-forest px-2 py-0.5 text-[9.5px] font-bold text-cream"
                          >
                            Use {suggestion}
                          </button>
                        </div>
                      ) : null}
                      {!block.start ? (
                        <p className="text-[10px] text-muted">
                          No start time yet. This block stays out of the day's totals until it has one.
                        </p>
                      ) : null}
                      <div className="flex flex-wrap items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEdit(block)}
                          className="flex items-center gap-0.5 rounded border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-forest transition-colors hover:border-sage"
                        >
                          <Pencil size={9} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onMove(position, position - 1)}
                          disabled={position === 0}
                          className="rounded border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest disabled:opacity-40"
                        >
                          Move up
                        </button>
                        <button
                          type="button"
                          onClick={() => onMove(position, position + 1)}
                          disabled={position === ordered.length - 1}
                          className="rounded border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest disabled:opacity-40"
                        >
                          Move down
                        </button>
                        <button
                          type="button"
                          onClick={() => onDuplicate(block.id)}
                          className="flex items-center gap-0.5 rounded border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest"
                        >
                          <Copy size={9} /> Duplicate
                        </button>
                        {days.length > 1 ? (
                          <label className="flex items-center gap-1 rounded border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-muted">
                            <span>Move to</span>
                            <select
                              value=""
                              onChange={(event) => {
                                if (event.target.value) onMoveToDay(block.id, event.target.value);
                              }}
                              className="bg-transparent text-[9.5px] font-semibold text-forest focus:outline-none"
                              aria-label={`Move ${block.title} to another day`}
                            >
                              <option value="">day…</option>
                              {days
                                .filter((row) => row.id !== day?.id)
                                .map((row) => (
                                  <option key={row.id} value={row.id}>
                                    {row.label}
                                  </option>
                                ))}
                            </select>
                          </label>
                        ) : null}
                        {confirmId === block.id ? (
                          <span className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onRemove(block.id);
                                setConfirmId(null);
                              }}
                              className="rounded bg-terra px-1.5 py-0.5 text-[9.5px] font-bold text-[#22160e]"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmId(null)}
                              className="rounded border border-line px-1.5 py-0.5 text-[9.5px] text-muted"
                            >
                              Keep
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmId(block.id)}
                            className="flex items-center gap-0.5 rounded border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-muted transition-colors hover:border-terra hover:text-terra-strong"
                          >
                            <Trash2 size={9} /> Delete
                          </button>
                        )}
                      </div>
                    </div>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="px-3 py-4">
          <p className="text-[12px] font-semibold text-ink">This day has no timeline yet.</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
            Add breakfast, a museum, a Water Metro ride or a free hour. Blocks can
            be edited, reordered and moved to another day at any time.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onAdd("visit")}
              className="flex min-h-9 items-center gap-1 rounded-full bg-forest px-2.5 text-[10.5px] font-semibold text-cream"
            >
              <Plus size={11} /> Add the first block
            </button>
            <button
              type="button"
              onClick={() => onAdd("travel")}
              className="flex min-h-9 items-center gap-1 rounded-full border border-line px-2.5 text-[10.5px] font-semibold text-forest"
            >
              <Route size={11} /> Add travel
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line px-3 py-2 text-[9.5px] leading-relaxed text-muted">
        <label className="flex items-center gap-1.5">
          <span className="font-semibold text-ink">Day cutoff</span>
          <input
            type="time"
            value={day?.endLimit || "22:30"}
            onChange={(event) => {
              if (event.target.value) onUpdateDay?.({ endLimit: event.target.value });
            }}
            className="rounded-[6px] border border-line bg-surface px-1.5 py-0.5 text-[9.5px] font-semibold text-ink focus:outline-none focus:ring-1 focus:ring-sage"
            aria-label="Day cutoff time"
          />
        </label>
        <span>
          Automatic durations are planning estimates from straight-line distance and
          average speeds. They are not a timetable. Overlaps and short travel gaps
          are flagged, never changed for you.
        </span>
      </div>
    </div>
  );
}
