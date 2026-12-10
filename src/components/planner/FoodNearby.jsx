import { useMemo, useState } from "react";
import {
  Bookmark,
  Check,
  Clock,
  Compass,
  EyeOff,
  IndianRupee,
  MapPin,
  Star,
  Utensils,
} from "lucide-react";
import { duration, inr } from "../../lib/format";
import cx from "../../lib/cx";

const SORTS = [
  { id: "nearest", label: "Nearest" },
  { id: "rating", label: "Rating" },
  { id: "price", label: "Price" },
];

const SLOTS = [
  { id: "breakfast", label: "Breakfast" },
  { id: "lunch", label: "Lunch" },
  { id: "snack", label: "Evening snacks" },
  { id: "dinner", label: "Dinner" },
];

const PRICE_LABEL = { cheap: "Cheap", moderate: "Moderate", premium: "Premium" };

function FoodCard({ item, selected, onSelect, onOptional, onSave, onPreview, onIgnore, onRemove }) {
  const photo = Array.isArray(item.photos) ? item.photos[0] : null;
  const tags = [...(item.cuisine || []), ...(item.diet || [])].slice(0, 4);
  const price = item.fee ?? item.pricePerNight ?? null;
  return (
    <li
      className={cx(
        "rounded-[8px] border bg-surface p-2 transition-colors",
        selected ? "border-forest ring-1 ring-sage/40" : "border-line",
      )}
    >
      <div className="flex items-start gap-2">
        {photo ? (
          <img src={photo} alt="" className="h-10 w-10 shrink-0 rounded-[5px] object-cover" loading="lazy" />
        ) : (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[5px] bg-ground text-sage">
            <Utensils size={14} />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-[11.5px] font-bold text-ink">{item.name}</p>
              <p className="text-[9px] tracking-[0.05em] text-muted uppercase">
                {item.cuisine?.length ? item.cuisine.join(" · ") : item.category}
                {item.priceRange ? ` · ${PRICE_LABEL[item.priceRange] || item.priceRange}` : ""}
              </p>
            </div>
            {selected ? (
              <span className="flex shrink-0 items-center gap-0.5 rounded-full bg-forest px-1.5 py-0.5 text-[8.5px] font-bold text-cream uppercase">
                <Check size={8} /> {selected.mealType === "optional" ? "Optional" : selected.mealType}
              </span>
            ) : item.rating ? (
              <span className="flex shrink-0 items-center gap-0.5 text-[9.5px] font-semibold text-muted">
                <Star size={9} className="fill-current text-[#c9a227]" />
                {item.rating}
                {item.reviewCount ? <span className="font-normal">({item.reviewCount})</span> : null}
              </span>
            ) : null}
          </div>
          {tags.length ? (
            <p className="mt-0.5 flex flex-wrap gap-1">
              {tags.map((tag) => (
                <span key={tag} className="rounded-full bg-sage-soft/60 px-1.5 py-0.5 text-[8.5px] font-semibold text-forest">
                  {tag}
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9.5px] text-muted">
        <span>{item.walkMins} min walk · {item.distanceM} m</span>
        <span className="flex items-center gap-0.5">
          <Clock size={9} /> {duration(item.visitMins || 45)}
        </span>
        <span className="flex items-center gap-0.5">
          {price != null && price > 0 ? (
            <>
              <IndianRupee size={9} />
              {inr(price)}
            </>
          ) : (
            "Price unverified"
          )}
        </span>
        <span>
          {item.openStatus === "verified"
            ? "Hours verified"
            : item.openStatus === "osm-hours"
              ? "OSM hours listed"
              : item.openStatus === "closed"
                ? "May be closed"
                : "Hours unverified"}
        </span>
        {item.rating ? <span>{item.rating}★{item.reviewCount ? ` · ${item.reviewCount} reviews` : ""}</span> : null}
      </div>

      <p className="mt-1 text-[9.5px] leading-snug text-muted">{item.why}</p>

      {selected ? (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <span className="text-[9px] text-muted">Change slot:</span>
          {SLOTS.map((slot) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => onSelect(slot.id, item)}
              className={cx(
                "rounded-[5px] border px-1.5 py-0.5 text-[9px] font-semibold transition-colors",
                selected.mealType === slot.id
                  ? "border-forest bg-forest text-cream"
                  : "border-line text-forest hover:border-sage",
              )}
            >
              {slot.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onRemove(selected)}
            className="rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-[#a4471f] transition-colors hover:border-terra"
          >
            Remove
          </button>
        </div>
      ) : (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          <span className="text-[9px] font-semibold text-muted">Add to:</span>
          {SLOTS.map((slot) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => onSelect(slot.id, item)}
              className="rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-forest transition-colors hover:border-sage hover:bg-sage-soft/40"
            >
              {slot.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onOptional(item)}
            className="rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest"
          >
            Optional stop
          </button>
        </div>
      )}

      <div className="mt-1 flex flex-wrap gap-1">
        <button
          type="button"
          onClick={() => onSave(item)}
          className="flex items-center gap-0.5 rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest"
        >
          <Bookmark size={9} /> Save
        </button>
        <button
          type="button"
          onClick={() => onPreview(item)}
          className="flex items-center gap-0.5 rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-forest transition-colors hover:border-sage"
        >
          <MapPin size={9} /> Map
        </button>
        <button
          type="button"
          onClick={() => onIgnore(item)}
          className="flex items-center gap-0.5 rounded-[5px] border border-line px-1.5 py-0.5 text-[9px] font-semibold text-muted transition-colors hover:border-terra hover:text-[#a4471f]"
        >
          <EyeOff size={9} /> Ignore
        </button>
      </div>
    </li>
  );
}

export default function FoodNearby({
  items = [],
  loading = false,
  preferences = null,
  selectedFood = [],
  defaultOpen = false,
  onSelect,
  onOptional,
  onSave,
  onPreview,
  onIgnore,
  onRemove,
}) {
  const [open, setOpen] = useState(defaultOpen);
  const [sort, setSort] = useState("nearest");
  const [cuisine, setCuisine] = useState("all");

  const cuisines = useMemo(
    () => [...new Set(items.flatMap((item) => item.cuisine || []))].sort(),
    [items],
  );

  const rows = useMemo(() => {
    let list = cuisine === "all" ? [...items] : items.filter((item) => (item.cuisine || []).includes(cuisine));
    if (sort === "nearest") list.sort((a, b) => a.distanceM - b.distanceM);
    if (sort === "rating") list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sort === "price") list.sort((a, b) => (a.fee ?? 1e9) - (b.fee ?? 1e9));
    return list;
  }, [items, cuisine, sort]);

  if (!items.length && !loading) return null;
  const selectedNow = selectedFood.filter(Boolean);

  return (
    <div className="mt-2 rounded-[8px] border border-dashed border-line-strong/70 bg-ground/20 px-2 py-1.5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-[10.5px] font-semibold text-forest"
      >
        <span className="flex items-center gap-1.5">
          <Compass size={11} /> Food &amp; Cafés Nearby
          <span className="font-normal text-muted">({items.length})</span>
          {loading ? <span className="font-normal text-muted">· loading live food…</span> : null}
          {selectedNow.length ? (
            <span className="rounded-full bg-forest/10 px-1.5 py-0.5 text-[8.5px] font-bold text-forest">
              {selectedNow.length} selected
            </span>
          ) : null}
        </span>
        <span className="text-[9.5px] text-muted">{open ? "Hide" : "Show"}</span>
      </button>

      {open ? (
        <>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <label className="sr-only" htmlFor={`food-cuisine-${items[0]?.id || "x"}`}>
              Filter cuisine
            </label>
            <select
              id={`food-cuisine-${items[0]?.id || "x"}`}
              value={cuisine}
              onChange={(event) => setCuisine(event.target.value)}
              className="rounded-[5px] border border-line bg-surface px-1.5 py-0.5 text-[9.5px] text-ink"
            >
              <option value="all">All cuisines</option>
              {cuisines.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
            <div className="flex gap-0.5">
              {SORTS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSort(option.id)}
                  className={cx(
                    "rounded-[5px] border px-1.5 py-0.5 text-[9px] font-semibold transition-colors",
                    sort === option.id
                      ? "border-forest bg-forest text-cream"
                      : "border-line text-muted hover:border-sage hover:text-forest",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {preferences && Object.values(preferences).some((list) => list?.length) ? (
              <span className="text-[9px] text-muted">Personalised by your food preferences</span>
            ) : null}
          </div>

          <ul className="mt-1.5 space-y-1.5">
            {rows.map((item) => (
              <FoodCard
                key={item.id}
                item={item}
                selected={selectedNow.find((stop) => stop.attractionId === item.id) || null}
                onSelect={onSelect}
                onOptional={onOptional}
                onSave={onSave}
                onPreview={onPreview}
                onIgnore={onIgnore}
                onRemove={onRemove}
              />
            ))}
          </ul>
          <p className="mt-1 text-[9px] leading-relaxed text-muted">
            Suggestions only — nothing is added until you choose a slot. Ratings, prices and hours appear only when
            the data source supplies them.
          </p>
        </>
      ) : null}
    </div>
  );
}
