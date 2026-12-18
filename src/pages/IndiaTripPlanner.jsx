import { ArrowUpRight, CalendarDays, Compass, IndianRupee, MapPinned, TrainFront } from "lucide-react";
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

const COVERED = [
  { name: "Fort Kochi", slug: "fort-kochi", state: "Kerala", nights: "2 nights" },
  { name: "Munnar", slug: "munnar", state: "Kerala", nights: "3 nights" },
  { name: "Wayanad", slug: "wayanad", state: "Kerala", nights: "3 nights" },
  { name: "Varkala", slug: "varkala", state: "Kerala", nights: "3 nights" },
  { name: "Bengaluru", slug: "bengaluru", state: "Karnataka", nights: "2–3 nights" },
  { name: "Goa", slug: "goa", state: "Goa", nights: "3–4 nights" },
];

const FAQS = [
  {
    q: "Can Yathrao plan a trip anywhere in India?",
    a: "Yathrao's automatic draft is built from curated places for six destinations: Fort Kochi, Munnar, Wayanad, Varkala, Bengaluru and Goa. For other Indian places you can use place search to find locations and use the planner as an editable canvas with your own blocks, notes and expenses. We do not pretend to have a local plan for every town.",
  },
  {
    q: "Does Yathrao show live train or bus fares?",
    a: "No. Transport timetables and fares are not connected to live providers. The planner labels travel segments as planning estimates and lets you record your real transport costs in the budget.",
  },
  {
    q: "How do I budget an India trip in rupees?",
    a: "Set a total ceiling for the group, then split it into stay, transport, food, attractions, local travel and a buffer. Yathrao shows planned versus actual spending, per person and per day, and keeps every line editable.",
  },
  {
    q: "How many cities should I visit in one India trip?",
    a: "Fewer than you think. Every change of base costs at least half a day in transit plus packing and check-in. For a week, two bases is usually better than four; for ten days, three bases with a rest day in the middle is comfortable.",
  },
  {
    q: "Can I compare stays for any Indian city?",
    a: "The stay finder accepts a destination name, dates and guests. Results show room rates with a live, cached or estimated label, and totals for the nights you choose. Yathrao does not take a booking or payment.",
  },
];

const JSON_LD = [
  webPageJsonLd({
    path: "/india-trip-planner",
    name: "India Trip Planner: Routes, Budgets and Honest Coverage",
    description:
      "Plan an India trip with fewer bases, realistic travel days, a rupee budget and a day-by-day itinerary. Yathrao covers six curated destinations across Kerala, Karnataka and Goa.",
    about: "https://yathrao.com/india-trip-planner#destination",
    mainEntity: "https://yathrao.com/india-trip-planner#destination",
  }),
  {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    "@id": "https://yathrao.com/india-trip-planner#destination",
    name: "India",
    url: "https://yathrao.com/india-trip-planner",
    description:
      "A practical trip planning guide to India with route shapes, budgeting advice and coverage of six curated destinations.",
    inLanguage: "en-IN",
    touristType: ["Culture", "Heritage", "Nature", "Beach", "Food"],
  },
  breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "India trip planner", path: "/india-trip-planner" },
  ]),
  faqJsonLd(FAQS),
];

export default function IndiaTripPlanner() {
  useSeo({
    title: "India Trip Planner: Routes, Budgets and Honest Coverage",
    description:
      "Plan an India trip with realistic bases, fewer travel days and a budget in rupees. Yathrao covers Fort Kochi, Munnar, Wayanad, Varkala, Bengaluru and Goa with editable itineraries.",
    path: "/india-trip-planner",
    jsonLd: JSON_LD,
  });

  return (
    <>
      <PageHeader
        eyebrow="India trip planner"
        title="Plan an India Trip"
        accent="Without Losing the Thread"
        description="India rewards fewer bases and slower days. Yathrao keeps the route, the day plan and the rupees on one page, and is clear about which places it knows well and which ones you plan yourself."
        breadcrumb={[
          { label: "Home", path: "/" },
          { label: "India trip planner" },
        ]}
        action={
          <>
            <Button to="/start" size="md">
              Start an India trip
            </Button>
            <Button to="/explore" variant="secondary" size="md">
              Explore six places
            </Button>
          </>
        }
        stats={[
          { label: "Curated destinations", value: "6" },
          { label: "States covered", value: "Kerala, Karnataka, Goa" },
          { label: "Currency", value: "INR (₹)" },
          { label: "Cost", value: "Free" },
        ]}
      />

      <SeoSection
        eyebrow="Where we actually cover"
        title="Six curated destinations, honestly labelled"
        lede="Yathrao's automatic draft uses the places we have curated. That means six destinations get a thoughtful first day plan, and everywhere else gets a clean editable planner rather than invented attractions."
      >
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COVERED.map((place) => (
            <Link
              key={place.slug}
              to={`/explore/${place.slug}`}
              className="group surface flex items-center justify-between gap-3 p-4 transition-colors hover:border-sage/60"
            >
              <div>
                <h3 className="text-[14px] font-bold text-ink group-hover:text-forest">
                  {place.name}
                </h3>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  {place.state} · {place.nights} suggested
                </p>
              </div>
              <ArrowUpRight size={14} className="shrink-0 text-sage" />
            </Link>
          ))}
        </div>
        <div className="mt-4 rounded-[10px] border border-line bg-sage-soft/40 p-4 text-[12.5px] leading-relaxed text-forest">
          <span className="font-bold">For other Indian places:</span> use the place search on{" "}
          <Link to="/explore" className="font-semibold underline">
            Explore
          </Link>{" "}
          and the stay finder with any town or city. In the planner, add your own days, custom
          blocks, notes and expenses. Yathrao will not invent a curated day for a place it does not
          cover.
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Route shapes"
        title="Three starter shapes that do not overpack"
        lede="These are planning ideas, not fixed packages. Use the guide pages for seasons and getting-there notes, then build the days in the planner."
        className="border-t border-line"
      >
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            {
              title: "3 days · one city",
              route: "Fort Kochi",
              copy:
                "A long weekend around one walkable base. Heritage lanes, cafés and the ferry. No car needed until the airport run.",
              links: [
                { to: "/explore/fort-kochi", label: "Fort Kochi guide" },
                { to: "/travel-planning-guide", label: "Planning method" },
              ],
            },
            {
              title: "7–8 days · Kerala coast and hills",
              route: "Fort Kochi → Munnar → Varkala",
              copy:
                "One city, one hill station and one beach. Two or three nights in each keeps the road days reasonable and leaves room for weather.",
              links: [
                { to: "/kerala-trip-planner", label: "Kerala trip planner" },
                { to: "/explore/munnar", label: "Munnar guide" },
              ],
            },
            {
              title: "6 days · city and coast",
              route: "Bengaluru → Goa",
              copy:
                "A city break followed by a slower coast. Travel between them is an estimated segment in the planner, so add your real transport time when you book it.",
              links: [
                { to: "/explore/bengaluru", label: "Bengaluru guide" },
                { to: "/explore/goa", label: "Goa guide" },
              ],
            },
          ].map((shape) => (
            <div key={shape.title} className="surface flex flex-col p-5">
              <p className="eyebrow">{shape.title}</p>
              <h3 className="mt-1 font-display text-[21px] leading-tight text-ink">{shape.route}</h3>
              <p className="mt-2 flex-1 text-[12.5px] leading-relaxed text-muted">{shape.copy}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {shape.links.map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="link-quiet inline-flex items-center gap-1"
                  >
                    {link.label} <ArrowUpRight size={11} />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="How Yathrao helps"
        title="Built for how travel in India actually works"
        className="border-t border-line"
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              {
                icon: CalendarDays,
                title: "Day-by-day draft",
                copy:
                  "Generate a starting plan for any covered destination, then edit the blocks and times. Pace can be relaxed, balanced or packed.",
              },
              {
                icon: TrainFront,
                title: "Transport modes",
                copy:
                  "Planner blocks cover train, bus, metro, ferry, taxi, auto, car, bike and walk, with typical average speeds for the estimate.",
              },
              {
                icon: MapPinned,
                title: "Map and nearby places",
                copy:
                  "See stops on a route map and search nearby places from OpenStreetMap data when you want to add something local.",
              },
              {
                icon: IndianRupee,
                title: "Budget in rupees",
                copy:
                  "Set a group budget in ₹ and compare planned and actual costs per person and per day, with a buffer line for the unexpected.",
              },
            ].map((item) => (
              <div key={item.title} className="surface p-4">
                <item.icon size={18} strokeWidth={1.7} className="text-forest" />
                <h3 className="mt-3 text-[13.5px] font-bold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{item.copy}</p>
              </div>
            ))}
          </div>
          <Screenshot
            src="/images/seo/planner-budget.jpg"
            alt="Yathrao budget screen for a Fort Kochi trip showing planned total in rupees, per-person cost, category bars and remaining ceiling"
            caption="A real budget screen: planned total, per-person cost and the remaining ceiling, with editable categories."
            width="1440"
            height="1000"
          />
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Practical advice"
        title="Four rules that save an India itinerary"
        className="border-t border-line"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            {
              title: "Count travel days as days",
              copy:
                "A train or a hill drive is not dead time, but it is not sightseeing time either. Put the transfer in the itinerary and leave the evening free.",
            },
            {
              title: "Give each base at least two nights",
              copy:
                "One night means arrive, sleep, leave. Two nights gives you one full day. Three lets the trip breathe and gives you room for a rainy morning.",
            },
            {
              title: "Keep a real buffer in the budget",
              copy:
                "Local taxis, entry fees, festival surcharges and a late checkout add up. Add a buffer line and record actual spending as you go.",
            },
            {
              title: "Book on the provider's site",
              copy:
                "Yathrao is a planner, not an agent. Confirm rates, cancellation terms and timings with the hotel or transport operator before you pay anyone.",
            },
          ].map((item) => (
            <div key={item.title} className="flex gap-3 rounded-[12px] border border-line bg-surface p-4">
              <Compass size={17} strokeWidth={1.7} className="mt-0.5 shrink-0 text-sage" />
              <div>
                <h3 className="text-[13px] font-bold text-ink">{item.title}</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{item.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Questions"
        title="India trip planner FAQ"
        className="border-t border-line"
      >
        <FaqList items={FAQS} />
      </SeoSection>

      <CtaBand
        title="Pick one base and build a real plan."
        copy="Free to use. Yathrao does not book or take payment. Start with a draft, edit every block and keep the budget honest."
        primary={{ to: "/start", label: "Start planning" }}
        secondary={{ to: "/kerala-trip-planner", label: "Kerala trip planner" }}
      />

      <RelatedPages
        links={[
          {
            to: "/travel-planner",
            title: "Online travel planner",
            copy: "See the workflow, screenshots and full feature list.",
          },
          {
            to: "/travel-itinerary-planner",
            title: "Travel itinerary planner",
            copy: "How editable blocks and travel segments work.",
          },
          {
            to: "/explore",
            title: "Destination guides",
            copy: "Six places with seasons, ideal nights and honest notes.",
          },
        ]}
      />
    </>
  );
}
