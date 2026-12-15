import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  ListChecks,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import { checklistTemplates } from "../data/checklistTemplates";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const CATEGORY_TONE = {
  Documents: "forest",
  Money: "sage",
  Health: "terra",
  Clothing: "neutral",
  Tech: "sage",
  Food: "terra",
  Comfort: "neutral",
  Safety: "forest",
  General: "neutral",
};

export default function Checklist() {
  useSeo({
    title: "Packing and Trip Checklist",
    description: "A practical checklist for documents, medicines, money and the day before you travel.",
    path: "/checklist",
    private: true,
  });

  const {
    trip,
    addChecklistItem,
    toggleChecklistItem,
    removeChecklistItem,
    applyChecklistTemplate,
  } = useTrip();
  const toast = useToast();
  const [label, setLabel] = useState("");
  const [category, setCategory] = useState("General");
  const [activeTemplate, setActiveTemplate] = useState(
    checklistTemplates[0]?.id || null,
  );

  const items = trip.checklist || [];
  const done = items.filter((item) => item.done).length;
  const percent = items.length ? Math.round((done / items.length) * 100) : 0;

  const grouped = useMemo(() => {
    const map = new Map();
    for (const item of items) {
      const key = item.category || "General";
      const list = map.get(key) || [];
      list.push(item);
      map.set(key, list);
    }
    return [...map.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [items]);

  const add = () => {
    if (!label.trim()) return;
    addChecklistItem({ label, category });
    setLabel("");
  };

  const seed = (template) => {
    applyChecklistTemplate(template.items);
    toast(
      `${template.label} list added. Anything you already had was left alone.`,
    );
  };

  return (
    <>
      <PageHeader
        eyebrow="Packing checklist"
        title="Leave nothing"
        accent="behind."
        description="Templates are starting points you can edit; every item is saved with this trip and synced when you are signed in. Nothing is added unless you choose it."
        breadcrumb={[
          { label: "Home", to: "/" },
          { label: "Command centre", to: "/command" },
          { label: "Checklist" },
        ]}
        action={
          <Button to="/command" variant="secondary" size="sm">
            <ListChecks size={13} /> Command centre
          </Button>
        }
        stats={[
          { label: "Packed", value: `${done} of ${items.length}` },
          { label: "Progress", value: `${percent}%` },
          { label: "Categories", value: grouped.length },
        ]}
      />

      <section className="mx-auto max-w-[1120px] px-5 py-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-4">
            <section className="rounded-[12px] border border-line bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="eyebrow mb-1">Progress</p>
                  <p className="stat-num">
                    {done}{" "}
                    <span className="font-sans text-[12.5px] font-semibold tracking-normal text-muted">
                      of {items.length} packed
                    </span>
                  </p>
                </div>
                <Badge
                  tone={percent === 100 && items.length ? "forest" : "neutral"}
                >
                  {percent}%
                </Badge>
              </div>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-line/60">
                <div
                  className={cx(
                    "h-full rounded-full transition-[width] duration-500",
                    percent === 100 ? "bg-forest" : "bg-sage-strong",
                  )}
                  style={{ width: `${percent}%` }}
                />
              </div>

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  className="input input-sm flex-1"
                  value={label}
                  onChange={(event) => setLabel(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") add();
                  }}
                  placeholder="Add an item — passport, adapter, medicines…"
                  aria-label="New checklist item"
                  maxLength={120}
                />
                <select
                  className="input input-sm sm:w-[150px]"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  aria-label="Item category"
                >
                  {Object.keys(CATEGORY_TONE).map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
                <Button size="sm" onClick={add} disabled={!label.trim()}>
                  <Plus size={13} /> Add
                </Button>
              </div>
            </section>

            {items.length ? (
              <div className="space-y-3">
                {grouped.map(([group, list]) => (
                  <section
                    key={group}
                    className="overflow-hidden rounded-[12px] border border-line bg-surface"
                  >
                    <div className="flex items-center justify-between gap-2 border-b border-line bg-ground/50 px-3.5 py-2">
                      <h2 className="font-display text-[19px] leading-none text-ink">
                        {group}
                      </h2>
                      <span className="text-[11px] text-muted">
                        {list.filter((item) => item.done).length}/{list.length}
                      </span>
                    </div>
                    <ul className="divide-y divide-line">
                      {list.map((item) => (
                        <li
                          key={item.id}
                          className="flex min-h-12 items-center gap-1.5 px-2 py-1 sm:gap-2.5 sm:px-3.5 sm:py-2"
                        >
                          <button
                            type="button"
                            onClick={() => toggleChecklistItem(item.id)}
                            aria-pressed={item.done}
                            aria-label={
                              item.done
                                ? `Uncheck ${item.label}`
                                : `Check ${item.label}`
                            }
                            className="flex h-11 w-11 shrink-0 items-center justify-center"
                          >
                            <span
                              className={cx(
                                "flex h-5 w-5 items-center justify-center rounded-[5px] border transition-colors",
                                item.done
                                  ? "border-forest bg-forest text-cream"
                                  : "border-line-strong bg-surface hover:border-sage",
                              )}
                            >
                              {item.done ? <Check size={12} /> : null}
                            </span>
                          </button>
                          <span
                            className={cx(
                              "min-w-0 flex-1 text-[12.5px] leading-snug sm:text-[12px]",
                              item.done
                                ? "text-muted line-through"
                                : "text-ink",
                            )}
                          >
                            {item.label}
                          </span>
                          <Badge
                            tone={CATEGORY_TONE[group] || "neutral"}
                            className="hidden sm:inline-flex"
                          >
                            {group}
                          </Badge>
                          <button
                            type="button"
                            onClick={() => removeChecklistItem(item.id)}
                            aria-label={`Remove ${item.label}`}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-terra"
                          >
                            <Trash2 size={14} />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={ListChecks}
                title="Your checklist is empty"
                action={
                  <Button size="sm" onClick={() => seed(checklistTemplates[0])}>
                    Add the general list
                  </Button>
                }
              >
                Pick a template, or type your first item above. Everything
                stays editable.
              </EmptyState>
            )}
          </div>

          <aside className="space-y-3">
            <section className="rounded-[12px] border border-line bg-surface p-4">
              <h2 className="flex items-center gap-1.5 font-display text-[20px] leading-tight text-ink">
                <Sparkles size={14} className="text-terra" /> Templates
              </h2>
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
                Adding a template only appends items you do not already have.
              </p>
              <div className="mt-3 space-y-1.5">
                {checklistTemplates.map((template) => {
                  const active = activeTemplate === template.id;
                  return (
                    <div
                      key={template.id}
                      className={cx(
                        "rounded-[8px] border p-2.5 transition-colors",
                        active
                          ? "border-sage/70 bg-sage-soft/40"
                          : "border-line bg-ground/40",
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveTemplate(template.id)}
                        className="block w-full text-left"
                        aria-pressed={active}
                      >
                        <span className="block text-[11.5px] font-semibold text-ink">
                          {template.label}
                        </span>
                        <span className="mt-0.5 block text-[11px] leading-snug text-muted">
                          {template.description}
                        </span>
                      </button>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] text-muted">
                          {template.items.length} items
                        </span>
                        <Button
                          size="sm"
                          variant={active ? "primary" : "secondary"}
                          onClick={() => seed(template)}
                        >
                          Add list
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="rounded-[12px] border border-line bg-forest-deep p-4 text-cream">
                <p className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.14em] text-cream/60 uppercase">
                  <CheckCircle2 size={12} /> Saved with the trip
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-cream/85">
                  Ticking an item updates the trip immediately. Your checklist
                  is included in the offline snapshot so it still opens without
                  a connection.
                </p>
                <Button to="/offline" variant="soft" size="sm" className="mt-3">
                  <RotateCcw size={12} /> Offline copy
                </Button>
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
