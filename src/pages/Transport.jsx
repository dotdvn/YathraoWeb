import { useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  BusFront,
  CalendarDays,
  Check,
  Info,
  Plane,
  Ship,
  TrainFront,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import EmptyState from "../components/ui/EmptyState";
import {
  kochiLocalBoats,
  transportCities,
  transportCityBySlug,
  transportOptions,
} from "../data/transport";
import { duration, haversineKm, inr, todayISO } from "../lib/format";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import { loadPreferences } from "../lib/preferences";
import cx from "../lib/cx";

const MODE_ICON = {
  train: TrainFront,
  bus: BusFront,
  flight: Plane,
  ferry: Ship,
};

export default function Transport() {
  const { trip, setTransport } = useTrip();
  const toast = useToast();
  const preferences = useMemo(() => loadPreferences(), []);
  const destinationSlug = useMemo(() => {
    const needle = String(trip.destination || "").toLowerCase();
    return (
      transportCities.find((city) => needle.includes(city.name.toLowerCase()))?.slug ||
      transportCities.find((city) => city.slug.includes(needle))?.slug ||
      "fort-kochi"
    );
  }, [trip.destination]);

  const originSlug = useMemo(() => {
    const needle = String(trip.origin || "Thiruvalla").toLowerCase();
    return (
      transportCities.find((city) => needle.includes(city.name.toLowerCase()))?.slug || "thiruvalla"
    );
  }, [trip.origin]);

  const [from, setFrom] = useState(originSlug);
  const [to, setTo] = useState(destinationSlug);
  const [date, setDate] = useState(trip.startDate || todayISO(21));
  const [mode, setMode] = useState("all");

  const options = useMemo(() => transportOptions(from, to), [from, to]);
  const shown = mode === "all" ? options : options.filter((option) => option.mode === mode);

  const fromCity = transportCityBySlug(from);
  const toCity = transportCityBySlug(to);

  const stayDistance = useMemo(() => {
    if (!trip.stay?.lat || !toCity) return null;
    const km = haversineKm(toCity, trip.stay);
    return {
      km: Math.round(km * 10) / 10,
      mins: Math.round((km / 24) * 60 + 6),
      name: trip.stay.name,
    };
  }, [trip.stay, toCity]);

  const addToTrip = (option) => {
    setTransport(
      {
        id: option.id,
        operator: `${option.fromPoint.name} → ${option.toPoint.name}`,
        service: `${option.label} · planning option`,
        price: null,
        depart: null,
        arrive: null,
      },
      option.mode,
    );
    toast(`${option.label} route saved to the trip. No fare was invented — confirm on the provider.`);
  };

  const preferred = new Set(preferences.transport.map((item) => item.toLowerCase()));

  return (
    <>
      <PageHeader
        index="03"
        motif="Distances are real · durations are estimates"
        eyebrow="Getting there"
        title="How to actually"
        accent="make the trip"
        description="Rail, road and air compared on distance and honest travel time. No live timetable or fare provider is connected, so nothing here pretends to be a schedule."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Getting there" }]}
        action={<Badge tone="demo">Estimates only · no live fares</Badge>}
      />

      <section className="mx-auto max-w-[1560px] px-5 py-7 lg:px-8">
        <div className="surface p-4 sm:p-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1fr_auto_1fr_1fr_auto] lg:items-end">
            <div>
              <label className="label" htmlFor="transport-from">
                From
              </label>
              <select id="transport-from" className="input" value={from} onChange={(event) => setFrom(event.target.value)}>
                {transportCities.map((city) => (
                  <option key={city.slug} value={city.slug}>
                    {city.name}, {city.state}
                  </option>
                ))}
              </select>
            </div>
            <Button
              variant="secondary"
              size="md"
              onClick={() => {
                setFrom(to);
                setTo(from);
              }}
              aria-label="Swap origin and destination"
              className="lg:mb-0"
            >
              <ArrowLeftRight size={15} />
            </Button>
            <div>
              <label className="label" htmlFor="transport-to">
                To
              </label>
              <select id="transport-to" className="input" value={to} onChange={(event) => setTo(event.target.value)}>
                {transportCities.map((city) => (
                  <option key={city.slug} value={city.slug}>
                    {city.name}, {city.state}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label flex items-center gap-1.5" htmlFor="transport-date">
                <CalendarDays size={11} className="text-sage" /> Travel date
              </label>
              <input
                id="transport-date"
                type="date"
                className="input"
                min={todayISO()}
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-1 lg:pb-1">
              {["all", "train", "bus", "flight"].map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setMode(option)}
                  aria-pressed={mode === option}
                  className={cx(
                    "rounded-[6px] border px-2 py-1 text-[10.5px] font-semibold capitalize transition-colors",
                    mode === option
                      ? "border-forest bg-forest text-cream"
                      : "border-line text-muted hover:border-sage",
                  )}
                >
                  {option === "all" ? "All modes" : option}
                </button>
              ))}
            </div>
          </div>
          <p className="mt-3 border-t border-line pt-3 text-[10.5px] text-muted">
            The date is kept for your notes only — no provider is queried. Distances are real; durations use
            average speeds and are labelled as estimates.
          </p>
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-[1.55fr_0.75fr]">
          <div>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="text-[16px] font-bold text-ink">
                {fromCity?.name} → {toCity?.name}
              </h2>
              <p className="text-[11px] text-muted">
                {options[0]?.distanceKm ? `${options[0].distanceKm} km apart` : "Choose two different places"}
              </p>
            </div>

            {!shown.length ? (
              <div className="mt-3">
                <EmptyState icon={Info} title="No route to compare">
                  Choose a different origin or destination. The app only covers the cities it has records
                  for, rather than guessing a taxi across the country.
                </EmptyState>
              </div>
            ) : (
              <ul className="mt-3 space-y-3">
                {shown.map((option) => {
                  const Icon = MODE_ICON[option.mode] || Info;
                  const isPreferred = preferred.has(option.label.toLowerCase());
                  return (
                    <li key={option.id} className="surface overflow-hidden">
                      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sage-soft text-forest">
                          <Icon size={18} strokeWidth={1.7} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-[14px] font-bold text-ink">{option.label}</h3>
                            <Badge tone="neutral">Duration estimated</Badge>
                            <Badge tone="terra">Fare not connected</Badge>
                            {isPreferred ? (
                              <Badge tone="forest">
                                <Check size={9} /> Your preference
                              </Badge>
                            ) : null}
                          </div>
                          <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{option.why}</p>
                          <dl className="mt-2.5 grid gap-2 text-[11.5px] sm:grid-cols-2">
                            <div className="rounded-[7px] border border-line bg-cream/40 p-2">
                              <dt className="text-[9px] font-bold tracking-[0.1em] text-muted uppercase">
                                Board at
                              </dt>
                              <dd className="mt-0.5 font-semibold text-ink">{option.fromPoint.name}</dd>
                              <dd className="mt-0.5 text-[10px] leading-snug text-muted">
                                {option.fromPoint.note}
                              </dd>
                            </div>
                            <div className="rounded-[7px] border border-line bg-cream/40 p-2">
                              <dt className="text-[9px] font-bold tracking-[0.1em] text-muted uppercase">
                                Arrive at
                              </dt>
                              <dd className="mt-0.5 font-semibold text-ink">{option.toPoint.name}</dd>
                              <dd className="mt-0.5 text-[10px] leading-snug text-muted">
                                {option.toPoint.note}
                              </dd>
                            </div>
                          </dl>
                        </div>
                        <div className="shrink-0 sm:w-32 sm:text-right">
                          <p className="text-[20px] font-extrabold tracking-[-0.02em] text-forest">
                            {duration(option.estimateMins)}
                          </p>
                          <p className="text-[9.5px] text-muted">estimated door to door</p>
                          <p className="mt-1 text-[10px] text-muted">
                            Fare unavailable — check the provider
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-cream/40 px-4 py-2.5">
                        <p className="text-[10px] text-muted">
                          No seat availability or timetable is claimed here.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button size="xs" variant="secondary" onClick={() => addToTrip(option)}>
                            Save route to trip
                          </Button>
                          <Button
                            size="xs"
                            href={option.bookingUrl}
                            target="_blank"
                            rel="noreferrer noopener"
                          >
                            Search on provider
                            <ArrowUpRight size={11} />
                          </Button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <aside className="space-y-3">
            {stayDistance ? (
              <div className="surface p-4">
                <p className="eyebrow">Station to your stay</p>
                <p className="mt-1 text-[13px] font-semibold text-ink">{stayDistance.name}</p>
                <p className="mt-1 text-[11.5px] text-muted">
                  {stayDistance.km} km from {toCity?.name} centre · about {stayDistance.mins} min by road.
                  A taxi or auto is the realistic last leg with bags.
                </p>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${toCity?.lat},${toCity?.lng}&destination=${trip.stay.lat},${trip.stay.lng}&travelmode=driving`}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-forest hover:underline"
                >
                  Open directions <ArrowUpRight size={11} />
                </a>
              </div>
            ) : (
              <div className="rounded-[10px] border border-dashed border-line-strong bg-shell/50 p-4">
                <p className="text-[12px] font-semibold text-ink">No stay selected yet</p>
                <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                  Pick a bed in the stay finder and this panel will show the real station-to-hotel
                  distance.
                </p>
                <Button to="/stays" variant="secondary" size="sm" className="mt-2">
                  Find a stay
                </Button>
              </div>
            )}

            <div className="surface p-4">
              <p className="eyebrow">Around Kochi</p>
              <ul className="mt-2 space-y-2">
                {kochiLocalBoats.map((boat) => (
                  <li key={boat.id} className="border-t border-line pt-2 first:border-0 first:pt-0">
                    <p className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ink">
                      <Ship size={12} className="text-sage" /> {boat.from} → {boat.to}
                    </p>
                    <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{boat.note}</p>
                    <a
                      href={boat.bookingUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-forest hover:underline"
                    >
                      Check locally <ArrowUpRight size={10} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[10px] border border-line bg-terra-soft/60 p-4">
              <p className="text-[11.5px] leading-relaxed text-[#7c4426]">
                <span className="font-bold">Why no times?</span> Fares and schedules change daily. Until a
                rail or bus provider is connected, Yatrao would rather send you to the real search page than
                print a timetable it cannot verify.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
