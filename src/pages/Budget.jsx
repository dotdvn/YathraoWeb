import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BedDouble,
  BusFront,
  IndianRupee,
  Landmark,
  PiggyBank,
  ShoppingBag,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import QuickExpense from "../components/budget/QuickExpense";
import BudgetStudio from "../components/budget/BudgetStudio";
import { budgetCategories, calculateBudget } from "../data/budget";
import { inr, nightsBetween, todayISO } from "../lib/format";
import { useTrip } from "../context/TripContext";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const ACTUAL_ROWS = [
  { key: "accommodation", label: "Accommodation", icon: BedDouble, plannedKey: "accommodation" },
  { key: "transport", label: "Transport", icon: BusFront, plannedKey: "transport" },
  { key: "food", label: "Food", icon: UtensilsCrossed, plannedKey: "food" },
  { key: "fees", label: "Entry fees", icon: Landmark, plannedKey: "attractions" },
  { key: "shopping", label: "Shopping", icon: ShoppingBag, plannedKey: "other" },
  { key: "emergency", label: "Emergency reserve", icon: PiggyBank, plannedKey: null },
];

const PLAN_FIELDS = [
  { key: "accommodationPerNight", label: "Accommodation / night", step: 250, group: "Accommodation" },
  { key: "foodPerPersonPerDay", label: "Food / person / day", step: 100, group: "Food" },
  { key: "attractionsPerPerson", label: "Entry tickets / person", step: 100, group: "Attractions" },
  { key: "localPerDay", label: "Local travel / day", step: 50, group: "Local travel" },
  { key: "trainTotal", label: "Trains, whole group", step: 250, group: "Transport" },
  { key: "busTotal", label: "Buses, whole group", step: 250, group: "Transport" },
  { key: "flightTotal", label: "Flights, whole group", step: 500, group: "Transport" },
  { key: "otherTransportTotal", label: "Other transport", step: 250, group: "Transport" },
  { key: "otherTotal", label: "Shopping & buffer", step: 250, group: "Other" },
];

const TONE_BAR = {
  forest: "bg-forest",
  sage: "bg-sage-strong",
  terra: "bg-terra",
  gold: "bg-gold",
  muted: "bg-muted/60",
  line: "bg-line-strong",
};

function MoneyInput({ id, label, value, onChange, step = 100 }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min="0"
        step={step}
        className="input"
        value={value ?? 0}
        onChange={(event) => onChange(Number(event.target.value) || 0)}
      />
    </div>
  );
}

export default function Budget() {
  useSeo({
    title: "Trip Budget: What the Journey Costs",
    description: "See what a trip costs line by line — stay, transport, food, entry and the running total — with per traveller and per day figures.",
    path: "/budget",
    private: true,
  });

  const {
    trip,
    setField,
    updateExpenses,
    setActualExpenses,
    setStay,
  } = useTrip();
  const [editingPlan, setEditingPlan] = useState(false);
  const [actualDraft, setActualDraft] = useState(() => ({ ...(trip.actualExpenses || {}) }));

  const nights = Math.max(0, nightsBetween(trip.startDate, trip.endDate || trip.startDate));
  const travellers = Math.max(1, Number(trip.travellers) || 1);

  const plan = useMemo(
    () =>
      calculateBudget({
        ...trip.expenses,
        nights,
        travellers,
        totalBudget: trip.budget,
        accommodationPerNight: trip.stay?.pricePerNight ?? trip.expenses.accommodationPerNight,
      }),
    [trip.expenses, trip.budget, trip.stay, nights, travellers],
  );

  const actual = useMemo(() => {
    const values = ACTUAL_ROWS.map((row) => Number(trip.actualExpenses?.[row.key]) || 0);
    const total = values.reduce((sum, value) => sum + value, 0);
    return { total, values, perPerson: total / travellers };
  }, [trip.actualExpenses, travellers]);

  const actualTotalWithReserve =
    actual.total + (Number(trip.actualExpenses?.emergency) || 0);

  const budgetCap = Number(trip.budget) || 0;
  const remaining = budgetCap - plan.total;
  const spentRemaining = budgetCap - actualTotalWithReserve;

  const overBudget = remaining < 0;
  const actualOverBudget = actualTotalWithReserve > budgetCap;
  const plannedPct = budgetCap ? Math.min(100, Math.round((plan.total / budgetCap) * 100)) : 0;
  const actualPct = budgetCap ? Math.min(100, Math.round((actualTotalWithReserve / budgetCap) * 100)) : 0;

  const expensiveCategories = budgetCategories
    .map((category) => ({
      category,
      value: plan.lines[category.key] || 0,
      share: plan.total ? (plan.lines[category.key] || 0) / plan.total : 0,
    }))
    .filter((row) => row.value > 0)
    .sort((a, b) => b.value - a.value);

  const saveActual = (key, value) => {
    setActualDraft((prev) => ({ ...prev, [key]: value }));
    setActualExpenses({ [key]: value });
  };

  const cheapestNightly = Math.max(
    0,
    Math.round(((Number(trip.expenses.accommodationPerNight) || 0) * 0.75) / 50) * 50,
  );

  return (
    <>
      <PageHeader
        eyebrow="Budget"
        title="What the trip costs,"
        accent="not what it might"
        description="Planned and actual in one place. Every line is editable, every total is arithmetic you can follow, and nothing is a quote."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Budget" }]}
        action={
          <>
            <QuickExpense label="Quick expense" />
            <Badge tone={overBudget || actualOverBudget ? "terra" : "forest"}>
              {overBudget || actualOverBudget ? "Over your ceiling" : "Inside your ceiling"}
            </Badge>
          </>
        }
        stats={[
          { label: "Planned", value: inr(plan.total) },
          { label: "Per person", value: inr(Math.round(plan.perPerson)) },
          { label: "Nights", value: nights },
          {
            label: overBudget ? "Over ceiling" : "Left",
            value: inr(Math.abs(remaining)),
          },
        ]}
      />

      <section className="mx-auto max-w-[1460px] px-5 py-7 lg:px-8">
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
          {[
            {
              label: "Planned total",
              value: inr(plan.total),
              note: `${nights} nights · ${travellers} ${travellers === 1 ? "traveller" : "travellers"}`,
              icon: Wallet,
            },
            {
              label: "Per person",
              value: inr(Math.round(plan.perPerson)),
              note: `${inr(Math.round(plan.perPersonPerDay))} a day each`,
              icon: IndianRupee,
            },
            {
              label: "Actual so far",
              value: inr(actual.total),
              note: `${inr(Math.round(actual.perPerson))} per person, shared evenly`,
              icon: PiggyBank,
            },
            {
              label: overBudget ? "Over budget" : "Left against ceiling",
              value: inr(Math.abs(remaining)),
              note: `${inr(plan.total)} planned vs ${inr(Number(trip.budget) || 0)} ceiling`,
              icon: Wallet,
            },
          ].map((stat) => (
            <div key={stat.label} className="surface p-3 sm:p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="label mb-0 text-[10px] leading-snug">{stat.label}</p>
                <stat.icon size={15} strokeWidth={1.7} className="mt-0.5 shrink-0 text-sage" />
              </div>
              <p className="mt-1.5 font-display text-[21px] leading-none tracking-[-0.01em] text-ink sm:text-[27px]">
                {stat.value}
              </p>
              <p className="mt-1.5 text-[11px] leading-snug text-muted sm:text-[10.5px]">{stat.note}</p>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <BudgetStudio
            plan={plan}
            budgetCap={budgetCap}
            travellers={travellers}
            days={nights + 1}
            entries={trip.expenseEntries || []}
            actualExpenses={trip.actualExpenses || {}}
          />
        </div>

        <div className="surface mt-5 p-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="label mb-0">Budget used</p>
              <p className="mt-1 text-[12px] text-muted">
                {budgetCap
                  ? `${inr(plan.total)} planned of ${inr(budgetCap)} · ${inr(Math.max(0, remaining))} left`
                  : "Set a ceiling in the trip header to see how much is left."}
              </p>
            </div>
            <p className={cx("text-[13px] font-bold", overBudget ? "text-[#a4471f]" : "text-forest")}>
              {budgetCap ? `${plannedPct}%` : "—"}
            </p>
          </div>
          <div className="bar-track mt-2.5">
            <div
              className={cx("h-full rounded-full transition-[width] duration-500", overBudget ? "bg-terra" : "bg-forest")}
              style={{ width: `${plannedPct}%` }}
            />
          </div>
          {actual.total ? (
            <div className="mt-3">
              <div className="flex items-center justify-between text-[10.5px] text-muted">
                <span>Actual recorded</span>
                <span className="font-semibold text-ink">{inr(actualTotalWithReserve)}</span>
              </div>
              <div className="bar-track mt-1.5 !bg-shell">
                <div
                  className={cx("h-full rounded-full", actualOverBudget ? "bg-terra" : "bg-sage")}
                  style={{ width: `${actualPct}%` }}
                />
              </div>
            </div>
          ) : null}
        </div>

        {overBudget || actualOverBudget ? (
          <div className="mt-4 flex flex-col gap-2 rounded-[10px] border border-terra/30 bg-terra-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-[12px] leading-relaxed text-[#7c4426]">
              <AlertTriangle size={15} className="mt-0.5 shrink-0" />
              <span>
                {overBudget
                  ? `The planned trip is ${inr(Math.abs(remaining))} over your ceiling.`
                  : `Actual spending is ${inr(Math.abs(spentRemaining))} over your ceiling.`}{" "}
                The arithmetic is right; the trade-offs are yours.
              </span>
            </p>
            <Button to="/stays" variant="secondary" size="sm">
              Cheaper stays <ArrowRight size={12} />
            </Button>
          </div>
        ) : null}

        <div className="mt-5 grid gap-5 lg:grid-cols-[1.45fr_0.85fr]">
          <div className="space-y-5">
            <section className="surface overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
                <div>
                  <h2 className="h-panel">Where the money goes</h2>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    Planned lines from your expenses, with the actual spend beside each.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingPlan((value) => !value)}
                  className="inline-flex min-h-11 items-center rounded-full border border-line px-3 text-[11.5px] font-semibold text-forest transition-colors hover:border-sage sm:min-h-0 sm:rounded-[6px] sm:px-2.5 sm:py-1 sm:text-[10.5px]"
                >
                  {editingPlan ? "Hide the line editor" : "Edit the plan"}
                </button>
              </div>

              <div className="divide-y divide-line">
                {budgetCategories.map((category) => {
                  const planned = plan.lines[category.key] || 0;
                  const actualRow = ACTUAL_ROWS.find((row) => row.plannedKey === category.key);
                  const spent = actualRow ? Number(trip.actualExpenses?.[actualRow.key]) || 0 : 0;
                  const share = plan.total ? planned / plan.total : 0;
                  const actualOver = spent > planned && planned > 0;
                  return (
                    <div key={category.key} className="px-4 py-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="block text-[12.5px] font-semibold text-ink">{category.label}</span>
                          <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">{category.hint}</span>
                        </div>
                        <div className="shrink-0 text-right">
                          <span className="block text-[13px] font-bold text-ink">{inr(planned)}</span>
                          <span className="mt-0.5 block text-[10.5px] text-muted">
                            {actualRow ? `actual ${inr(spent)}` : "no actual line"}
                          </span>
                        </div>
                      </div>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-shell">
                          <div
                            className={cx("h-full rounded-full", TONE_BAR[category.tone])}
                            style={{ width: `${Math.max(2, Math.round(share * 100))}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-[10px] tabular-nums text-muted">
                          {Math.round(share * 100)}%
                        </span>
                      </div>
                      {actualOver ? (
                        <p className="mt-1 text-[10px] text-[#a4471f]">
                          Actual is {inr(spent - planned)} above this planned line.
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {actual.total ? (
                <div className="border-t border-line px-4 py-3">
                  <p className="text-[10px] font-bold tracking-[0.12em] text-muted uppercase">
                    Actual split
                  </p>
                  <div className="mt-2 flex h-2 overflow-hidden rounded-full">
                    {ACTUAL_ROWS.map((row) => {
                      const value = Number(trip.actualExpenses?.[row.key]) || 0;
                      if (!value) return null;
                      return (
                        <div
                          key={row.key}
                          title={`${row.label}: ${inr(value)}`}
                          className="h-full bg-sage-strong first:rounded-l-full last:rounded-r-full"
                          style={{ width: `${(value / Math.max(1, actualTotalWithReserve)) * 100}%` }}
                        />
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[10.5px] text-muted">
                    {inr(actualTotalWithReserve)} spent including the emergency reserve.
                  </p>
                </div>
              ) : null}

              {editingPlan ? (
                <div className="border-t border-line bg-ground/50 p-4">
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <MoneyInput
                      id="budget-ceiling"
                      label="Trip ceiling, whole group"
                      value={trip.budget}
                      step={1000}
                      onChange={(value) => setField("budget", value)}
                    />
                    {PLAN_FIELDS.map((field) => (
                      <MoneyInput
                        key={field.key}
                        id={`plan-${field.key}`}
                        label={field.label}
                        value={trip.expenses[field.key]}
                        step={field.step}
                        onChange={(value) => updateExpenses({ [field.key]: value })}
                      />
                    ))}
                  </div>
                  {trip.stay?.pricePerNight ? (
                    <p className="mt-3 text-[10.5px] text-muted">
                      Accommodation is using the selected stay at {inr(trip.stay.pricePerNight)} a night,
                      not the line above.{" "}
                      {Math.round(trip.stay.pricePerNight * 0.75 / 50) * 50 < trip.stay.pricePerNight ? (
                        <button
                          type="button"
                          onClick={() =>
                            setStay({
                              ...trip.stay,
                              pricePerNight: Math.round((trip.stay.pricePerNight * 0.75) / 50) * 50,
                            })
                          }
                          className="font-semibold text-forest hover:underline"
                        >
                          Try a cheaper room (saves a planning estimate, not a real rate).
                        </button>
                      ) : null}
                    </p>
                  ) : null}
                  <p className="mt-2 text-[10px] text-muted">
                    Changes are saved into the trip document. A signed-in trip syncs to Firestore.
                  </p>
                </div>
              ) : null}
            </section>

            <section className="surface p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="h-panel">Actual spending</h2>
                  <p className="mt-0.5 text-[10.5px] text-muted">
                    What you really paid, split evenly across {travellers} travellers. Nothing here changes
                    the planned lines.
                  </p>
                </div>
                <Badge tone="neutral">{inr(actualTotalWithReserve)} recorded</Badge>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {ACTUAL_ROWS.map((row) => (
                  <MoneyInput
                    key={row.key}
                    id={`actual-${row.key}`}
                    label={row.label}
                    value={actualDraft[row.key] ?? trip.actualExpenses?.[row.key] ?? 0}
                    step={100}
                    onChange={(value) => saveActual(row.key, value)}
                  />
                ))}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <p className="text-[11px] text-muted">
                  Shared evenly: {inr(Math.round(actualTotalWithReserve / travellers))} per person.
                </p>
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <section className="surface p-4">
              <h2 className="h-panel">Biggest lines</h2>
              <div className="mt-3 space-y-2.5">
                {expensiveCategories.slice(0, 5).map((row) => (
                  <div key={row.category.key}>
                    <div className="flex items-baseline justify-between text-[11.5px]">
                      <span className="font-semibold text-ink">{row.category.label}</span>
                      <span className="tabular-nums text-muted">{inr(row.value)}</span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-shell">
                      <div
                        className={cx("h-full rounded-full", TONE_BAR[row.category.tone])}
                        style={{ width: `${Math.max(2, Math.round(row.share * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
                {!expensiveCategories.length ? (
                  <p className="text-[11.5px] text-muted">No planned lines yet.</p>
                ) : null}
              </div>
              <div className="mt-4 border-t border-line pt-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted">Planned daily average</span>
                  <span className="font-semibold text-ink">{inr(Math.round(plan.daily))}</span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span className="text-muted">Actual daily average</span>
                  <span className="font-semibold text-ink">
                    {inr(Math.round(actualTotalWithReserve / Math.max(1, plan.days)))}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between text-[11px]">
                  <span className="text-muted">Nights priced</span>
                  <span className="font-semibold text-ink">
                    {nights} {nights === 1 ? "night" : "nights"}
                  </span>
                </div>
              </div>
            </section>

            <section className="rounded-[10px] border border-line bg-surface p-4">
              <p className="eyebrow">Cheaper alternatives</p>
              <ul className="mt-2 space-y-2.5">
                {cheapestNightly > 0 && cheapestNightly < (Number(trip.expenses.accommodationPerNight) || 0) ? (
                  <li className="text-[11.5px] leading-relaxed text-muted">
                    A room at {inr(cheapestNightly)} a night instead of{" "}
                    {inr(Number(trip.expenses.accommodationPerNight) || 0)} would change the plan by{" "}
                    <span className="font-semibold text-forest">
                      {inr((Number(trip.expenses.accommodationPerNight) - cheapestNightly) * nights)}
                    </span>{" "}
                    over {nights} nights.{" "}
                    <Button to="/stays" variant="link" size="xs" className="inline-flex">
                      Compare stays
                    </Button>
                  </li>
                ) : (
                  <li className="text-[11.5px] leading-relaxed text-muted">
                    Pick a stay in the finder and the room price replaces the nightly estimate here.
                  </li>
                )}
                <li className="text-[11.5px] leading-relaxed text-muted">
                  One cheaper meal a day saves{" "}
                  <span className="font-semibold text-forest">
                    {inr(Math.round((Number(trip.expenses.foodPerPersonPerDay) || 0) * 0.3 * travellers * plan.days))}
                  </span>{" "}
                  on the plan.{" "}
                  <Button to="/eat" variant="link" size="xs" className="inline-flex">
                    Find affordable food
                  </Button>
                </li>
                <li className="text-[11.5px] leading-relaxed text-muted">
                  Every planned line is an assumption you can edit — the total follows immediately.
                </li>
              </ul>
            </section>

            <section className="rounded-[10px] border border-line bg-ground/60 p-4">
              <p className="text-[11.5px] leading-relaxed text-muted">
                <span className="font-bold text-ink">Source of these numbers:</span> your own trip
                expenses, the engine&rsquo;s arithmetic and the room rate you selected. Hotel taxes,
                provider fees and live fares are not included unless a provider states them.
              </p>
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
