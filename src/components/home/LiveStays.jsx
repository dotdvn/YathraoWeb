import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, MapPin, RefreshCw, Star } from "lucide-react";
import SectionHeading from "../ui/SectionHeading";
import PriceStatus from "../stays/PriceStatus";
import Skeleton from "../ui/Skeleton";
import Button from "../ui/Button";
import { apiGet } from "../../lib/api";
import { inr, todayISO } from "../../lib/format";

const PLACE = "Fort Kochi";
const NIGHTS = 3;
const CHECK_IN = todayISO(21);
const CHECK_OUT = todayISO(24);
const STAYS_LINK = `/stays?${new URLSearchParams({
  dest: PLACE,
  checkIn: CHECK_IN,
  checkOut: CHECK_OUT,
  guests: "2",
})}`;

function useLiveStays() {
  const [state, setState] = useState({ status: "loading", stays: [], meta: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState({ status: "loading", stays: [], meta: null });
    apiGet(
      "/accommodations/search",
      {
        destination: PLACE,
        checkIn: CHECK_IN,
        checkOut: CHECK_OUT,
        adults: 2,
        rooms: 1,
        sort: "price",
        radiusKm: 10,
      },
      controller.signal,
    )
      .then((data) => {
        const stays = (data.accommodations || []).filter((stay) =>
          Number.isFinite(stay?.price?.total),
        );
        setState({ status: "ready", stays, meta: data.meta || null });
      })
      .catch((err) => {
        if (err.name === "AbortError") return;
        setState({ status: "error", stays: [], meta: null, error: err });
      });
    return () => controller.abort();
  }, [attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}

function LiveStayCard({ stay, index }) {
  const total = stay.price.total;
  const perNight = stay.price.perNight ?? Math.round(total / NIGHTS);
  const photo = stay.images?.[0]?.url;

  return (
    <article className="group flex flex-col overflow-hidden rounded-[14px] border border-line bg-surface transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-sage/60 hover:shadow-lift">
      <div className="relative aspect-[16/10] overflow-hidden bg-shell">
        {photo ? (
          <img
            src={photo}
            alt={`${stay.name} in ${stay.city}`}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-sage-soft via-shell to-ground" />
        )}
        <span className="absolute top-3 left-3 rounded-full bg-ground/95 px-2.5 py-1 text-[10px] font-bold tracking-[0.08em] text-ink uppercase">
          {stay.city || PLACE}
        </span>
        <span className="absolute top-3 right-3">
          <PriceStatus status={stay.price.status} />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-[14.5px] leading-snug font-bold tracking-[-0.01em] text-ink">
            {stay.name}
          </h3>
          <span className="mt-0.5 shrink-0 font-display text-[17px] leading-none text-sage/80">
            0{index + 1}
          </span>
        </div>

        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-muted">
          {stay.rating ? (
            <span className="inline-flex items-center gap-1">
              <Star size={10} className="fill-gold text-gold" />
              {Number(stay.rating).toFixed(1)}
              {stay.reviews ? ` (${stay.reviews})` : ""}
            </span>
          ) : (
            <span>Not yet rated</span>
          )}
          {Number.isFinite(stay.distanceKm) && (
            <>
              <span className="text-line-strong">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin size={10} />
                {stay.distanceKm.toFixed(1)} km from centre
              </span>
            </>
          )}
        </p>

        <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-3.5">
          <p className="text-[18px] font-extrabold tracking-[-0.02em] text-forest">
            {inr(total)}
            <span className="block text-[10.5px] font-semibold tracking-normal text-muted">
              {NIGHTS} nights · {inr(perNight)}/night
            </span>
          </p>
          <Link
            to={STAYS_LINK}
            className="mb-0.5 inline-flex items-center gap-1 text-[11.5px] font-semibold text-forest hover:underline"
          >
            View dates
            <ArrowUpRight size={13} />
          </Link>
        </div>
      </div>
    </article>
  );
}

/** Two rooms from the same live result set, compared on price and distance. */
function RateComparison({ stays }) {
  const withDistance = stays.filter((stay) => Number.isFinite(stay.distanceKm));
  if (withDistance.length < 2) return null;

  const cheapest = withDistance.reduce((a, b) => (b.price.total < a.price.total ? b : a));
  const closest = withDistance.reduce((a, b) =>
    b.distanceKm < a.distanceKm ? b : a,
  );
  const sameRoom = cheapest.id === closest.id;
  const difference = closest.price.total - cheapest.price.total;
  const minutesSaved = Math.max(
    0,
    Math.round((cheapest.distanceKm - closest.distanceKm) * 12),
  );

  return (
    <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
      <div className="grid items-center gap-9 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
        <div className="relative overflow-hidden rounded-[14px] border border-line">
          <img
            src="/images/nets-sunset.jpg"
            alt="Chinese fishing nets silhouetted against a Kochi sunset"
            loading="lazy"
            className="aspect-[4/3] w-full object-cover"
          />
          <div className="absolute inset-x-3 bottom-3 rounded-[10px] border border-line bg-surface/95 p-3.5 backdrop-blur-sm sm:inset-x-4 sm:bottom-4 sm:p-4">
            <p className="eyebrow">
              {PLACE} · {NIGHTS} nights, two people
            </p>
            <dl className="mt-2.5 divide-y divide-line">
              <div className="flex items-baseline justify-between gap-3 pb-2">
                <dt className="min-w-0 text-[12px] text-ink">
                  <span className="line-clamp-1">{cheapest.name}</span>
                  <span className="text-muted">
                    {cheapest.distanceKm.toFixed(1)} km to the centre · cheapest
                  </span>
                </dt>
                <dd className="shrink-0 text-[13px] font-bold text-ink">
                  {inr(cheapest.price.total)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 pt-2">
                <dt className="min-w-0 text-[12px] text-ink">
                  <span className="line-clamp-1">
                    {sameRoom ? "Same property, same room" : closest.name}
                  </span>
                  <span className="text-muted">
                    {closest.distanceKm.toFixed(1)} km to the centre · closest
                  </span>
                </dt>
                <dd className="shrink-0 text-[13px] font-bold text-ink">
                  {inr(closest.price.total)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 pt-2">
                <dt className="text-[12px] font-semibold text-forest">
                  {sameRoom
                    ? "Cheapest is also the closest"
                    : difference >= 0
                      ? "Closer costs more, by"
                      : "Closer is also cheaper, by"}
                </dt>
                <dd className="text-[13px] font-bold text-forest">
                  {sameRoom ? "—" : inr(Math.abs(difference))}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div>
          <p className="eyebrow mb-2.5">The honest comparison</p>
          <h2 className="text-[26px] leading-[1.15] font-bold tracking-[-0.025em] text-ink sm:text-[30px]">
            Is the cheaper room actually cheaper?
          </h2>
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted text-pretty">
            {sameRoom ? (
              <>
                In today&rsquo;s rates the lowest total is also the closest to the centre, so there is no
                trade-off to weigh. When that is not true, both columns appear here.
              </>
            ) : (
              <>
                These two properties are in the same search, for the same three nights. One is cheaper;
                the other is {Math.max(1, Math.round(Math.abs(closest.distanceKm - cheapest.distanceKm) * 12))}{" "}
                minutes closer on foot. {minutesSaved > 0 && difference >= 0
                  ? `You pay ${inr(difference)} more to save ${minutesSaved} minutes per walk.`
                  : "Right now the closer room is also the better value."}
              </>
            )}
          </p>
          <ul className="mt-5 space-y-2.5">
            {[
              "Nightly rate against the total for your dates",
              "Walking time to the sights you actually came for",
              "Only rates a provider published, labelled live or cached",
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-[13px] text-ink/80">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-terra" />
                {item}
              </li>
            ))}
          </ul>
          <Button to={STAYS_LINK} variant="secondary" size="md" className="mt-6">
            Compare stays in {PLACE}
            <ArrowUpRight size={15} />
          </Button>
        </div>
      </div>
    </section>
  );
}

export default function LiveStays() {
  const { status, stays, meta, retry } = useLiveStays();
  const featured = stays.slice(0, 3);
  const provider = meta?.providers?.find((item) => item.id === "serpapi")?.label;

  return (
    <>
      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <SectionHeading
          eyebrow="Live tonight"
          title="Real rooms, with the total already worked out"
          description={`Fetched from Google Hotels for ${PLACE}, ${NIGHTS} nights for two. The price you see is the price for the stay, not a teaser nightly rate.`}
          action={{ label: "Search any destination", to: STAYS_LINK }}
        />

        {status === "loading" && (
          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <div key={index} className="rounded-[14px] border border-line bg-surface p-3">
                <Skeleton className="aspect-[16/10] w-full rounded-[10px]" />
                <Skeleton className="mt-4 h-4 w-3/4" />
                <Skeleton className="mt-2 h-3 w-1/2" />
                <Skeleton className="mt-6 h-6 w-1/3" />
              </div>
            ))}
          </div>
        )}

        {status === "error" && (
          <div className="mt-7 rounded-[14px] border border-line bg-surface p-6 sm:p-8">
            <p className="text-[14px] font-bold text-ink">Live rates are not answering right now.</p>
            <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-muted">
              The provider did not return prices in time. Nothing is shown rather than an invented figure.
            </p>
            <Button variant="secondary" size="sm" className="mt-4" onClick={retry}>
              <RefreshCw size={13} />
              Try again
            </Button>
          </div>
        )}

        {status === "ready" && featured.length === 0 && (
          <div className="mt-7 rounded-[14px] border border-line bg-surface p-6 sm:p-8">
            <p className="text-[14px] font-bold text-ink">
              No property published a rate for these dates.
            </p>
            <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-muted">
              Try a different destination or move the dates — the search page lets you do both.
            </p>
            <Button to={STAYS_LINK} variant="secondary" size="sm" className="mt-4">
              Open the stay search
              <ArrowUpRight size={13} />
            </Button>
          </div>
        )}

        {status === "ready" && featured.length > 0 && (
          <>
            <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((stay, index) => (
                <LiveStayCard key={stay.id} stay={stay} index={index} />
              ))}
            </div>
            <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
              <span>
                {meta?.total ? `${meta.total} properties found, ` : ""}
                cheapest {featured.length} shown · {provider || "Google Hotels"} ·{" "}
                {CHECK_IN} to {CHECK_OUT} · 2 guests
              </span>
              <span className="text-line-strong">·</span>
              <span>Rates change; confirm with the property before booking.</span>
            </p>
          </>
        )}
      </section>

      {status === "ready" && <RateComparison stays={stays} />}
    </>
  );
}
