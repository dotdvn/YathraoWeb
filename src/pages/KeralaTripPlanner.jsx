import { ArrowUpRight, BedDouble, CalendarDays, IndianRupee, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import {
  CtaBand,
  FaqList,
  RelatedPages,
  Screenshot,
  SeoSection,
} from "../components/seo/SeoContent";
import { useSeo, breadcrumbJsonLd, faqJsonLd, webPageJsonLd } from "../lib/seo";

const KERALA = [
  {
    name: "Fort Kochi",
    slug: "fort-kochi",
    nights: "2–3 nights",
    season: "Oct – Mar",
    copy:
      "Colonial lanes, Chinese fishing nets, cafés and the ferry to Ernakulam. Small enough to walk, and the easiest first base if you land in Kochi.",
  },
  {
    name: "Munnar",
    slug: "munnar",
    nights: "2–3 nights",
    season: "Sep – May",
    copy:
      "Tea terraces, cool air and slow hill roads. Give it two full days so one can be a road day and the other a tea estate day.",
  },
  {
    name: "Wayanad",
    slug: "wayanad",
    nights: "2–3 nights",
    season: "Oct – Mar",
    copy:
      "Rainforest, caves and homestays in the hills. The sights are spread out, so a car or a driver is part of the plan, not an extra.",
  },
  {
    name: "Varkala",
    slug: "varkala",
    nights: "2–3 nights",
    season: "Nov – Mar",
    copy:
      "A red cliff above the Arabian Sea, cafés along the path and a long beach walk. Good last stop before flying out of Thiruvananthapuram.",
  },
];

const FAQS = [
  {
    q: "How many days do you need for a Kerala trip?",
    a: "A comfortable first trip is about seven nights: two or three bases with a day around each. Five nights works if you pick one coast and one hill station. Trying to fit Fort Kochi, Munnar, Wayanad and Varkala into one week leaves most of that week in a car.",
  },
  {
    q: "Which Kerala places can Yathrao plan automatically?",
    a: "Fort Kochi, Munnar, Wayanad and Varkala are four of the six destinations covered by Yathrao. The planner builds a day-by-day draft from curated places for each of them, and you can edit every block afterwards.",
  },
  {
    q: "Does Yathrao book Kerala hotels or houseboats?",
    a: "No. The stay finder shows room results with a live, cached or estimated rate label and a total for your dates. Booking and payment happen on the provider's own site.",
  },
  {
    q: "Are the travel times between Kerala towns live?",
    a: "No. Travel segments in the planner are planning estimates based on distance and a typical speed for the mode you choose. Kerala hill roads and monsoon weather can make a trip longer than the estimate. Add a buffer before a train, ferry or flight.",
  },
  {
    q: "Can I plan a Kerala trip without a car?",
    a: "Yes, if you choose places with good rail or ferry links such as Fort Kochi and Varkala. Munnar and Wayanad are harder without a vehicle; the guides explain the nearest airport, railway station and road transfer for each place.",
  },
];

const JSON_LD = [
  webPageJsonLd({
    path: "/kerala-trip-planner",
    name: "Kerala Trip Planner: Build a Day-by-Day Plan",
    description:
      "Plan a Kerala trip with realistic bases, nights and a day-by-day itinerary for Fort Kochi, Munnar, Wayanad and Varkala.",
    about: "https://yathrao.com/kerala-trip-planner#destination",
    mainEntity: "https://yathrao.com/kerala-trip-planner#destination",
  }),
  {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    "@id": "https://yathrao.com/kerala-trip-planner#destination",
    name: "Kerala",
    url: "https://yathrao.com/kerala-trip-planner",
    description:
      "A travel planning guide to Kerala with recommended bases, seasons and a sample week-long route. Yathrao covers Fort Kochi, Munnar, Wayanad and Varkala.",
    inLanguage: "en-IN",
    containedInPlace: { "@type": "Country", name: "India" },
    touristType: ["Culture", "Nature", "Beach", "Food"],
  },
  breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Kerala trip planner", path: "/kerala-trip-planner" },
  ]),
  faqJsonLd(FAQS),
];

export default function KeralaTripPlanner() {
  useSeo({
    title: "Kerala Trip Planner: Build a Day-by-Day Plan",
    description:
      "Plan a Kerala trip with honest bases and night counts for Fort Kochi, Munnar, Wayanad and Varkala, a sample 7-night route and a free trip planner for the details.",
    path: "/kerala-trip-planner",
    jsonLd: JSON_LD,
  });

  return (
    <>
      <PageHeader
        eyebrow="Kerala trip planner"
        title="Plan a Kerala Trip,"
        accent="Day by Day"
        description="Kerala looks small on a map and then you spend a week in a car. Pick a few bases, give each enough nights and keep the hill roads and ferries honest. Yathrao covers four Kerala destinations in depth."
        breadcrumb={[
          { label: "Home", to: "/" },
          { label: "Kerala trip planner" },
        ]}
        action={
          <>
            <Button to="/start?destination=Fort%20Kochi" size="md">
              Start a Kerala trip
            </Button>
            <Button to="/explore" variant="secondary" size="md">
              Read the guides
            </Button>
          </>
        }
        stats={[
          { label: "Kerala guides", value: "4" },
          { label: "Best window", value: "Oct – Mar" },
          { label: "Cost", value: "Free" },
          { label: "Bookings taken", value: "None" },
        ]}
      />

      <SeoSection
        eyebrow="The four bases"
        title="Where to base yourself in Kerala"
        lede="Each of these has a full field guide with seasons, a starting nightly estimate and getting-there notes. The night counts are a sensible pace, not a rule."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {KERALA.map((place) => (
            <Link
              key={place.slug}
              to={`/explore/${place.slug}`}
              className="group surface flex flex-col p-5 transition-colors hover:border-sage/60"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-[23px] leading-tight text-ink group-hover:text-forest">
                  {place.name}
                </h3>
                <ArrowUpRight size={15} className="mt-1 shrink-0 text-sage" />
              </div>
              <p className="mt-1 text-[11px] font-semibold text-sage-strong">
                {place.nights} · {place.season}
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-muted">{place.copy}</p>
              <span className="mt-3 text-[11.5px] font-semibold text-forest">
                Read the {place.name} guide →
              </span>
            </Link>
          ))}
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="A sample route"
        title="Seven nights: Kochi, Munnar and Varkala"
        lede="This is a comfortable first Kerala trip if you fly in and out of different airports. It leaves out Wayanad on purpose: adding it would turn a holiday into a road trip."
        className="border-t border-line"
      >
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <ol className="space-y-3">
            {[
              {
                day: "Nights 1–2",
                place: "Fort Kochi",
                copy:
                  "Land in Kochi, take the ferry and walk the colonial lanes. Two nights gives you one full day for heritage, cafés and the fishing nets at sunset.",
              },
              {
                day: "Nights 3–5",
                place: "Munnar",
                copy:
                  "Travel to the hills and stay three nights. One day for tea country, one for a slower viewpoint and market morning, and enough slack for mist.",
              },
              {
                day: "Nights 6–7",
                place: "Varkala",
                copy:
                  "Head south to the cliff. Use the last full day for the beach and a long breakfast, then leave from Thiruvananthapuram.",
              },
              {
                day: "Day 8",
                place: "Fly out",
                copy:
                  "Keep the flight after midday if you can. Road time from Varkala to the airport is usually short, but traffic is not yours to control.",
              },
            ].map((entry, index) => (
              <li key={entry.day} className="surface flex gap-4 p-4">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-cream">
                  {index + 1}
                </span>
                <div>
                  <p className="text-[10px] font-bold tracking-[0.14em] text-sage-strong uppercase">
                    {entry.day}
                  </p>
                  <h3 className="mt-0.5 text-[14px] font-bold text-ink">{entry.place}</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{entry.copy}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="space-y-4">
            <Screenshot
              src="/images/seo/planner-overview.jpg"
              alt="Yathrao trip planner showing an editable three-day Fort Kochi itinerary with day tabs, estimated budget and a route map"
              caption="A real Fort Kochi draft in the planner. Each day is editable, and the map shows the stops in order."
              width="1440"
              height="1000"
            />
            <p className="text-[12px] leading-relaxed text-muted">
              In Yathrao you do not have to plan the whole route at once. Start with one base, build
              its days, then add the next base as a separate trip or add extra days to the same
              plan. The route map and budget update as you go.
            </p>
          </div>
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Planning in Yathrao"
        title="What the planner does for a Kerala trip"
        className="border-t border-line"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: CalendarDays,
              title: "Curated day drafts",
              copy:
                "Fort Kochi, Munnar, Wayanad and Varkala all have curated places, so the automatic draft has real sights, zones and suggested times to start from.",
            },
            {
              icon: BedDouble,
              title: "Stay finder",
              copy:
                "Search rooms by dates and guests. Rates are marked live, cached or estimated, with the total for your nights.",
            },
            {
              icon: UtensilsCrossed,
              title: "Food discovery",
              copy:
                "Curated cafés and restaurants around the places in your plan. Shortlist them, then drop a meal into the day yourself.",
            },
            {
              icon: IndianRupee,
              title: "Rupee budget",
              copy:
                "Set a total budget, edit stay, transport, food and entry lines, then compare planned versus actual spending per person and per day.",
            },
          ].map((item) => (
            <div key={item.title} className="surface p-4">
              <item.icon size={18} strokeWidth={1.7} className="text-forest" />
              <h3 className="mt-3 text-[13.5px] font-bold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{item.copy}</p>
            </div>
          ))}
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Honest limits"
        title="What to double-check before you go"
        className="border-t border-line"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            {
              title: "Hill roads and monsoon",
              copy:
                "The travel time estimate between Munnar and the coast uses a typical average. Hill roads, rain and festival traffic can add a lot. Do not book a tight train after a hill transfer.",
            },
            {
              title: "Ferries and trains",
              copy:
                "Yathrao does not connect to live timetables. Check the ferry or train time with the operator and add the real departure as a travel block.",
            },
            {
              title: "Rates are not quotes",
              copy:
                "Room rates show their status and can change. Use the total as a planning number, then confirm on the provider's site before booking.",
            },
            {
              title: "Coverage",
              copy:
                "We cover four Kerala destinations with curated places. Other Kerala towns can still be added as custom blocks, but Yathrao will not invent a day plan for them.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-[12px] border border-line bg-surface p-4">
              <h3 className="text-[13px] font-bold text-ink">{item.title}</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">{item.copy}</p>
            </div>
          ))}
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Questions"
        title="Kerala trip planning FAQ"
        className="border-t border-line"
      >
        <FaqList items={FAQS} />
      </SeoSection>

      <CtaBand
        title="Start with Fort Kochi, Munnar, Wayanad or Varkala."
        copy="Pick a destination and dates. Yathrao builds a draft you can edit, budget and share. Free to use, no booking fees."
        primary={{ to: "/start", label: "Plan a Kerala trip" }}
        secondary={{ to: "/travel-itinerary-planner", label: "How the planner works" }}
      />

      <RelatedPages
        links={[
          {
            to: "/travel-planner",
            title: "Online travel planner",
            copy: "The full feature set and workflow in one place.",
          },
          {
            to: "/india-trip-planner",
            title: "India trip planner",
            copy: "Planning longer routes across states without losing days.",
          },
          {
            to: "/travel-planning-guide",
            title: "Travel planning guide",
            copy: "A practical method for dates, bases, transport and budgets.",
          },
        ]}
      />
    </>
  );
}
