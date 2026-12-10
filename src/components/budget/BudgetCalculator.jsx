import { BedDouble, Bus, Car, IndianRupee, Plane, Ticket, TrainFront, UtensilsCrossed, Wallet, Zap } from "lucide-react";
import { budgetCategories } from "../../data/budget";
import { inr } from "../../lib/format";
import cx from "../../lib/cx";

const icons = {
  accommodation: BedDouble,
  transport: Bus,
  food: UtensilsCrossed,
  attractions: Ticket,
  local: Zap,
  other: Wallet,
};

const barTones = {
  forest: "bg-forest",
  sage: "bg-sage",
  terra: "bg-terra",
  gold: "bg-gold",
  muted: "bg-[#b3b8ae]",
  line: "bg-[#d8d5c8]",
};

export default function BudgetCalculator({ totals, values, onChange, locked, nights, travellers }) {
  const isLocked = (key) => Boolean(locked?.[key]);

  return (
    <section id="budget" className="scroll-mt-24">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow mb-2">Trip budget</p>
          <h2 className="text-[24px] leading-tight font-bold tracking-[-0.025em] text-ink sm:text-[28px]">
            Every rupee, in one place.
          </h2>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted">
            Change anything and the totals update immediately. Figures carry over from the stay and transport you
            picked above.
          </p>
        </div>
        <div className="rounded-[8px] border border-line bg-surface px-3 py-2 text-center">
          <p className="text-[10px] font-bold tracking-[0.1em] text-muted uppercase">Days</p>
          <p className="text-[16px] font-bold text-ink">{totals.days}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <div className="rounded-[12px] border border-line bg-surface p-4 sm:p-5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="budget-stay">
                Stay, per night
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] text-muted">₹</span>
                <input
                  id="budget-stay"
                  type="number"
                  min="0"
                  step="100"
                  className={cx("input pl-7", isLocked("accommodation") && "bg-ground/60 text-muted")}
                  value={values.accommodationPerNight}
                  onChange={(e) => onChange("accommodationPerNight", Number(e.target.value))}
                  readOnly={isLocked("accommodation")}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">
                {isLocked("accommodation") ? "From your selected stay" : "× " + nights + " nights"}
              </p>
            </div>

            <div>
              <label className="label flex items-center gap-1.5" htmlFor="budget-train">
                <TrainFront size={11} className="text-sage" /> Train tickets
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] text-muted">₹</span>
                <input
                  id="budget-train"
                  type="number"
                  min="0"
                  step="100"
                  className="input pl-7"
                  value={values.trainTotal ?? 0}
                  onChange={(e) => onChange("trainTotal", Number(e.target.value))}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">Everyone in the group, both ways</p>
            </div>

            <div>
              <label className="label flex items-center gap-1.5" htmlFor="budget-bus">
                <Bus size={11} className="text-sage" /> Bus tickets
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] text-muted">₹</span>
                <input
                  id="budget-bus"
                  type="number"
                  min="0"
                  step="100"
                  className="input pl-7"
                  value={values.busTotal ?? 0}
                  onChange={(e) => onChange("busTotal", Number(e.target.value))}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">Sleeper or semi-sleeper, per group</p>
            </div>

            <div>
              <label className="label flex items-center gap-1.5" htmlFor="budget-flight">
                <Plane size={11} className="text-sage" /> Flights
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] text-muted">₹</span>
                <input
                  id="budget-flight"
                  type="number"
                  min="0"
                  step="100"
                  className="input pl-7"
                  value={values.flightTotal ?? 0}
                  onChange={(e) => onChange("flightTotal", Number(e.target.value))}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">Return fares for the group</p>
            </div>

            <div>
              <label className="label flex items-center gap-1.5" htmlFor="budget-other-transport">
                <Car size={11} className="text-sage" /> Other transport
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] text-muted">₹</span>
                <input
                  id="budget-other-transport"
                  type="number"
                  min="0"
                  step="100"
                  className="input pl-7"
                  value={values.otherTransportTotal ?? 0}
                  onChange={(e) => onChange("otherTransportTotal", Number(e.target.value))}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">Ferries, shared cabs, airport transfers</p>
            </div>

            <div>
              <label className="label" htmlFor="budget-food">
                Food, per person a day
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] text-muted">₹</span>
                <input
                  id="budget-food"
                  type="number"
                  min="0"
                  step="50"
                  className="input pl-7"
                  value={values.foodPerPersonPerDay}
                  onChange={(e) => onChange("foodPerPersonPerDay", Number(e.target.value))}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">≈ {inr(totals.lines.food)} for {travellers} travellers</p>
            </div>

            <div>
              <label className="label" htmlFor="budget-attractions">
                Attractions, per person
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] text-muted">₹</span>
                <input
                  id="budget-attractions"
                  type="number"
                  min="0"
                  step="100"
                  className="input pl-7"
                  value={values.attractionsPerPerson}
                  onChange={(e) => onChange("attractionsPerPerson", Number(e.target.value))}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">Entry tickets for the whole trip</p>
            </div>

            <div>
              <label className="label" htmlFor="budget-local">
                Local travel, a day
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] text-muted">₹</span>
                <input
                  id="budget-local"
                  type="number"
                  min="0"
                  step="50"
                  className="input pl-7"
                  value={values.localPerDay}
                  onChange={(e) => onChange("localPerDay", Number(e.target.value))}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">Autos, metro, ferries</p>
            </div>

            <div>
              <label className="label" htmlFor="budget-other">
                Other &amp; buffer
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[12px] text-muted">₹</span>
                <input
                  id="budget-other"
                  type="number"
                  min="0"
                  step="100"
                  className="input pl-7"
                  value={values.otherTotal}
                  onChange={(e) => onChange("otherTotal", Number(e.target.value))}
                />
              </div>
              <p className="mt-1 text-[10px] text-muted">Shopping, tips, the unexpected</p>
            </div>
          </div>

          <div className="mt-4 border-t border-line pt-4">
            <label className="label flex items-center gap-1.5" htmlFor="budget-total">
              <IndianRupee size={11} className="text-sage" /> Total budget to stay within
            </label>
            <input
              id="budget-total"
              type="number"
              min="0"
              step="500"
              className="input"
              value={values.totalBudget}
              onChange={(e) => onChange("totalBudget", Number(e.target.value))}
            />
            <p className="mt-1 text-[10px] text-muted">
              Your own ceiling for the whole group. We compare it against the estimate on the right.
            </p>
          </div>
        </div>

        <div className="rounded-[12px] bg-forest p-5 text-cream">
          <p className="text-[10.5px] font-bold tracking-[0.16em] text-cream/70 uppercase">Estimated trip cost</p>
          <p className="mt-1.5 text-[34px] leading-none font-extrabold tracking-[-0.035em] text-cream">
            {inr(totals.total)}
          </p>
          <p className="mt-1.5 text-[11.5px] text-cream/75">
            for {travellers} {travellers === 1 ? "traveller" : "travellers"} · {totals.days}{" "}
            {totals.days === 1 ? "day" : "days"}
          </p>

          <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-y border-cream/15 py-4">
            <div>
              <p className="text-[10px] tracking-[0.08em] text-cream/70 uppercase">Per person</p>
              <p className="mt-0.5 text-[15px] font-bold text-cream">{inr(totals.perPerson)}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.08em] text-cream/70 uppercase">Daily average</p>
              <p className="mt-0.5 text-[15px] font-bold text-cream">{inr(totals.daily)}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.08em] text-cream/70 uppercase">Per person a day</p>
              <p className="mt-0.5 text-[15px] font-bold text-cream">{inr(totals.perPersonPerDay)}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-[0.08em] text-cream/70 uppercase">Remaining budget</p>
              <p
                className={cx(
                  "mt-0.5 text-[15px] font-bold",
                  totals.remaining < 0 ? "text-[#f0b48f]" : "text-[#a9c8a8]",
                )}
              >
                {totals.remaining < 0 ? `– ${inr(Math.abs(totals.remaining))}` : inr(totals.remaining)}
              </p>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            {budgetCategories.map((category) => {
              const Icon = icons[category.key];
              const amount = totals.lines[category.key] || 0;
              const share = totals.shares[category.key] || 0;
              return (
                <div key={category.key}>
                  <div className="flex items-center justify-between gap-3 text-[11.5px]">
                    <span className="flex items-center gap-1.5 text-cream/85">
                      <Icon size={12} className="text-cream/65" />
                      {category.label}
                    </span>
                    <span className="font-semibold text-cream">{inr(amount)}</span>
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-ground/12">
                    <div
                      className={cx("h-full rounded-full", barTones[category.tone] || "bg-sage")}
                      style={{ width: `${Math.max(share * 100, amount > 0 ? 2 : 0)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {totals.remaining < 0 ? (
            <p className="mt-4 rounded-[8px] bg-ground/10 px-3 py-2 text-[11px] leading-relaxed text-[#f6d3bd]">
              This plan is {inr(Math.abs(totals.remaining))} over your ceiling. Trim the stay or the transport
              first — they carry the most weight.
            </p>
          ) : (
            <p className="mt-4 rounded-[8px] bg-ground/10 px-3 py-2 text-[11px] leading-relaxed text-cream/80">
              You have {inr(totals.remaining)} of breathing room. A buffer of 10% of the trip is a sensible
              target.
            </p>
          )}
        </div>
      </div>

      <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
        Estimates only. Taxes, tips and peak-season surcharges vary; nothing here is a quote or a booking.
      </p>
    </section>
  );
}
