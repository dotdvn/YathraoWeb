import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Bookmark,
  CheckCircle2,
  Clock,
  Compass,
  EyeOff,
  Footprints,
  GripVertical,
  IndianRupee,
  MapPin,
  MessageSquareText,
  Pin,
  Plus,
  SkipForward,
  Star,
  Trash2,
} from "lucide-react";
import { duration, inr } from "../../lib/format";
import { openingHours } from "../../data/placeInfo";
import cx from "../../lib/cx";
import FoodNearby from "./FoodNearby";
import StaysNearby from "./StaysNearby";

function NearbyCard({ item, onAdd, onPreview, onSave, onIgnore }) {
  const photo = Array.isArray(item.photos) ? item.photos[0] : null;
  return (
    <li className="rounded-[7px] border border-line bg-surface p-2">
      <div className="flex items-start gap-2">
        {photo ? (
          <img src={photo} alt="" className="h-9 w-9 shrink-0 rounded-[4px] object-cover" loading="lazy" />
        ) : (
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] bg-ground text-sage">
            <MapPin size={13} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="truncate text-[11.5px] font-bold text-ink">{item.name}</p>
            {item.rating ? (
              <span className="flex shrink-0 items-center gap-0.5 text-[9.5px] font-semibold text-muted">
                <Star size={9} className="fill-current text-[#c9a227]" />
                {item.rating}
              </span>
            ) : null}
          </div>
          <p className="text-[9px] tracking-[0.06em] text-muted uppercase">
            {item.category}
            {item.kind === "food" && String(item.category).toLowerCase() !== "food" ? " · food stop" : ""}
          </p>
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9.5px] text-muted">
        <span className="flex items-center gap-1">
          <Footprints size={9} /> {item.walkMins} min · {item.distanceM} m
        </span>
        <span className="flex items-center gap-1">
          <Clock size={9} /> {duration(item.visitMins || 45)}
        </span>
        <span className="flex items-center gap-1">
          <IndianRupee size={9} />
          {item.fee > 0 ? `${inr(item.fee)} entry` : "Free entry"}
        </span>
        <span>
          {item.openStatus === "verified"
            ? "Hours verified"
            : item.openStatus === "closed"
              ? "May be closed"
              : "Hours unverified"}
        </span>
      </div>

      <p className="mt-1 text-[9.5px] leading-snug text-muted">{item.why}</p>

      <div className="mt-1.5 flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => onAdd(item)}
          className="flex items-center gap-0.5 rounded-[5px] bg-forest px-1.5 py-0.5 text-[9.5px] font-semibold text-cream transition-colors hover:bg-forest/90"
        >
          <Plus size={9} /> Add to day
        </button>
        <button
          type="button"
          onClick={() => onPreview(item)}
          className="flex items-center gap-0.5 rounded-[5px] border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-forest transition-colors hover:border-sage hover:bg-sage-soft/40"
        >
          <MapPin size={9} /> Map
        </button>
        <button
          type="button"
          onClick={() => onSave(item)}
          className="flex items-center gap-0.5 rounded-[5px] border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest"
        >
          <Bookmark size={9} /> Save
        </button>
        <button
          type="button"
          onClick={() => onIgnore(item)}
          className="flex items-center gap-0.5 rounded-[5px] border border-line px-1.5 py-0.5 text-[9.5px] font-semibold text-muted transition-colors hover:border-terra hover:text-[#a4471f]"
        >
          <EyeOff size={9} /> Ignore
        </button>
      </div>
    </li>
  );
}

export default function StopRow({
  stop,
  dayId,
  index,
  total,
  leg,
  selected,
  dragging = false,
  onSelect,
  onUpdate,
  onRemove,
  onMove,
  onDragStart,
  onDrop,
  nearby = [],
  nearbyLoading = false,
  onAddNearby,
  onIgnoreNearby,
  onSaveNearby,
  onPreviewNearby,
  foodNearby = [],
  foodLoading = false,
  foodPreferences = null,
  selectedFood = [],
  staysNearby = [],
  currentStayId = null,
  compareStayIds = [],
  onSelectFood,
  onOptionalFood,
  onRemoveFood,
  onSaveStay,
  onCompareStay,
  onSelectStay,
}) {
  const [dragOver, setDragOver] = useState(false);
  const [noteOpen, setNoteOpen] = useState(Boolean(stop.notes));
  const [draft, setDraft] = useState(stop.notes || "");
  const [nearbyOpen, setNearbyOpen] = useState(false);

  useEffect(() => {
    if (!noteOpen) setDraft(stop.notes || "");
  }, [stop.notes, noteOpen]);

  const showNearby = !stop.isMeal && !stop.isRest;
  const hours = stop.attractionId ? openingHours[stop.attractionId] : null;

  return (
    <li className="relative">
      <div
        draggable
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move";
          try {
            event.dataTransfer.setData("text/plain", stop.id);
          } catch {
            /* older browsers can refuse custom drag data */
          }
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
          "group rounded-[10px] border bg-surface p-3 transition-[border-color,box-shadow,opacity,transform] hover:border-line-strong",
          selected ? "border-sage shadow-soft" : "border-line",
          dragOver && "border-forest ring-2 ring-sage/25",
          dragging && "is-dragging",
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
              <button type="button" onClick={() => onSelect(stop.id)} className="min-w-0 text-left">
                <span className="flex items-center gap-2">
                  <span
                    className={cx(
                      "flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold",
                      stop.isMeal || stop.isRest ? "bg-sage text-cream" : "bg-forest text-cream",
                    )}
                  >
                    {stop.isMeal ? "M" : stop.isRest ? "R" : index + 1}
                  </span>
                  <span className="truncate text-[13.5px] font-bold text-ink">{stop.name}</span>
                  {stop.tier === "major" ? (
                    <span className="shrink-0 rounded-full bg-forest/10 px-1.5 py-0.5 text-[8.5px] font-bold tracking-wide text-forest uppercase">
                      Major
                    </span>
                  ) : null}
                  {stop.pinned ? (
                    <span className="shrink-0 rounded-full bg-terra-soft px-1.5 py-0.5 text-[8.5px] font-bold tracking-wide text-terra-strong uppercase">
                      Pinned
                    </span>
                  ) : null}
                  {stop.visited ? (
                    <span className="shrink-0 rounded-full bg-sage-soft px-1.5 py-0.5 text-[8.5px] font-bold tracking-wide text-forest uppercase">
                      Visited
                    </span>
                  ) : null}
                  {stop.skipped ? (
                    <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[8.5px] font-bold tracking-wide text-muted uppercase">
                      Skipped
                    </span>
                  ) : null}
                </span>
                <span className="mt-1 block pl-7 text-[10.5px] tracking-[0.04em] text-muted uppercase">
                  {stop.category} · {stop.zoneName || stop.destination}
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
                  className="w-[74px] rounded-[6px] border border-line bg-ground/50 px-1.5 py-1 text-[11px] font-semibold text-ink focus:border-forest focus:outline-none"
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
                  onClick={() => onUpdate(dayId, stop.id, { pinned: !stop.pinned })}
                  aria-pressed={Boolean(stop.pinned)}
                  className={cx(
                    "rounded p-1 transition-colors",
                    stop.pinned
                      ? "bg-terra-soft text-terra-strong"
                      : "text-muted hover:bg-shell hover:text-ink",
                  )}
                  aria-label={stop.pinned ? `Unpin ${stop.name}` : `Pin ${stop.name}`}
                  title={stop.pinned ? "Pinned: regeneration keeps this stop" : "Pin this stop"}
                >
                  <Pin size={13} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdate(dayId, stop.id, { visited: !stop.visited, skipped: false })
                  }
                  aria-pressed={Boolean(stop.visited)}
                  className={cx(
                    "rounded p-1 transition-colors",
                    stop.visited
                      ? "bg-sage-soft text-forest"
                      : "text-muted hover:bg-shell hover:text-forest",
                  )}
                  aria-label={stop.visited ? `Mark ${stop.name} as not visited` : `Mark ${stop.name} as visited`}
                  title={stop.visited ? "Visited — tap to undo" : "Mark as visited"}
                >
                  <CheckCircle2 size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdate(dayId, stop.id, { skipped: !stop.skipped })}
                  aria-pressed={Boolean(stop.skipped)}
                  className={cx(
                    "rounded p-1 transition-colors",
                    stop.skipped
                      ? "bg-ground text-ink"
                      : "text-muted hover:bg-shell hover:text-ink",
                  )}
                  aria-label={stop.skipped ? `Unskip ${stop.name}` : `Skip ${stop.name}`}
                  title={stop.skipped ? "Skipped — restore it" : "Skip this stop without deleting it"}
                >
                  <SkipForward size={13} />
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
                {stop.isMeal
                  ? stop.fee > 0
                    ? (
                      <>
                        <IndianRupee size={9} />
                        {inr(stop.fee)} meal
                      </>
                    )
                    : "Meal cost unverified"
                  : stop.fee > 0
                    ? (
                      <>
                        <IndianRupee size={9} />
                        {inr(stop.fee)} entry
                      </>
                    )
                    : "Free entry"}
              </span>
              {hours ? (
                <span
                  className={cx(
                    "flex items-center gap-1",
                    hours.status === "verified" ? "text-forest" : "text-muted",
                  )}
                  title={hours.note || "Opening hours are not live in this build."}
                >
                  <Clock size={9} />
                  {hours.status === "verified" ? "Hours checked" : "Hours unverified"}
                </span>
              ) : null}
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
                  className="w-full resize-y rounded-[6px] border border-line bg-ground/40 px-2.5 py-2 text-[11.5px] leading-relaxed text-ink placeholder:text-muted/70 focus:border-forest focus:bg-surface focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>

        {showNearby && foodNearby.length > 0 ? (
          <FoodNearby
            items={foodNearby}
            loading={foodLoading}
            preferences={foodPreferences}
            selectedFood={selectedFood}
            onSelect={(slot, item) => onSelectFood(dayId, slot, item)}
            onOptional={(item) => onSelectFood(dayId, "optional", item)}
            onSave={onSaveNearby}
            onPreview={(item) => onPreviewNearby(dayId, item)}
            onIgnore={onIgnoreNearby}
            onRemove={(selected) => onRemoveFood(dayId, selected)}
          />
        ) : null}

        {showNearby && staysNearby.length > 0 ? (
          <StaysNearby
            items={staysNearby}
            currentStayId={currentStayId}
            compareIds={compareStayIds}
            onSelect={(stay) => onSelectStay(dayId, stay)}
            onCompare={(stay) => onCompareStay(dayId, stay)}
            onSave={(stay) => onSaveNearby(stay)}
            onPreview={(stay) => onPreviewNearby(dayId, stay)}
          />
        ) : null}

        {showNearby && nearby.length > 0 ? (
          <div className="mt-2 rounded-[8px] border border-dashed border-line-strong/70 bg-ground/25 px-2 py-1.5">
            <button
              type="button"
              onClick={() => setNearbyOpen((v) => !v)}
              aria-expanded={nearbyOpen}
              className="flex w-full items-center justify-between gap-2 text-[10.5px] font-semibold text-forest"
            >
              <span className="flex items-center gap-1.5">
                <Compass size={11} /> Explore nearby
                <span className="font-normal text-muted">({nearby.length})</span>
                {nearbyLoading ? <span className="font-normal text-muted">· loading live places…</span> : null}
              </span>
              <span className="text-[9.5px] text-muted">{nearbyOpen ? "Hide" : "Show"}</span>
            </button>
            {nearbyOpen ? (
              <ul className="mt-1.5 space-y-1.5">
                {nearby.map((item) => (
                  <NearbyCard
                    key={item.id}
                    item={item}
                    onAdd={onAddNearby}
                    onPreview={onPreviewNearby}
                    onSave={onSaveNearby}
                    onIgnore={onIgnoreNearby}
                  />
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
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
