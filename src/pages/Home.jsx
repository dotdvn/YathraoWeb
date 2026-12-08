import { lazy, Suspense, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  Check,
  Compass,
  Map as MapIcon,
  MapPin,
  Radio,
  ShieldCheck,
  UtensilsCrossed,
  Wallet,
  X,
} from "lucide-react";
import Hero from "../components/home/Hero";
import SectionHeading from "../components/ui/SectionHeading";
import Button from "../components/ui/Button";
import Reveal from "../components/ui/Reveal";
import SmartImage from "../components/ui/SmartImage";
import DestinationCard from "../components/destinations/DestinationCard";
import { destinations } from "../data/destinations";
import { experiences } from "../data/experiences";
import { collections } from "../data/collections";
import { stays } from "../data/stays";
import { destinationBySlug } from "../data/destinations";
import { readRecentDestinations, clearRecentDestinations } from "../lib/recent";
import { duration, inr } from "../lib/format";
import cx from "../lib/cx";

const TravelMap = lazy(() => import("../components/map/TravelMap"));

const moods = [
  {
    id: "slow",
    label: "Slow mornings",
    copy: "Cafés, quiet lanes and nowhere urgent to be.",
    to: "/explore?q=caf%C3%A9",
    image: "/images/street-kochi.jpg",
    alt: "A quiet colonial street in Fort Kochi",
  },
  {
    id: "coast",
    label: "Coast & cliffs",
    copy: "Salt air, sunset walks and a room near the water.",
    to: "/explore?interest=Beaches",
    image: "/images/dest-varkala.jpg",
    alt: "Palms above the red cliff at Varkala",
  },
  {
    id: "hills",
    label: "Tea & mist",
    copy: "Cool air, hill roads and a jumper in April.",
    to: "/explore?interest=Nature",
    image: "/images/dest-munnar.jpg",
    alt: "Mist over tea terraces near Munnar",
  },
  {
    id: "food",
    label: "Food first",
    copy: "Plan the day around lunch, then walk it off.",
    to: "/explore?interest=Food",
    image: "/images/dest-goa.jpg",
    alt: "A green Goan coastline meeting the sea",
  },
  {
    id: "heritage",
    label: "Heritage walks",
    copy: "Churches, spice lanes and stories on every corner.",
    to: "/explore?interest=Heritage",
    image: "/images/dest-kochi.jpg",
    alt: "Colonial buildings and palms in Fort Kochi",
  },
  {
    id: "city",
    label: "City weekends",
    copy: "Bookshops, breweries and a good bed downtown.",
    to: "/explore?q=city",
    image: "/images/dest-bengaluru.jpg",
    alt: "Bengaluru skyline at dusk",
  },
];

const collageSlugs = ["fort-kochi", "munnar", "varkala", "goa", "bengaluru"];

const steps = [
  {
    icon: CalendarDays,
    title: "Say where and when",
    copy: "Starting town, destination, dates and people. Every field stays editable; nothing is locked in.",
    to: "/start",
    link: "Start a trip",
  },
  {
    icon: Compass,
    title: "Choose what you actually want",
    copy: "Attractions, cafés and a bed for the night. Yatrao suggests; you decide what makes the plan.",
    to: "/plan",
    link: "Open the planner",
  },
  {
    icon: Wallet,
    title: "See the real total",
    copy: "Rooms, food, entries and travel in one budget — with what is verified and what is an estimate.",
    to: "/budget",
    link: "Open the budget",
  },
];

const honest = [
  {
    icon: Radio,
    title: "Rates carry a label",
    copy: "Live, cached or estimated is printed on every price. Nothing becomes a quote by looking like one.",
  },
  {
    icon: MapIcon,
    title: "Routes from real coordinates",
    copy: "Distances and walking times come from the places themselves, not a decorative map.",
  },
  {
    icon: ShieldCheck,
    title: "Your trip is yours",
    copy: "Signed in, it lives in your account. Signed out, it stays in this browser. Never public.",
  },
];

const foodStories = [
  {
    place: "Fort Kochi · Kerala",
    title: "Breakfast, then a second breakfast",
    copy: "Malabar parotta, a slow filter coffee and a bakery run before the heat. Plan the day around lunch, then walk it off.",
    image: "/images/food-kerala.jpg",
    alt: "A Kerala breakfast spread of parotta, curry and coffee",
    to: "/eat?destination=Fort%20Kochi",
  },
  {
    place: "Munnar · Kerala",
    title: "Tea, drunk where it grows",
    copy: "Estate tea, a hillside veranda and rain on a tin roof. The best cafés are the ones with no signboard at all.",
    image: "/images/dest-munnar.jpg",
    alt: "Tea terraces disappearing into the mist near Munnar",
    to: "/eat?destination=Munnar",
  },
  {
    place: "Bengaluru · Karnataka",
    title: "Dosa at seven in the morning",
    copy: "A city that eats early and argues about filter coffee. Start at a stand-up counter, end in a bookshop.",
    image: "/images/dest-bengaluru.jpg",
    alt: "Bengaluru skyline at dusk",
    to: "/eat?destination=Bengaluru",
  },
];

const stayPicks = stays.slice(0, 3);

const fieldNotes = [
  {
    no: "No. 01",
    place: "Alappuzha · Kerala",
    title: "The slow crossing",
    copy: "The public ferry is the honest way to see the backwaters — and the cheapest seat in the state.",
    image: "/images/story-backwater.jpg",
    alt: "A canoe moving through palm-lined backwater channels",
    to: "/explore/fort-kochi",
  },
  {
    no: "No. 02",
    place: "Fort Kochi · Kerala",
    title: "An evening of Kathakali",
    copy: "Make-up from late afternoon, drums before the curtain. Book earlier in the day, not at the door.",
    image: "/images/story-palace.jpg",
    alt: "A dimly lit heritage hall prepared for a performance",
    to: "/explore/fort-kochi",
  },
  {
    no: "No. 03",
    place: "Varkala · Kerala",
    title: "The cliff walk, before the cafés open",
    copy: "North to south at first light, then swim at Papanasam and climb back for breakfast.",
    image: "/images/dest-varkala.jpg",
    alt: "Palms leaning over the red laterite cliff at Varkala",
    to: "/explore/varkala",
  },
];

export default function Home() {
  const [recent, setRecent] = useState(() => readRecentDestinations());

  useEffect(() => {
    setRecent(readRecentDestinations());
  }, []);

  const collage = collageSlugs.map(destinationBySlug).filter(Boolean);
  const recentDestinations = recent
    .map(destinationBySlug)
    .filter(Boolean)
    .filter((destination, index, list) => list.findIndex((item) => item.slug === destination.slug) === index)
    .slice(0, 5);

  const mapPoints = destinations.map((destination) => ({
    id: destination.slug,
    name: destination.name,
    category: destination.tags.some((tag) => /beach|coast/i.test(tag))
      ? "beach"
      : destination.tags.some((tag) => /hill|nature|tea/i.test(tag))
        ? "park"
        : "historic",
    lat: destination.lat,
    lng: destination.lng,
    meta: `${destination.state} · from ${inr(destination.fromPrice)}`,
    summary: destination.blurb,
  }));

  const clearRecent = () => {
    clearRecentDestinations();
    setRecent([]);
  };

  return (
    <>
      <Hero />

      <section className="mx-auto mt-14 max-w-[1560px] px-5 lg:mt-20 lg:px-8">
        <SectionHeading
          index="01"
          eyebrow="Popular in India"
          title={
            <>
              Places worth{" "}
              <span className="display text-forest italic">slowing down</span> for
            </>
          }
          description="Six places in the south, chosen for the kind of trip where the travelling is part of the point."
          action={{ label: "All destinations", to: "/explore" }}
        />
        <div className="-mx-5 mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-1 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
          {destinations.map((destination, index) => (
            <Reveal key={destination.slug} delay={index * 40} className="w-[280px] shrink-0 sm:w-auto opacity-95 transition-opacity duration-500 hover:opacity-100 hover:shadow-soft hover:border-sage/20 rounded-lg interactive-card">
              <DestinationCard destination={destination} index={index} />
            </Reveal>
          ))}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          Nightly prices are seasonal planning estimates for a mid-range double room, not live rates.
          Open a destination to search real rooms for your dates.
        </p>
      </section>

      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <SectionHeading
          index="02"
          eyebrow="The long view"
          title={
            <>
              A country best seen{" "}
              <span className="display text-forest italic">slowly</span>
            </>
          }
          description="Five frames from the places in our notes. Open one, or start with the map and follow the coast."
          action={{ label: "Open the map", to: "/explore?view=map" }}
        />
        <div className="mt-7 grid gap-2 sm:grid-cols-2 lg:h-[560px] lg:grid-cols-4 lg:grid-rows-2">
          {collage.map((destination, index) => (
            <Link
              key={destination.slug}
              to={`/explore/${destination.slug}`}
              className={cx(
                "group relative min-h-[220px] overflow-hidden rounded-[10px] bg-shell",
                index === 0 && "sm:col-span-2 lg:col-span-2 lg:row-span-2",
              )}
            >
              <span className="absolute inset-0 block">
                <SmartImage
                  src={destination.image}
                  alt={destination.imageAlt}
                  className="transition-transform duration-[1100ms] ease-out group-hover:scale-[1.04]"
                />
              </span>
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-forest-deep/75 via-forest-deep/10 to-transparent"
              />
              <span className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5">
                <span>
                  <span className="block text-[9.5px] font-bold tracking-[0.16em] text-cream/70 uppercase">
                    {destination.state} · {destination.season}
                  </span>
                  <span
                    className={cx(
                      "mt-1 block font-serif leading-none text-cream",
                      index === 0 ? "text-[30px] sm:text-[40px]" : "text-[22px]",
                    )}
                  >
                    {destination.name}
                  </span>
                  {index === 0 ? (
                    <span className="mt-2 hidden max-w-[34ch] text-[12px] leading-relaxed text-cream/80 sm:block">
                      {destination.blurb}
                    </span>
                  ) : null}
                </span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-cream/25 bg-cream/10 text-cream backdrop-blur transition-transform duration-300 group-hover:-translate-y-0.5">
                  <ArrowUpRight size={14} />
                </span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-16 border-y border-line bg-shell/45 py-12 lg:mt-24 lg:py-16">
        <div className="mx-auto max-w-[1560px] px-5 lg:px-8">
          <SectionHeading
            index="03"
            eyebrow="Discover by mood"
            title={
              <>
                What kind of trip are you{" "}
                <span className="display text-forest italic">actually</span> after?
              </>
            }
            description="Not a filter for its own sake — pick the feeling, then narrow by budget and season."
            action={{ label: "Browse everything", to: "/explore" }}
          />
          <div className="mt-7 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {moods.map((mood) => (
              <Link
                key={mood.id}
                to={mood.to}
                className="group flex items-center gap-3 rounded-[10px] border border-line bg-surface p-2.5 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-sage/60 hover:shadow-soft"
              >
                <span className="relative h-[76px] w-[88px] shrink-0 overflow-hidden rounded-[7px] bg-shell">
                  <SmartImage
                    src={mood.image}
                    alt={mood.alt}
                    label="Photograph not published"
                    className="transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-bold text-ink">{mood.label}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-muted">{mood.copy}</span>
                </span>
                <ArrowUpRight
                  size={14}
                  className="shrink-0 text-sage transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <SectionHeading
          index="04"
          eyebrow="Experiences"
          title={
            <>
              The things you would{" "}
              <span className="display text-forest italic">tell a friend</span> about
            </>
          }
          description="A performance, a walk, a slow crossing. Each one points at a real place already in the planner."
          action={{ label: "Food & cafés", to: "/eat" }}
        />
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {experiences.slice(0, 4).map((experience, index) => (
            <Reveal key={experience.id} delay={index * 50}>
              <Link
                to={
                  destinationBySlug(experience.destination.toLowerCase().replace(/\s+/g, "-"))
                    ? `/explore/${experience.destination.toLowerCase().replace(/\s+/g, "-")}`
                    : `/eat?destination=${encodeURIComponent(experience.destination)}`
                }
                className="group flex h-full flex-col overflow-hidden rounded-[12px] border border-line bg-surface transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-sage/60 hover:shadow-lift"
              >
                <div className="relative aspect-[5/4] overflow-hidden bg-shell">
                  <SmartImage
                    src={experience.image}
                    alt={experience.imageAlt}
                    label="Photograph not published"
                    className="transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-cream/95 px-2.5 py-1 text-[9.5px] font-bold tracking-[0.08em] text-ink uppercase">
                    {experience.category}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-[14px] leading-snug font-bold text-ink">{experience.title}</h3>
                  <p className="mt-1 text-[10.5px] font-semibold tracking-[0.05em] text-sage-strong uppercase">
                    {experience.destination} · {duration(experience.durationMins)}
                  </p>
                  <p className="mt-2 line-clamp-3 text-[12px] leading-relaxed text-muted">
                    {experience.summary}
                  </p>
                  <p className="mt-auto flex items-center justify-between border-t border-line pt-3 text-[11px] text-muted">
                    <span>
                      {experience.priceFrom > 0
                        ? `${inr(experience.priceFrom)} estimated entry`
                        : "Free to do"}
                    </span>
                    <ArrowUpRight size={14} className="text-sage transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </p>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mt-16 border-y border-line bg-shell/45 py-12 lg:mt-24 lg:py-16">
        <div className="mx-auto max-w-[1560px] px-5 lg:px-8">
          <SectionHeading
            index="05"
            eyebrow="Food discoveries"
            title={
              <>
                Eat your way{" "}
                <span className="display text-forest italic">through</span> the map
              </>
            }
            description="The dishes that make a place worth the detour — and the corner of the app where you put them into a real meal slot."
            action={{ label: "Browse food & cafés", to: "/eat" }}
          />
          <div className="mt-7 grid gap-4 sm:grid-cols-3">
            {foodStories.map((story, index) => (
              <Reveal key={story.title} delay={index * 60}>
                <Link
                  to={story.to}
                  className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-sage/70 hover:shadow-lift"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-shell">
                    <img
                      src={story.image}
                      alt={story.alt}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                    />
                    <span className="absolute inset-0 bg-gradient-to-t from-forest-deep/60 via-forest-deep/5 to-transparent" />
                    <span className="geo-label absolute bottom-3 left-3 text-[9px] text-cream">{story.place}</span>
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <h3 className="h-sub text-ink">{story.title}</h3>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{story.copy}</p>
                    <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[11px] font-semibold text-forest">
                      Find a table <ArrowRight size={12} />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <SectionHeading
          index="06"
          eyebrow="Rooms with a point of view"
          title={
            <>
              Sleep somewhere{" "}
              <span className="display text-forest italic">worth waking up</span> in
            </>
          }
          description="Heritage houses, tea-estate cottages and cabins on the water. Every nightly figure is a planning estimate, labelled where it appears."
          action={{ label: "Find a stay", to: "/stays" }}
        />
        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stayPicks.map((stay, index) => (
            <Reveal key={stay.id} delay={index * 60}>
              <Link
                to={`/stays?dest=${encodeURIComponent(stay.city)}`}
                className="group flex h-full flex-col overflow-hidden rounded-[var(--radius-card)] border border-line bg-surface transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-1 hover:border-sage/70 hover:shadow-lift"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-shell">
                  <img
                    src={stay.image}
                    alt={stay.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                  <span className="absolute top-3 left-3 rounded-full bg-cream/92 px-2.5 py-1 text-[9.5px] font-bold tracking-[0.08em] text-forest uppercase backdrop-blur">
                    {stay.type}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="h-sub text-ink">{stay.name}</h3>
                  <p className="mt-1 text-[10.5px] font-semibold tracking-[0.05em] text-sage-strong uppercase">
                    {stay.city} · {stay.location}
                  </p>
                  <div className="mt-auto pt-3">
                    <div className="flex items-end justify-between border-t border-line pt-3">
                      <p className="text-[11.5px] text-muted">
                        From <span className="price text-[13px] font-bold text-ink">{inr(stay.pricePerNight)}</span>
                        <span className="text-muted-soft"> / night*</span>
                      </p>
                      <ArrowUpRight
                        size={15}
                        className="text-sage-strong transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </div>
                  </div>
                </div>
              </Link>
            </Reveal>
          ))}
        </div>
        <p className="caption mt-3">
          Curated sample stays used when no live provider is configured. Prices are estimates, not quotes.
        </p>
      </section>

      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <SectionHeading
          index="07"
          eyebrow="Curated collections"
          title={
            <>
              Trips we keep{" "}
              <span className="display text-forest italic">recommending</span>
            </>
          }
          description="A starting point, not a script. Open a collection, then make it yours in the planner."
        />
        <div className="mt-7 grid gap-4 lg:grid-cols-2">
          {collections.map((collection, index) => {
            const linked = collection.slugs.map(destinationBySlug).filter(Boolean);
            return (
              <Reveal key={collection.id} delay={index * 60}>
                <article className="group grid overflow-hidden rounded-[12px] border border-line bg-surface lg:grid-cols-[0.95fr_1.05fr]">
                  <div className="relative min-h-[190px] overflow-hidden bg-shell">
                    <SmartImage
                      src={collection.image}
                      alt={collection.imageAlt}
                      label="Photograph not published"
                      className="transition-transform duration-700 ease-out group-hover:scale-[1.035]"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-cream/95 px-2.5 py-1 text-[9.5px] font-bold tracking-[0.1em] text-ink uppercase">
                      {collection.kicker}
                    </span>
                  </div>
                  <div className="flex flex-col p-5">
                    <p className="eyebrow">{collection.slugs.length} stops</p>
                    <h3 className="mt-1.5 font-serif text-[24px] leading-[1.1] text-ink">
                      {collection.title}
                    </h3>
                    <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                      {collection.description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {linked.map((destination) => (
                        <Link
                          key={destination.slug}
                          to={`/explore/${destination.slug}`}
                          className="chip"
                        >
                          {destination.name}
                        </Link>
                      ))}
                    </div>
                    <Link
                      to={`/start?destination=${encodeURIComponent(linked[0]?.name || "Fort Kochi")}&collection=${collection.id}`}
                      className="mt-auto inline-flex items-center gap-1.5 pt-4 text-[11.5px] font-semibold text-forest hover:underline"
                    >
                      Build this trip
                      <ArrowRight size={13} />
                    </Link>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <div className="grid overflow-hidden rounded-[14px] border border-line bg-surface lg:grid-cols-[0.82fr_1.18fr]">
          <div className="flex flex-col justify-center p-6 sm:p-8 lg:p-9">
            <p className="geo-label mb-2.5"><span className="section-no mr-2 not-italic">08</span>The map, not a mockup</p>
            <h2 className="display max-w-[18ch] text-[30px] leading-[1.05] text-ink sm:text-[36px]">
              Six places, one honest map.
            </h2>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-muted text-pretty">
              Every pin is a destination we have written about, placed at its real coordinates.
              Pan, zoom and pick a pin to open the guide. Live place search finds the rest of India.
            </p>
            <ul className="mt-4 space-y-1.5 text-[11.5px] text-muted">
              <li className="flex items-center gap-2">
                <Check size={12} className="text-sage-strong" /> OpenStreetMap coordinates, not decorative pins
              </li>
              <li className="flex items-center gap-2">
                <Check size={12} className="text-sage-strong" /> Curated guides and live places in one view
              </li>
              <li className="flex items-center gap-2">
                <Check size={12} className="text-sage-strong" /> No invented hotels or ratings on the map
              </li>
            </ul>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button to="/explore?view=map" size="sm">
                <MapPin size={13} /> Open the live map
              </Button>
              <Button to="/explore" variant="secondary" size="sm">
                Browse the guides
              </Button>
            </div>
          </div>
          <div className="relative min-h-[380px] border-t border-line lg:border-t-0 lg:border-l">
            <Suspense
              fallback={
                <div className="tile-fallback absolute inset-0 flex items-center justify-center">
                  <span className="rounded-full border border-line bg-cream px-3 py-1.5 text-[10.5px] font-semibold text-muted">
                    Loading the map…
                  </span>
                </div>
              }
            >
              <TravelMap
                points={mapPoints}
                height="420px"
                fitKey="home-destinations"
                emptyLabel="No destinations to plot."
                searchPlaceholder="Search a destination on the map"
              />
            </Suspense>
            <span className="pointer-events-none absolute right-3 bottom-3 rounded-full border border-line bg-cream/95 px-2.5 py-1 text-[9.5px] font-semibold text-muted shadow-soft">
              © OpenStreetMap contributors
            </span>
          </div>
        </div>
      </section>

      <section className="mt-16 border-y border-line bg-forest py-12 text-cream lg:mt-24 lg:py-16">
        <div className="mx-auto max-w-[1560px] px-5 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="geo-label mb-3 text-cream/70">
                <span className="section-no mr-2 not-italic text-cream/85">09</span>Field notes
              </p>
              <h2 className="h-section max-w-[22ch] text-cream">Travel inspiration, written from the road</h2>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-cream/85 transition-colors hover:text-cream"
            >
              All destinations <ArrowRight size={13} />
            </Link>
          </div>
          <div className="mt-7 grid gap-6 sm:grid-cols-3">
            {fieldNotes.map((note) => (
              <Link key={note.title} to={note.to} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-card)] bg-forest-deep">
                  <img
                    src={note.image}
                    alt={note.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover opacity-90 transition duration-700 ease-out group-hover:scale-[1.04] group-hover:opacity-100"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-forest-deep/70 via-transparent to-transparent" />
                  <span className="absolute bottom-3 left-3 font-serif text-[13px] text-cream/80 italic">{note.no}</span>
                </div>
                <p className="geo-label mt-3 text-[9px] text-cream/55">{note.place}</p>
                <h3 className="mt-1.5 font-serif text-[22px] leading-tight text-cream">{note.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-cream/70">{note.copy}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {recentDestinations.length ? (
        <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="eyebrow mb-2">Pick up where you left off</p>
              <h2 className="text-[25px] leading-tight font-bold tracking-[-0.025em] text-ink sm:text-[29px]">
                Recently explored
              </h2>
            </div>
            <button
              type="button"
              onClick={clearRecent}
              className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-muted transition-colors hover:text-[#a4471f]"
            >
              <X size={11} /> Clear history
            </button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {recentDestinations.map((destination) => (
              <Link
                key={destination.slug}
                to={`/explore/${destination.slug}`}
                className="group overflow-hidden rounded-[10px] border border-line bg-surface transition-[border-color,box-shadow] hover:border-sage/60 hover:shadow-soft"
              >
                <span className="relative block aspect-[5/3] overflow-hidden bg-shell">
                  <SmartImage
                    src={destination.image}
                    alt={destination.imageAlt}
                    className="transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </span>
                <span className="block p-3">
                  <span className="block truncate text-[12.5px] font-bold text-ink">{destination.name}</span>
                  <span className="mt-0.5 block truncate text-[10px] text-muted">
                    {destination.state} · {destination.season}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      ) : null}

      <section className="mt-16 border-y border-line bg-shell/55 lg:mt-24">
        <div className="mx-auto grid max-w-[1560px] gap-10 px-5 py-12 lg:grid-cols-[0.9fr_1.4fr] lg:gap-14 lg:px-8 lg:py-16">
          <div>
            <p className="geo-label mb-2.5"><span className="section-no mr-2 not-italic">10</span>How Yatrao works</p>
            <h2 className="display max-w-[18ch] text-[32px] text-ink sm:text-[38px]">
              Plan the plan first. Then the fun.
            </h2>
            <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-muted text-pretty">
              Most trip planning goes wrong at the last step: the total. Yatrao keeps the arithmetic
              inside every decision, so a trip costs what you think it costs.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Button to="/start" size="md">
                Start a trip
                <ArrowRight size={15} />
              </Button>
              <Button to="/plan" variant="secondary" size="md">
                Open the planner
              </Button>
            </div>
          </div>

          <ol className="grid gap-5 sm:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="group flex flex-col border-t border-line-strong pt-4">
                <div className="flex items-start justify-between">
                  <step.icon size={18} strokeWidth={1.7} className="mt-0.5 text-forest" />
                  <span className="font-serif text-[34px] leading-none text-line-strong transition-colors duration-300 group-hover:text-sage">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-3 text-[14px] leading-snug font-bold text-ink">{step.title}</h3>
                <p className="mt-1.5 flex-1 text-[12px] leading-relaxed text-muted">{step.copy}</p>
                <Link
                  to={step.to}
                  className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-forest hover:underline"
                >
                  {step.link}
                  <ArrowRight size={12} />
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <SectionHeading
          index="11"
          eyebrow="No invented numbers"
          title={
            <>
              What is <span className="display text-forest italic">live</span>, and what is an
              estimate
            </>
          }
          description="A travel site is only useful if you can tell the difference. This is where each figure comes from."
        />
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          {honest.map((item, index) => (
            <Reveal key={item.title} delay={index * 60}>
              <div className="flex h-full flex-col rounded-[12px] border border-line bg-surface p-5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sage-soft text-forest">
                  <item.icon size={15} strokeWidth={1.8} />
                </span>
                <h3 className="mt-3.5 text-[13.5px] font-bold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{item.copy}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <p className="mt-4 flex flex-wrap items-center gap-2 text-[11px] leading-relaxed text-muted">
          <Check size={12} className="text-sage-strong" />
          Hotel rates are labelled by the booking provider; places and distances come from
          OpenStreetMap. Forecasts and timetables are marked as estimates until a provider confirms them.
        </p>
      </section>

      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <div className="relative grid gap-6 overflow-hidden rounded-[16px] bg-forest px-6 py-9 text-cream sm:px-9 lg:grid-cols-[1.35fr_0.65fr] lg:items-end lg:px-12 lg:py-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-sage/25 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-10 h-56 w-56 rounded-full bg-terra/20 blur-3xl"
          />
          <div className="relative">
            <p className="text-[10.5px] font-bold tracking-[0.18em] text-cream/70 uppercase">
              Ready when you are
            </p>
            <h2 className="display mt-3 max-w-[22ch] text-[32px] text-cream sm:text-[40px]">
              Start with your dates. We&rsquo;ll do the arithmetic.
            </h2>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-cream/80">
              Three days in Fort Kochi, a week in the hills, or one long weekend in Goa — one plan,
              one total, and every choice still yours.
            </p>
            <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-cream/65">
              <UtensilsCrossed size={12} /> Food, rooms and routes in one place
              <span className="text-cream/30">·</span>
              <BedDouble size={12} /> No booking markup
            </p>
          </div>
          <div className="relative flex flex-col gap-2 sm:flex-row lg:justify-end">
            <Button to="/start" variant="terra">
              Start a trip
              <ArrowRight size={15} />
            </Button>
            <Button
              to="/stays"
              variant="secondary"
              className="border-cream/25 bg-transparent text-cream hover:border-cream/60 hover:bg-cream/10 hover:text-cream"
            >
              Find a stay
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
