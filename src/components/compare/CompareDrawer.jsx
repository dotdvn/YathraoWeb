import { Scale, X } from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { useCompare } from "../../context/CompareContext";
import { inr, plural } from "../../lib/format";
import cx from "../../lib/cx";

const dash = (value) => (value == null || value === "" ? "Not published" : value);
const cell = (value) =>
  value == null || value === "" ? "Not published" : typeof value === "object" ? "Not published" : value;

const priceRangeLabel = {
  budget: "Budget",
  mid: "Mid-range",
  "mid-range": "Mid-range",
  upscale: "Upscale",
  splurge: "Splurge",
};

const fieldsFor = (item) => {
  const d = item.data || {};
  if (item.kind === "hotel") {
    return [
      {
        label: "Type",
        value: d.type ? String(d.type).replace(/\b\w/g, (letter) => letter.toUpperCase()) : "Not published",
      },
      { label: "Where", value: dash(d.location) },
      { label: "Rate a night", value: d.pricePerNight ? inr(d.pricePerNight) : "Not published" },
      { label: "Rating", value: d.rating ? `${Number(d.rating).toFixed(1)} / 5` : "Not rated" },
      { label: "Distance", value: d.distanceKm != null ? `${d.distanceKm} km from centre` : "Not published" },
      { label: "Amenities", value: d.amenities?.length ? d.amenities.slice(0, 6).join(" · ") : "Not published" },
      { label: "Price source", value: dash(d.priceNote || d.priceStatus) },
    ];
  }
  if (item.kind === "food") {
    return [
      { label: "Where", value: dash(d.destination) },
      { label: "Cuisine", value: d.cuisine?.length ? d.cuisine.join(" · ") : dash(d.category) },
      { label: "Diet", value: d.diet?.length ? d.diet.join(" · ") : "Not published" },
      { label: "Price", value: d.priceRange ? priceRangeLabel[d.priceRange] || d.priceRange : "Not published" },
      { label: "Typical spend", value: d.fee > 0 ? inr(d.fee) : "Not verified" },
      { label: "Rating", value: d.rating ? `${d.rating} / 5` : "No rating available" },
      { label: "Walk", value: d.distanceM != null ? `${d.distanceM} m` : "Not published" },
    ];
  }
  return [
    { label: "State", value: dash(d.state) },
    { label: "Best season", value: dash(d.season) },
    { label: "Ideal stay", value: d.idealNights ? `${d.idealNights} ${plural(d.idealNights, "night")}` : "Not published" },
    { label: "Stays from", value: d.fromPrice ? `${inr(d.fromPrice)} / night*` : "Not published" },
    { label: "Interests", value: d.tags?.length ? d.tags.join(" · ") : "Not published" },
    {
      label: "Getting there",
      value: d.gettingThere
        ? [d.gettingThere.air, d.gettingThere.rail, d.gettingThere.note].filter(Boolean).join(" · ") || "Not published"
        : "Not published",
    },
  ];
};

const KIND_LABEL = { hotel: "Stay", food: "Food", destination: "Destination" };

export default function CompareDrawer() {
  const { items, remove, clear, open, setOpen } = useCompare();

  if (!items.length) return null;

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 bottom-[62px] z-[65] px-3 lg:bottom-4 lg:px-6">
        <div className="pointer-events-auto mx-auto flex max-w-3xl flex-wrap items-center gap-2 rounded-[12px] border border-line bg-surface/97 p-2 shadow-lift backdrop-blur-sm">
          <span className="ml-1 flex items-center gap-1.5 text-[10px] font-bold tracking-[0.1em] text-muted uppercase">
            <Scale size={13} className="text-forest" /> Compare
          </span>
          <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
            {items.map((item) => (
              <span
                key={item.key}
                className="flex max-w-[190px] items-center gap-1 rounded-full border border-line bg-ground px-2 py-1 text-[10.5px] font-semibold text-ink"
              >
                <span className="truncate">{item.name}</span>
                <button
                  type="button"
                  onClick={() => remove(item.key)}
                  aria-label={`Remove ${item.name} from comparison`}
                  className="rounded-full text-muted transition-colors hover:text-terra"
                >
                  <X size={11} />
                </button>
              </span>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={clear}
              className="rounded-[6px] px-2 py-1 text-[10.5px] font-semibold text-muted transition-colors hover:text-ink"
            >
              Clear
            </button>
            <Button size="xs" onClick={() => setOpen(true)}>
              Compare {items.length}
            </Button>
          </div>
        </div>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Compare what you are considering"
        description="Only the facts each record actually publishes. Missing values stay missing instead of being guessed."
        size="lg"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-separate border-spacing-0 text-left text-[11.5px]">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 w-[112px] border-b border-line bg-surface px-2 py-2 text-[10px] font-bold tracking-[0.08em] text-muted uppercase">
                  Measure
                </th>
                {items.map((item) => (
                  <th key={item.key} className="border-b border-line px-2 py-2 align-bottom">
                    <span className="block text-[9.5px] font-bold tracking-[0.08em] text-sage-strong uppercase">
                      {KIND_LABEL[item.kind] || item.kind}
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-snug font-bold text-ink">{item.name}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {fieldsFor(items[0]).map((field, rowIndex) => (
                <tr key={field.label} className={rowIndex % 2 ? "bg-ground/40" : ""}>
                  <th
                    scope="row"
                    className={cx(
                      "sticky left-0 z-10 border-b border-line px-2 py-2 text-[10.5px] font-semibold text-muted",
                      rowIndex % 2 ? "bg-[#f4efe4]" : "bg-surface",
                    )}
                  >
                    {field.label}
                  </th>
                  {items.map((item) => (
                    <td key={item.key} className="border-b border-line px-2 py-2 align-top text-[11.5px] leading-snug text-ink">
                      {cell(fieldsFor(item)[rowIndex]?.value)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[10px] leading-relaxed text-muted">
          Rates marked “from” are curated starting estimates, not live availability. Ratings and reviews come from
          the record and may be missing. Confirm anything that matters before booking.
        </p>
      </Modal>
    </>
  );
}
