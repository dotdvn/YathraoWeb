import cx from "../../lib/cx";

const COPY = {
  live: {
    label: "Live rate",
    className: "border-forest/25 bg-sage-soft text-forest",
    title: "Returned by a booking provider within the last 15 minutes.",
  },
  cached: {
    label: "Cached rate",
    className: "border-line bg-ground text-ink/80",
    title: "A real provider rate that is more than 15 minutes old. Confirm before booking.",
  },
  estimated: {
    label: "Estimated",
    className: "border-terra/30 bg-terra-soft text-[#8a4a26]",
    title: "A curated sample rate. Not bookable and not a live offer.",
  },
  unavailable: {
    label: "No rate published",
    className: "border-line bg-ground/60 text-muted",
    title: "The data source does not publish a price for this property.",
  },
};

export default function PriceStatus({ status = "unavailable", className }) {
  const copy = COPY[status] || COPY.unavailable;
  return (
    <span
      title={copy.title}
      className={cx(
        "inline-flex items-center rounded-full border px-2 py-0.5 text-[9.5px] font-bold tracking-[0.06em] uppercase",
        copy.className,
        className,
      )}
    >
      {copy.label}
    </span>
  );
}
