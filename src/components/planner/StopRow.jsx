import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, GripVertical, IndianRupee, MessageSquareText, Trash2 } from "lucide-react";
import { duration, inr } from "../../lib/format";
import cx from "../../lib/cx";

export default function StopRow({
  stop,
  dayId,
  index,
  total,
  leg,
  selected,
  onSelect,
  onUpdate,
  onRemove,
  onMove,
  onDragStart,
  onDrop,
}) {
  const [dragOver, setDragOver] = useState(false);
  const [noteOpen, setNoteOpen] = useState(Boolean(stop.notes));
  const [draft, setDraft] = useState(stop.notes || "");

  useEffect(() => {
    if (!noteOpen) setDraft(stop.notes || "");
  }, [stop.notes, noteOpen]);

  return (
    <li className="relative">
      <div
        draggable
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move";
          onDragStart(index);
        }}
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          onDrop(index);
        }}
        className={cx(
          "group rounded-[10px] border bg-surface p-3 transition-[border-color,box-shadow]",
          selected ? "border-sage shadow-soft" : "border-line",
          dragOver && "border-forest ring-2 ring-sage/25",
        )}
      >
        <div className="flex items-start gap-2">
          <GripVertical
            size={15}
            className="mt-1.5 shrink-0 cursor-grab text-line-strong transition-colors group-hover:text-sage"
            aria-hidden="true"
          />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <button
                type="button"
                onClick={() => onSelect(stop.id)}
                className="min-w-0 text-left"
              >
                <span className="flex items-center gap-2">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-forest text-[10px] font-bold text-cream">
                    {index + 1}
                  </span>
                  <span className="truncate text-[13.5px] font-bold text-ink">{stop.name}</span>
                </span>
                <span className="mt-1 block pl-7 text-[10.5px] tracking-[0.04em] text-muted uppercase">
                  {stop.category} · {stop.destination}
                </span>
              </button>

              <div className="flex items-center gap-0.5">
                <label className="sr-only" htmlFor={`time-${stop.id}`}>
                  Start time for {stop.name}
                </label>
                <input
                  id={`time-${stop.id}`}
                  type="time"
                  value={stop.time}
                  onChange={(event) => onUpdate(dayId, stop.id, { time: event.target.value })}
                  className="w-[74px] rounded-[6px] border border-line bg-cream/50 px-1.5 py-1 text-[11px] font-semibold text-ink focus:border-forest focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => onMove(index, index - 1)}
                  disabled={index === 0}
                  className="rounded p-1 text-muted transition-colors hover:bg-shell hover:text-ink disabled:opacity-30"
                  aria-label={`Move ${stop.name} earlier`}
                >
                  <ArrowUp size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onMove(index, index + 1)}
                  disabled={index === total - 1}
                  className="rounded p-1 text-muted transition-colors hover:bg-shell hover:text-ink disabled:opacity-30"
                  aria-label={`Move ${stop.name} later`}
                >
                  <ArrowDown size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onRemove(dayId, stop.id)}
                  className="rounded p-1 text-muted transition-colors hover:bg-terra-soft hover:text-[#a4471f]"
                  aria-label={`Remove ${stop.name}`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-7 text-[10.5px] text-muted">
              <span>{duration(stop.duration)} here</span>
              <span className="flex items-center gap-0.5">
                <IndianRupee size={9} />
                {stop.fee > 0 ? `${inr(stop.fee)} entry` : "Free entry"}
              </span>
              <button
                type="button"
                onClick={() => setNoteOpen((v) => !v)}
                aria-expanded={noteOpen}
                className={cx(
                  "flex items-center gap-1 rounded-full px-1.5 py-0.5 transition-colors hover:text-forest",
                  stop.notes && "text-forest",
                )}
              >
                <MessageSquareText size={10} />
                {stop.notes ? "Note" : "Add note"}
              </button>
            </div>

            {noteOpen && (
              <div className="mt-2 pl-7">
                <label className="sr-only" htmlFor={`note-${stop.id}`}>
                  Note for {stop.name}
                </label>
                <textarea
                  id={`note-${stop.id}`}
                  rows={2}
                  value={draft}
                  placeholder="Timing, tickets, who to ask for…"
                  onChange={(event) => setDraft(event.target.value)}
                  onBlur={() => onUpdate(dayId, stop.id, { notes: draft.trim() })}
                  className="w-full resize-y rounded-[6px] border border-line bg-cream/40 px-2.5 py-2 text-[11.5px] leading-relaxed text-ink placeholder:text-muted/70 focus:border-forest focus:bg-surface focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {leg && (
        <div className="ml-[30px] flex items-center gap-2 py-1.5 pl-2">
          <span className="h-4 w-px bg-line-strong" />
          <p className="text-[10.5px] text-muted">
            {duration(leg.mins)} · {leg.km} km by road
          </p>
        </div>
      )}
    </li>
  );
}
