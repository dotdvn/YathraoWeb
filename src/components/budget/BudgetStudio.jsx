import { useEffect, useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Sparkles, TrendingUp } from "lucide-react";
import { budgetCategories } from "../../data/budget";
import { inr, dateLabel } from "../../lib/format";
import cx from "../../lib/cx";

const TONE = {
  accommodation: "var(--color-forest)",
  transport: "var(--color-sage-strong)",
  food: "var(--color-terra)",
  attractions: "var(--color-gold)",
  local: "var(--color-muted)",
  other: "var(--color-line-strong)",
};

const ACTUAL_KEYS = {
  accommodation: "accommodation",
  transport: "transport",
  food: "food",
  attractions: "fees",
  local: null,
  other: "shopping",
};

/**
 * The visual budget studio: real numbers from the planner, drawn as an
 * animated category chart, a daily spend strip built from logged expenses and
 * a planned-vs-actual comparison. No sample figures are invented here.
 */
export default function BudgetStudio({
  plan,
  budgetCap = 0,
  travellers = 1,
  days = 1,
  entries = [],
  actualExpenses = {},
}) {
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDrawn(true), 80);
    return () => clearTimeout(timer);
  }, []);

  const categories = useMemo(
    () =>
      budgetCategories
        .map((category) => ({
          ...category,
          value: Number(plan.lines[category.key]) || 0,
          share: plan.total ? (Number(plan.lines[category.key]) || 0) / plan.total : 0,
        }))
        .filter((row) => row.value > 0)
        .sort((a, b) => b.value - a.value),
    [plan],
  );

  const daily = useMemo(() => {
    const byDate = new Map();
    for (const entry of entries) {
      const key = entry.date || "undated";
      byDate.set(key, (byDate.get(key) || 0) + (Number(entry.amount) || 0));
    }
    const rows = [...byDate.entries()]
      .filter(([key]) => key !== "undated")
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .slice(-14);
    const max = Math.max(1, ...rows.map(([, value]) => value));
    return { rows, max, plannedPerDay: plan.total / Math.max(1, days) };
  }, [entries, plan.total, days]);

  const remaining = budgetCap - plan.total;
  const usedPct = budgetCap ? Math.min(1, plan.total / budgetCap) : 0;
  const actualPct = budgetCap ? Math.min(1, Object.values(actualExpenses || {}).reduce((sum, value) => sum + (Number(value) || 0), 0) / budgetCap) : 0;

  const comparisons = categories.map((category) => {
    const actualKey = ACTUAL_KEYS[category.key];
    const actualValue = actualKey ? Number(actualExpenses?.[actualKey]) || 0 : 0;
    const diff = actualValue - category.value;
    return { ...category, actualValue, diff };
  });

  const circumference = 2 * Math.PI * 52;

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="surface p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="label mb-0">Where the money goes</p>
              <p className="mt-1 text-[11.5px] text-muted">
                {inr(plan.total)} planned across {categories.length} categories
              </p>
            </div>
            <TrendingUp size={15} className="text-sage" />
          </div>

          <ul className="mt-4 space-y-3">
            {categories.map((category, index) => (
              <li key={category.key}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className="flex items-center gap-2 text-[11.5px] font-semibold text-ink">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ background: TONE[category.key] || TONE.other }}
                      aria-hidden="true"
                    />
                    {category.label}
                    <span className="font-normal text-muted">{Math.round(category.share * 100)}%</span>
                  </p>
                  <p className="price text-[11.5px] font-semibold text-ink">{inr(category.value)}</p>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-ground">
                  <div
                    className="h-full rounded-full transition-[width] duration-700 ease-out"
                    style={{
                      width: drawn ? `${Math.max(2, category.share * 100)}%` : "0%",
                      background: TONE[category.key] || TONE.other,
                      transitionDelay: `${index * 70}ms`,
                    }}
                  />
                </div>
              </li>
            ))}
            {!categories.length ? (
              <li className="text-[12px] text-muted">Add dates and a budget to see the breakdown.</li>
            ) : null}
          </ul>
        </div>

        <div className="surface flex flex-col items-center justify-center gap-3 p-5">
          <div className="relative h-[132px] w-[132px]">
            <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" role="img" aria-label={`${Math.round(usedPct * 100)} percent of the budget planned`}>
              <circle cx="60" cy="60" r="52" fill="none" stroke="var(--color-cream)" strokeWidth="10" />
              <circle
                cx="60"
                cy="60"
                r="52"
                fill="none"
                stroke={remaining < 0 ? "var(--color-terra-strong)" : "var(--color-forest)"}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={drawn ? circumference * (1 - usedPct) : circumference}
                style={{ transition: "stroke-dashoffset 900ms cubic-bezier(0.22,0.61,0.36,1)" }}
              />
              {actualPct > 0 ? (
                <circle
                  cx="60"
                  cy="60"
                  r="42"
                  fill="none"
                  stroke="var(--color-terra)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 42}
                  strokeDashoffset={drawn ? 2 * Math.PI * 42 * (1 - actualPct) : 2 * Math.PI * 42}
                  style={{ transition: "stroke-dashoffset 900ms 160ms cubic-bezier(0.22,0.61,0.36,1)" }}
                />
              ) : null}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="price font-display text-[26px] leading-none text-ink">{Math.round(usedPct * 100)}%</p>
              <p className="mt-1 text-[9px] font-bold tracking-[0.12em] text-muted uppercase">of ceiling</p>
            </div>
          </div>
          <div className="w-full border-t border-line pt-3 text-center">
            <p className={cx("price text-[14px] font-bold", remaining < 0 ? "text-terra-strong" : "text-forest")}>
              {remaining < 0 ? `${inr(Math.abs(remaining))} over` : `${inr(remaining)} left`}
            </p>
            <p className="mt-0.5 text-[10px] text-muted">
              {inr(Math.round(plan.perPerson))} per traveller · {inr(Math.round(plan.daily))} a day
            </p>
          </div>
        </div>
      </div>

      <div className="surface p-4 sm:p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="label mb-0">Daily spending</p>
          <p className="text-[10.5px] text-muted">
            {daily.rows.length ? `Last ${daily.rows.length} logged ${daily.rows.length === 1 ? "day" : "days"}` : "Log an expense to build this"}
          </p>
        </div>

        {daily.rows.length ? (
          <>
            <div className="mt-4 flex h-[120px] items-end gap-1.5">
              {daily.rows.map(([date, value]) => {
                const pct = Math.max(4, Math.round((value / Math.max(daily.max, daily.plannedPerDay)) * 100));
                const over = value > daily.plannedPerDay;
                return (
                  <div key={date} className="group relative flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="pointer-events-none absolute -top-4 left-1/2 z-10 -translate-x-1/2 rounded border border-line bg-surface px-1 py-0.5 text-[9px] font-semibold whitespace-nowrap text-ink shadow-soft transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                      {inr(value)} · {dateLabel(date, { day: "numeric", month: "short" })}
                    </span>
                    <span
                      className={cx(
                        "w-full rounded-t-[3px] transition-[height] duration-700 ease-out",
                        over ? "bg-terra" : "bg-forest",
                      )}
                      style={{ height: drawn ? `${pct}%` : "0%" }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between border-t border-line pt-2 text-[10.5px] text-muted">
              <span>{dateLabel(daily.rows[0][0], { day: "numeric", month: "short" })}</span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-forest" aria-hidden="true" /> within daily plan
                <span className="h-2 w-2 rounded-sm bg-terra" aria-hidden="true" /> over
              </span>
              <span>{dateLabel(daily.rows[daily.rows.length - 1][0], { day: "numeric", month: "short" })}</span>
            </div>
            <p className="mt-1.5 text-[10px] text-muted">
              Planned pace is {inr(Math.round(daily.plannedPerDay))} a day for {days} {days === 1 ? "day" : "days"}.
            </p>
          </>
        ) : (
          <p className="mt-3 rounded-[8px] border border-dashed border-line px-3 py-6 text-center text-[11.5px] text-muted">
            Nothing logged yet. Use “Quick expense” after your first chai.
          </p>
        )}
      </div>

      <div className="surface overflow-hidden">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <p className="label mb-0">Planned vs actual</p>
          <span className="flex items-center gap-1 text-[9.5px] text-muted">
            <Sparkles size={11} className="text-terra" /> updated as you log
          </span>
        </div>
        {/* Phones get a stacked list. A four-column table cannot stay readable at 360px. */}
        <ul className="divide-y divide-line sm:hidden">
          {comparisons.map((row) => (
            <li key={row.key} className="px-4 py-3">
              <p className="flex items-center gap-2 text-[12.5px] font-semibold text-ink">
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: TONE[row.key] || TONE.other }}
                  aria-hidden="true"
                />
                {row.label}
              </p>
              <div className="mt-1.5 grid grid-cols-3 gap-2 text-[11px]">
                <div>
                  <span className="block text-muted">Planned</span>
                  <span className="price font-semibold text-ink">{inr(row.value)}</span>
                </div>
                <div>
                  <span className="block text-muted">Actual</span>
                  <span className="price font-semibold text-ink">{inr(row.actualValue)}</span>
                </div>
                <div>
                  <span className="block text-muted">Difference</span>
                  {row.actualValue === 0 ? (
                    <span className="text-muted">—</span>
                  ) : (
                    <span
                      className={cx(
                        "price inline-flex items-center gap-0.5 font-semibold",
                        row.diff > 0 ? "text-terra-strong" : "text-forest",
                      )}
                    >
                      {row.diff > 0 ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                      {inr(Math.abs(row.diff))}
                    </span>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="hidden overflow-x-auto sm:block">
        <table className="w-full text-[11.5px] sm:min-w-[420px]">
          <thead>
            <tr className="border-b border-line text-left text-[10px] font-bold tracking-[0.06em] text-muted uppercase sm:tracking-[0.1em]">
              <th className="px-2 py-2 font-bold sm:px-4">Category</th>
              <th className="px-2 py-2 text-right font-bold">Planned</th>
              <th className="px-2 py-2 text-right font-bold">Actual</th>
              <th className="px-2 py-2 text-right font-bold sm:px-4">Difference</th>
            </tr>
          </thead>
          <tbody>
            {comparisons.map((row) => (
              <tr key={row.key} className="border-b border-line/70 last:border-0">
                <td className="px-2 py-2 font-semibold text-ink sm:px-4">
                  <span className="flex items-center gap-2">
                    <span
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: TONE[row.key] || TONE.other }}
                      aria-hidden="true"
                    />
                    {row.label}
                  </span>
                </td>
                <td className="price px-2 py-2 text-right text-ink">{inr(row.value)}</td>
                <td className="price px-2 py-2 text-right text-ink">{inr(row.actualValue)}</td>
                <td className="px-2 py-2 text-right sm:px-4">
                  {row.actualValue === 0 ? (
                    <span className="text-[10px] text-muted">—</span>
                  ) : (
                    <span
                      className={cx(
                        "inline-flex items-center gap-0.5 font-semibold",
                        row.diff > 0 ? "text-terra-strong" : "text-forest",
                      )}
                    >
                      {row.diff > 0 ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
                      {inr(Math.abs(row.diff))}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        <p className="border-t border-line px-4 py-2 text-[10px] leading-relaxed text-muted">
          {travellers > 1 ? `Shared evenly across ${travellers} travellers. ` : ""}
          Actuals come from the expenses you logged, not from provider quotes.
        </p>
      </div>
    </div>
  );
}
