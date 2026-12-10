import { Scale } from "lucide-react";
import { useCompare, compareKey } from "../../context/CompareContext";
import cx from "../../lib/cx";

/**
 * Small toggle that adds a record to the shared comparison tray. The caller
 * passes a plain, serialisable record: no live prices, no private data.
 */
export default function CompareButton({ kind, item, className, compact = false }) {
  const { toggle, isCompared } = useCompare();
  const key = compareKey(kind, item.id || item.slug);
  const active = isCompared(key);

  return (
    <button
      type="button"
      onClick={() =>
        toggle({
          key,
          kind,
          id: item.id || item.slug,
          name: item.name,
          data: item,
        })
      }
      aria-pressed={active}
      aria-label={active ? `Remove ${item.name} from comparison` : `Compare ${item.name}`}
      className={cx(
        "inline-flex items-center justify-center gap-1 rounded-full border font-semibold transition-colors",
        compact ? "h-7 w-7" : "h-7 px-2 text-[10px]",
        active
          ? "border-forest bg-forest text-cream"
          : "border-line bg-ground/95 text-forest hover:border-sage",
        className,
      )}
    >
      <Scale size={compact ? 12 : 11} />
      {compact ? null : active ? "Comparing" : "Compare"}
    </button>
  );
}
