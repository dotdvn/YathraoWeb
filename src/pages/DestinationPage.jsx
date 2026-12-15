import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  IndianRupee,
  MapPin,
  Plane,
  TrainFront,
  X,
} from "lucide-react";
import Button from "../components/ui/Button";
import EmptyState from "../components/ui/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import StayCard from "../components/stays/StayCard";
import StayDetail from "../components/stays/StayDetail";
import { toStayView } from "../components/stays/stayView";
import { destinationBySlug, destinations } from "../data/destinations";
import { attractionsFor } from "../data/attractions";
import { apiGet } from "../lib/api";
import { rememberDestination } from "../lib/recent";
import { duration, inr, todayISO } from "../lib/format";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import { useSeo, breadcrumbJsonLd, absoluteUrl } from "../lib/seo";

export default function DestinationPage() {
  const { slug } = useParams();
  const destination = destinationBySlug(slug);

  useSeo({
    title: destination
      ? `${destination.name}: Field Guide and Stays`
      : "Destination not in our guides",
    description: destination
      ? `${destination.name}, ${destination.state}. ${destination.blurb} ${destination.season} season, about ${destination.idealNights} nights, from ${inr(destination.fromPrice)} a night. Ask for live rooms and plan the day with Yathrao.`
      : "That destination is not in our guides yet. Browse the places we do document.",
    path: `/explore/${slug || ""}`,
    image: destination ? absoluteUrl(destination.image) : undefined,
    type: "article",
    private: !destination,
    jsonLd: destination
      ? [
          {
            "@context": "https://schema.org",
            "@type": "TouristDestination",
            "@id": `https://yathrao.com/explore/${destination.slug}#destination`,
            name: destination.name,
            description: destination.blurb,
            url: `https://yathrao.com/explore/${destination.slug}`,
            image: absoluteUrl(destination.image),
            inLanguage: "en-IN",
            containedInPlace: { "@type": "Country", name: "India" },
            geographicArea: { "@type": "AdministrativeArea", name: destination.state },
          },
          {
            "@context": "https://schema.org",
            "@type": "WebPage",
            "@id": `https://yathrao.com/explore/${destination.slug}#webpage`,
            url: `https://yathrao.com/explore/${destination.slug}`,
            name: `${destination.name}: Field Guide and Stays`,
            description: destination.blurb,
            inLanguage: "en-IN",
            isPartOf: { "@id": "https://yathrao.com/#website" },
            about: { "@id": `https://yathrao.com/explore/${destination.slug}#destination` },
            breadcrumb: { "@id": `https://yathrao.com/explore/${destination.slug}#breadcrumb` },
          },
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Explore", path: "/explore" },
            { name: destination.name, path: `/explore/${destination.slug}` },
          ]),
        ]
      : undefined,
  });

  const navigate = useNavigate();
  const { setStay } = useTrip();
  const [selectedStay, setSelectedStay] = useState(null);
  const [liveStays, setLiveStays] = useState({ status: "loading", items: [] });
  const [lightbox, setLightbox] = useState(null);

  useEffect(() => {
    if (slug) rememberDestination(slug);
  }, [slug]);

  // Escape closes the photograph viewer; the page behind stays scrollable.
  useEffect(() => {
    if (lightbox == null) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setLightbox(null);
      if (event.key === "ArrowRight") setLightbox((value) => (value + 1) % (destination?.gallery?.length || 1));
      if (event.key === "ArrowLeft")
        setLightbox((value) => (value - 1 + (destination?.gallery?.length || 1)) % (destination?.gallery?.length || 1));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [lightbox, destination]);

  // Real rooms for this destination and the suggested stay length.
  useEffect(() => {
    if (!destination) return undefined;
    const controller = new AbortController();
    setLiveStays({ status: "loading", items: [] });
    apiGet(
      "/accommodations/search",
      {
        destination: destination.name,
        checkIn: todayISO(21),
        checkOut: todayISO(21 + nights),
        adults: 2,
        rooms: 1,
        sort: "price",
        radiusKm: 15,
      },
      controller.signal,
    )
      .then((data) =>
        setLiveStays({
          status: "ready",
          items: (data.accommodations || []).slice(0, 4).map(toStayView),
        }),
      )
      .catch((err) => {
        if (err.name === "AbortError") return;
        setLiveStays({ status: "error", items: [] });
      });
    return () => controller.abort();
  }, [destination, nights]);

  if (!destination) {
    return (
      <section className="mx-auto max-w-[1460px] px-5 py-20 lg:px-8">
        <EmptyState
          icon={Compass}
          title="That destination is not in our guides yet"
          action={<Button to="/explore">Back to explore</Button>}
        >
          We document six places so far. Have a look at what is there.
        </EmptyState>
      </section>
    );
  }

  const places = attractionsFor(destination.name);
  const planHref = `/plan?destination=${encodeURIComponent(destination.name)}&start=${todayISO(
    21,
  )}&end=${todayISO(21 + nights)}&travellers=2&budget=45000&from=search`;

  const others = destinations.filter((d) => d.slug !== destination.slug).slice(0, 3);

  return (
    <>
      <section className="mx-auto max-w-[1460px] px-5 pt-8 pb-4 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-[11.5px] text-muted">
          <Link to="/explore" className="hover:text-forest">
            Explore
          </Link>
          <span className="mx-1.5">/</span>
          <span className="text-ink">{destination.name}</span>
        </nav>
      </section>

      <section className="mx-auto max-w-[1460px] px-5 lg:px-8">
        <figure className="photo-zoom relative overflow-hidden rounded-[16px] border border-line bg-[#0f231a]">
          <img
            src={destination.image}
            alt={destination.imageAlt}
            className="h-[320px] w-full object-cover sm:h-[440px] lg:h-[520px]"
            fetchPriority="high"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#0f231a]/92 via-[#0f231a]/35 to-transparent"
          />

          <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-4 sm:p-5">
            <span className="rounded-full bg-[#0f231a]/55 px-2.5 py-1 text-[10px] font-bold tracking-[0.16em] text-cream uppercase backdrop-blur">
              {destination.region} field guide
            </span>
            <span className="flex items-center gap-1.5 rounded-full bg-[#0f231a]/55 px-2.5 py-1 text-[10.5px] font-semibold text-cream backdrop-blur">
              <MapPin size={10} /> {destination.lat.toFixed(3)}° N · {destination.lng.toFixed(3)}° E
            </span>
          </div>

          {/* On a phone the copy flows below the photo instead of being clipped inside it. */}
          <div className="relative z-10 -mt-14 px-5 pb-6 text-cream sm:absolute sm:inset-x-0 sm:bottom-0 sm:mt-0 sm:p-8">
            <p className="text-[9.5px] font-bold tracking-[0.22em] text-cream/70 uppercase">
              {destination.state} · {destination.tags.join(" · ")}
            </p>
            <h1 className="mt-1.5 font-display text-[42px] leading-[0.95] tracking-[-0.025em] sm:text-[62px] lg:text-[74px]">
              {destination.name}
            </h1>
            <p className="mt-2.5 max-w-[54ch] text-[13px] leading-relaxed text-cream/85 text-pretty sm:text-[14px]">
              {destination.blurb}
            </p>

            <dl className="mt-5 flex flex-wrap items-end gap-x-7 gap-y-3 border-t border-cream/20 pt-4">
              <div>
                <dt className="flex items-center gap-1.5 text-[9px] font-bold tracking-[0.14em] text-cream/60 uppercase">
                  <CalendarDays size={11} /> Best time
                </dt>
                <dd className="mt-0.5 text-[13px] font-bold">{destination.season}</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-[9px] font-bold tracking-[0.14em] text-cream/60 uppercase">
                  <Clock size={11} /> Stay for
                </dt>
                <dd className="mt-0.5 text-[13px] font-bold">{nights} nights</dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-[9px] font-bold tracking-[0.14em] text-cream/60 uppercase">
                  <IndianRupee size={11} /> Stays from
                </dt>
                <dd className="mt-0.5 text-[13px] font-bold">{inr(destination.fromPrice)}/night*</dd>
              </div>
            </dl>
          </div>
        </figure>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => navigate(`/stays?dest=${encodeURIComponent(destination.name)}`)} size="md">
              <BedDouble size={15} /> Find stays here
            </Button>
            <Button to={planHref} variant="secondary" size="md">
              <Compass size={15} /> Plan this trip
            </Button>
          </div>
          <p className="text-[10.5px] text-muted">
            Photograph from Pexels · prices are labelled estimates until a provider confirms them.
          </p>
        </div>

        {destination.gallery?.length ? (
          <div className="mt-6">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="flex items-center gap-2 text-[10.5px] font-bold tracking-[0.16em] text-muted uppercase">
                <Camera size={12} /> {destination.name} in pictures
              </h2>
              <p className="text-[10px] text-muted">{destination.gallery.length} photographs</p>
            </div>
            <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
              {destination.gallery.map((photo, index) => (
                <button
                  key={photo.src}
                  type="button"
                  onClick={() => setLightbox(index)}
                  className={`group relative overflow-hidden rounded-[10px] border border-line ${index === 0 ? "sm:row-span-2" : ""}`}
                >
                  <img
                    src={photo.src}
                    alt={photo.caption}
                    loading="lazy"
                    className={`w-full object-cover transition-transform duration-700 group-hover:scale-[1.04] ${index === 0 ? "h-[220px] sm:h-full sm:min-h-[320px]" : "h-[130px] sm:h-[156px]"}`}
                  />
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0f231a]/80 to-transparent px-2.5 pt-6 pb-1.5 text-left text-[10.5px] font-semibold text-cream transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                    {photo.caption}
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[9.5px] text-muted">Tap a photograph to open it larger.</p>
          </div>
        ) : null}
      </section>

      {lightbox != null && destination.gallery?.[lightbox] ? (
        <div
          className="fixed inset-0 z-[96] flex flex-col bg-[#0b1510]/95 p-4 backdrop-blur"
          role="dialog"
          aria-modal="true"
          aria-label={`${destination.name} photograph`}
        >
          <div className="flex items-center justify-between gap-3 text-cream">
            <p className="text-[10px] font-bold tracking-[0.16em] uppercase">
              {lightbox + 1} / {destination.gallery.length} · {destination.name}
            </p>
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-cream/25 text-cream transition-colors hover:bg-ground/10"
              aria-label="Close photograph"
            >
              <X size={16} />
            </button>
          </div>
          <figure className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3">
            <img
              src={destination.gallery[lightbox].src}
              alt={destination.gallery[lightbox].caption}
              className="max-h-[76vh] w-auto max-w-full rounded-[10px] object-contain"
            />
            <figcaption className="text-center text-[11.5px] text-cream/75">
              {destination.gallery[lightbox].caption}
            </figcaption>
          </figure>
          <div className="flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setLightbox((value) => (value - 1 + destination.gallery.length) % destination.gallery.length)}
              className="flex min-h-11 items-center gap-1.5 rounded-full border border-cream/25 px-4 py-2 text-[12.5px] font-semibold text-cream hover:bg-ground/10"
            >
              <ChevronLeft size={14} /> Previous
            </button>
            <button
              type="button"
              onClick={() => setLightbox((value) => (value + 1) % destination.gallery.length)}
              className="flex min-h-11 items-center gap-1.5 rounded-full border border-cream/25 px-4 py-2 text-[12.5px] font-semibold text-cream hover:bg-ground/10"
            >
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      ) : null}

      <section className="mx-auto mt-12 max-w-[1460px] px-5 lg:mt-16 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:gap-12">
          <div>
            <div className="flex items-end justify-between gap-3">
              <h2 className="display text-[25px] tracking-[-0.01em] text-ink">What to see</h2>
              <p className="text-[11.5px] text-muted">{places.length} places in the library</p>
            </div>
            <ul className="mt-3 divide-y divide-line border-y border-line">
              {places.map((place, index) => (
                <li key={place.id} className="flex items-start gap-4 py-3.5">
                  <span className="mt-0.5 w-6 shrink-0 text-[11px] font-bold text-muted">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <h3 className="text-[13.5px] font-bold text-ink">{place.name}</h3>
                      <span className="text-[10px] font-semibold tracking-[0.06em] text-sage-strong uppercase">
                        {place.category}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted sm:text-[11.5px]">{place.summary}</p>
                  </div>
                  <div className="min-w-[58px] shrink-0 text-right">
                    <p className="text-[11px] font-semibold whitespace-nowrap text-ink">{duration(place.duration)}</p>
                    <p className="text-[11px] text-muted">{place.fee > 0 ? `${inr(place.fee)} entry` : "free"}</p>
                  </div>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[10.5px] text-muted">
              Entry fees and visit lengths are typical estimates for planning, not live ticket prices.
            </p>
          </div>

          <aside>
            <h2 className="text-[13px] font-bold tracking-[0.1em] text-muted uppercase">Getting there</h2>
            <div className="mt-3 space-y-3 rounded-[12px] border border-line bg-surface p-4">
              <div className="flex items-start gap-2.5">
                <Plane size={15} className="mt-0.5 text-sage" />
                <div>
                  <p className="text-[10px] font-bold tracking-[0.1em] text-muted uppercase">Air</p>
                  <p className="text-[12px] leading-relaxed text-ink">{destination.gettingThere.air}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 border-t border-line pt-3">
                <TrainFront size={15} className="mt-0.5 text-sage" />
                <div>
                  <p className="text-[10px] font-bold tracking-[0.1em] text-muted uppercase">Rail</p>
                  <p className="text-[12px] leading-relaxed text-ink">{destination.gettingThere.rail}</p>
                </div>
              </div>
              <p className="border-t border-line pt-3 text-[11.5px] leading-relaxed text-muted">
                {destination.gettingThere.note}
              </p>
              <Link
                to={`/stays?dest=${encodeURIComponent(destination.name)}`}
                className="flex items-center justify-between border-t border-line pt-3 text-[11.5px] font-semibold text-forest"
              >
                Find live rooms here
                <ArrowRight size={13} />
              </Link>
            </div>

            <div className="mt-4 rounded-[12px] border border-line bg-sage-soft/40 p-4">
              <p className="text-[11.5px] leading-relaxed text-forest">
                <span className="font-bold">Worth knowing:</span> {destination.name} works best as{" "}
                {nights} nights. Book the first and last night with travel in mind — Indian hill roads are slower
                than the map suggests.
              </p>
            </div>
          </aside>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-[1460px] px-5 lg:mt-16 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="display text-[25px] tracking-[-0.01em] text-ink">Where to stay</h2>
            <p className="mt-1 text-[12px] text-muted">
              {liveStays.status === "loading"
                ? `Fetching live rates for ${nights} nights.`
                : liveStays.status === "error"
                  ? "Live rates are not answering right now."
                  : liveStays.items.length === 1
                    ? `1 property with the total for ${nights} nights.`
                    : `${liveStays.items.length} properties with the total for ${nights} nights.`}
            </p>
          </div>
          <Button to={`/stays?dest=${encodeURIComponent(destination.name)}`} variant="link" size="sm">
            All stays
            <ArrowRight size={13} />
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {liveStays.status === "loading" &&
            [0, 1, 2].map((index) => (
              <div key={index} className="rounded-[12px] border border-line bg-surface p-3">
                <Skeleton className="h-[150px] w-full rounded-[8px]" />
                <Skeleton className="mt-3 h-4 w-2/5" />
                <Skeleton className="mt-2 h-3 w-1/4" />
              </div>
            ))}

          <div className="grid gap-3 2xl:grid-cols-2">
            {liveStays.status === "ready" &&
              liveStays.items.map((stay) => (
                <StayCard
                  key={stay.id}
                  stay={stay}
                  nights={nights}
                  onView={setSelectedStay}
                  onSelect={(selected) => {
                    setStay(selected);
                    toast(`${selected.name} added to your trip.`);
                  }}
                />
              ))}
          </div>

          {liveStays.status === "error" && (
            <EmptyState icon={BedDouble} title="No rates to show for these dates">
              The provider did not answer in time, and we would rather show nothing than an invented
              price. Try the{" "}
              <Link to="/stays" className="font-semibold text-forest underline">
                full stay finder
              </Link>{" "}
              in a moment.
            </EmptyState>
          )}

          {liveStays.status === "ready" && liveStays.items.length === 0 && (
            <EmptyState icon={BedDouble} title="No property published a rate">
              Nothing came back for these dates. Try the{" "}
              <Link to="/stays" className="font-semibold text-forest underline">
                full stay finder
              </Link>{" "}
              and move the dates by a week.
            </EmptyState>
          )}
        </div>

        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          Rates come from the booking provider and are labelled live, cached or estimated. Confirm with the
          property before you book.
        </p>
      </section>

      <section className="mx-auto mt-12 max-w-[1460px] px-5 lg:mt-16 lg:px-8">
        <h2 className="text-[16px] font-bold text-ink">Also worth a look</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {others.map((other) => (
            <Link
              key={other.slug}
              to={`/explore/${other.slug}`}
              className="group flex items-center gap-3 rounded-[10px] border border-line bg-surface p-3 transition-colors hover:border-sage"
            >
              <img
                src={other.image}
                alt=""
                loading="lazy"
                className="h-12 w-16 shrink-0 rounded-[6px] object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-ink">{other.name}</p>
                <p className="text-[10.5px] text-muted">{other.state}</p>
              </div>
              <ArrowRight size={14} className="ml-auto shrink-0 text-sage" />
            </Link>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Button to={planHref} size="md">
            Start a {destination.name} plan
            <ArrowRight size={14} />
          </Button>
          <p className="text-[11px] text-muted">Every cost is an estimate, clearly labelled.</p>
        </div>
      </section>

      <StayDetail
        stay={selectedStay}
        nights={nights}
        open={Boolean(selectedStay)}
        onClose={() => setSelectedStay(null)}
        onSelect={(selected) => {
          setStay(selected);
          setSelectedStay(null);
          toast(`${selected.name} added to your trip.`);
        }}
      />
    </>
  );
}
