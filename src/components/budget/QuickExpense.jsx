import { useState } from "react";
import { IndianRupee, Plus, Trash2, Wallet } from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { budgetCategories } from "../../data/budget";
import { useTrip } from "../../context/TripContext";
import { useToast } from "../../context/ToastContext";
import { dateLabel, inr, todayISO } from "../../lib/format";
import cx from "../../lib/cx";

const today = () => todayISO();

/**
 * Quick expense capture. The amount is added to the matching budget category,
 * so the Budget page and command centre see it immediately. It is the
 * traveller's own record — never a live price.
 */
export default function QuickExpense({ label = "Add expense", variant = "secondary", size = "sm", className }) {
  const { trip, addExpenseEntry, removeExpenseEntry } = useTrip();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState({
    amount: "",
    category: "food",
    paidBy: "",
    date: today(),
    notes: "",
    shared: true,
  });

  const entries = [...(trip.expenseEntries || [])].reverse();
  const total = entries.reduce((sum, entry) => sum + (Number(entry.amount) || 0), 0);

  const save = () => {
    const amount = Number(draft.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast("Enter an amount greater than zero.", "error");
      return;
    }
    addExpenseEntry({ ...draft, amount });
    toast(`${inr(amount)} recorded under ${budgetCategories.find((row) => row.key === draft.category)?.label || draft.category}.`);
    setDraft({ amount: "", category: draft.category, paidBy: draft.paidBy, date: today(), notes: "", shared: true });
    setOpen(false);
  };

  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)} className={className}>
        <Plus size={size === "xs" ? 11 : 13} /> {label}
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Record what you spent"
        description="This is added to your own budget record. It does not change any booking, availability or live price."
        footer={
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10.5px] text-muted">Previous entries are listed below and can be removed.</p>
            <Button size="sm" onClick={save}>Save expense</Button>
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="quick-amount">Amount (₹)</label>
            <div className="relative">
              <IndianRupee size={13} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input
                id="quick-amount"
                type="number"
                min="0"
                step="10"
                inputMode="decimal"
                className="input pl-8 text-[16px] font-semibold"
                value={draft.amount}
                onChange={(event) => setDraft((prev) => ({ ...prev, amount: event.target.value }))}
                placeholder="0"
                data-autofocus
              />
            </div>
          </div>
          <div>
            <label className="label" htmlFor="quick-category">Category</label>
            <select
              id="quick-category"
              className="input"
              value={draft.category}
              onChange={(event) => setDraft((prev) => ({ ...prev, category: event.target.value }))}
            >
              {budgetCategories.map((row) => (
                <option key={row.key} value={row.key}>{row.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="quick-date">Date</label>
            <input
              id="quick-date"
              type="date"
              className="input"
              value={draft.date}
              onChange={(event) => setDraft((prev) => ({ ...prev, date: event.target.value }))}
            />
          </div>
          <div>
            <label className="label" htmlFor="quick-paidby">Paid by (optional)</label>
            <input
              id="quick-paidby"
              className="input"
              value={draft.paidBy}
              onChange={(event) => setDraft((prev) => ({ ...prev, paidBy: event.target.value }))}
              placeholder="You, or a travel companion"
              maxLength={60}
            />
          </div>
          <div>
            <label className="label" htmlFor="quick-notes">Note (optional)</label>
            <input
              id="quick-notes"
              className="input"
              value={draft.notes}
              onChange={(event) => setDraft((prev) => ({ ...prev, notes: event.target.value }))}
              placeholder="Auto to the ferry, dinner…"
              maxLength={200}
            />
          </div>
          <label className="flex items-center gap-2 text-[11.5px] text-ink sm:col-span-2">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[#214c3b]"
              checked={draft.shared}
              onChange={(event) => setDraft((prev) => ({ ...prev, shared: event.target.checked }))}
            />
            Shared cost across the group
          </label>
        </div>

        <div className="mt-4 rounded-[9px] border border-line bg-ground/50 p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
              <Wallet size={12} className="text-sage-strong" /> Recorded so far
            </p>
            <p className="text-[12px] font-bold text-ink">{inr(total)}</p>
          </div>
          {entries.length ? (
            <ul className="mt-2 max-h-[220px] space-y-1.5 overflow-y-auto">
              {entries.slice(0, 12).map((entry) => (
                <li key={entry.id} className="flex items-center gap-2 rounded-[6px] bg-surface px-2 py-1.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] font-semibold text-ink">
                      {budgetCategories.find((row) => row.key === entry.category)?.label || entry.category}
                      {entry.notes ? ` · ${entry.notes}` : ""}
                    </span>
                    <span className="block text-[10.5px] text-muted">
                      {entry.date ? dateLabel(entry.date) : "No date"}
                      {entry.paidBy ? ` · ${entry.paidBy}` : ""}
                      {entry.shared ? " · shared" : ""}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] font-bold text-ink">{inr(entry.amount)}</span>
                  <button
                    type="button"
                    onClick={() => removeExpenseEntry(entry.id)}
                    aria-label={`Remove ${inr(entry.amount)} expense`}
                    className="shrink-0 rounded p-1 text-muted transition-colors hover:text-terra"
                  >
                    <Trash2 size={11} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className={cx("mt-2 text-[10.5px] text-muted")}>No entries yet. The first one appears here.</p>
          )}
        </div>
      </Modal>
    </>
  );
}
