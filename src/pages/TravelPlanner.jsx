import {
  BedDouble,
  CalendarDays,
  Calculator,
  Compass,
  IndianRupee,
  MapPin,
  MapPinned,
  ShieldCheck,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import PageHeader from "../components/ui/PageHeader";
import {
  CtaBand,
  FaqList,
  RelatedPages,
  Screenshot,
  SeoSection,
} from "../components/seo/SeoContent";
import { useSeo, breadcrumbJsonLd, faqJsonLd, webPageJsonLd } from "../lib/seo";

const FAQS = [
  {
    q: "Is Yathrao free to use?",
    a: "Yes. Yathrao has no paid plan and takes no payment. You sign in with a free account to start and save trips. Yathrao does not sell rooms, tickets or tours, so there are no booking fees.",
  },
  {
    q: "Does Yathrao book hotels, trains or activities?",
    a: "No. Yathrao helps you plan and keep the arithmetic in one place. Stay rates show whether they are live, cached or estimated, and bookings still happen on the provider's own site.",
  },
  {
    q: "Which destinations does the automatic draft cover?",
    a: "The automatic draft is built from the places we have curated: Fort Kochi, Munnar, Wayanad, Varkala, Bengaluru and Goa. For other places you can still use the planner as an editable canvas with your own days, blocks, notes and expenses.",
  },
  {
    q: "Are travel times and prices live?",
    a: "No. Travel times between stops are labelled planning estimates based on distance and a typical speed for the mode you choose. No live timetable is connected. Room rates carry a live, cached or estimated label, and every total is arithmetic, not a quote.",
  },
  {
    q: "Can I use the travel planner on my phone?",
    a: "Yes. The planner, destination guides and stay finder work on small screens. The day timeline and map stack so you can read and edit a day without a desktop.",
  },
  {
    q: "Can I share a trip with someone travelling with me?",
    a: "Yes. A trip can be published as a read-only link from the Share screen. You choose when to publish it and can revoke the link later. The public link shows the plan, not your account details.",
  },
];

const JSON_LD = [
  webPageJsonLd({
    path: "/travel-planner",
    name: "Online Travel Planner for India",
    description:
      "Plan trips in one place: pick a destination, build a day-by-day draft, edit itinerary blocks, compare stays and food, and track the budget.",
    type: "WebPage",
    about: "https://yathrao.com/travel-planner#app",
    mainEntity: "https://yathrao.com/travel-planner#app",
  }),
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": "https://yathrao.com/travel-planner#app",
    name: "Yathrao Travel Planner",
    url: "https://yathrao.com/travel-planner",
    description:
      "A free online travel planner for India with editable itinerary blocks, route map, stay discovery, food discovery and a trip budget.",
    applicationCategory: "TravelApplication",
    operatingSystem: "Web browser",
    isAccessibleForFree: true,
    inLanguage: "en-IN",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "INR",
    },
    publisher: { "@id": "https://yathrao.com/#organization" },
    featureList: [
      "Editable day-by-day itinerary blocks",
      "Automatic draft with suggested times",
      "Travel segments with estimated duration by mode",
      "Route map",
      "Destination guides and place search",
      "Stay finder with labelled rates",
      "Food and café discovery",
      "Trip budget with planned and actual spending",
    ],
  },
  breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Travel planner", path: "/travel-planner" },
  ]),
  faqJsonLd(FAQS),
];

const FEATURES = [
  {
    icon: CalendarDays,
    title: "Editable itinerary blocks",
    copy:
      "Each day is made of blocks: a visit, a meal, a train, a rest, a hotel check-in or a custom note. Add, edit, move or delete any block at any time.",
  },
  {
    icon: Sparkles,
    title: "Suggested times, not a fixed schedule",
    copy:
      "A new draft gets start times from your pace and the travel between stops. You can move a block, shift the rest of the day or set the time yourself.",
  },
  {
    icon: MapPin,
    title: "Travel segments between stops",
    copy:
      "The planner estimates travel between stops on the route and lets you choose walk, auto, taxi, car, bike, metro, bus, train or ferry.",
  },
  {
    icon: Compass,
    title: "Destination discovery",
    copy:
      "Six curated guides with seasons, ideal nights and honest planning notes, plus place search and a map for exploring other places in India.",
  },
  {
    icon: BedDouble,
    title: "Stay discovery",
    copy:
      "Search rooms by place, dates and guests. Rates are marked live, cached or estimated, and totals include the nights you actually chose.",
  },
  {
    icon: UtensilsCrossed,
    title: "Food and café discovery",
    copy:
      "Find curated restaurants, cafés and bakeries, shortlist what looks good and add a meal to your itinerary yourself.",
  },
  {
    icon: IndianRupee,
    title: "Budget that adds up",
    copy:
      "Set a ceiling and edit each line: stay, transport, food, attractions and local travel. See per-person and per-day figures, then log what you actually spend.",
  },
  {
    icon: MapPinned,
    title: "Trip organisation",
    copy:
      "Keep drafts and saved trips together, print or save a PDF, publish a read-only share link and keep a checklist for the trip.",
  },
];

export default function TravelPlanner() {
  useSeo({
    title: "Online Travel Planner to Create Your Perfect Trip",
    description:
      "Plan your next trip in one place with Yathrao: destination guides, an editable day-by-day itinerary, travel segments, stay and food discovery, and a trip budget. Free to use.",
    path: "/travel-planner",
    jsonLd: JSON_LD,
  });

  return (
    <>
      <PageHeader
        eyebrow="Online travel planner"
        title="Plan Your Next Trip,"
        accent="All in One Place"
        description="Yathrao brings destination research, a day-by-day itinerary, travel between stops, stays, food and a running budget into one free online travel planner built for trips in India."
        breadcrumb={[
          { label: "Home", to: "/" },
          { label: "Travel planner" },
        ]}
        action={
          <>
            <Button to="/start" size="md">
              Start planning free <Sparkles size={14} />
            </Button>
            <Button to="/explore" variant="secondary" size="md">
              Explore destinations
            </Button>
          </>
        }
        stats={[
          { label: "Cost", value: "Free" },
          { label: "Curated guides", value: "6" },
          { label: "Payments taken", value: "None" },
          { label: "Works on", value: "Phone + desktop" },
        ]}
      />

      <SeoSection
        eyebrow="What Yathrao does"
        title="A travel planning tool that shows its working"
        lede="Most trips fall apart in the gaps between tabs: a map in one place, room prices in another, a notes file somewhere else. Yathrao puts the plan, the route and the cost on the same page, and labels every estimate as an estimate."
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: Compass,
              title: "Start with a place and dates",
              copy:
                "Pick a destination and dates, or browse the guides first. The planner turns your answers into a first draft you can edit.",
            },
            {
              icon: CalendarDays,
              title: "Shape each day",
              copy:
                "Add visits, meals, travel and rest. Move blocks between days, check the route and keep the pace realistic.",
            },
            {
              icon: Calculator,
              title: "See the cost as you go",
              copy:
                "Each choice feeds the budget. Compare the planned total with your ceiling and record actual spending on the trip.",
            },
          ].map((item, index) => (
            <div key={item.title} className="surface p-5">
              <div className="flex items-center justify-between">
                <item.icon size={19} strokeWidth={1.7} className="text-forest" />
                <span className="text-[10.5px] font-bold text-muted">0{index + 1}</span>
              </div>
              <h3 className="mt-3 text-[14px] leading-snug font-bold text-ink">
                {item.title}
              </h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{item.copy}</p>
            </div>
          ))}
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="The real workflow"
        title="How the planner works, screen by screen"
        lede="These are screenshots from the working planner, not mockups. The example is a three-day Fort Kochi trip generated from the Create a trip form and then left editable."
        className="border-t border-line"
      >
        <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
          <Screenshot
            src="/images/seo/planner-overview.jpg"
            alt="Yathrao trip planner showing a three-day Fort Kochi itinerary with day tabs, stop count, estimated budget and a route map"
            caption="The planner opens on one trip: day tabs, stop and budget totals, the day timeline and a route map."
            width="1440"
            height="1000"
            eager
          />
          <div className="space-y-4">
            <h3 className="text-[15px] font-bold text-ink">Start in three questions</h3>
            <p className="text-[13px] leading-relaxed text-muted">
              Choose where you are starting from, the destination, dates and travellers. Then set a
              budget, travel pace, interests and the way you like to stay and travel. Nothing is
              locked: every answer can be changed in the planner.
            </p>
            <p className="text-[13px] leading-relaxed text-muted">
              Yathrao builds a draft from the curated places it actually has for that destination.
              You are never handed a finished package, just a sensible first day plan.
            </p>
            <Screenshot
              src="/images/seo/planner-start.jpg"
              alt="Create a trip step in Yathrao with fields for starting city, destination, dates, travellers and a live draft summary for Fort Kochi"
              caption="Create a trip: destination, dates, travellers and a live draft summary."
              width="1440"
              height="1100"
            />
          </div>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
          <div>
            <Badge tone="forest">Budget</Badge>
            <h3 className="mt-3 font-display text-[23px] leading-tight text-ink">
              Edit the day, then read the ledger
            </h3>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              The budget page turns your choices into lines you can follow: stay, transport, food,
              attractions, local travel and other costs. It shows planned and actual spending, a
              per-person and per-day figure, and how much of your ceiling is left.
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Every line is editable and every total is plain arithmetic. Room rates keep their
              live, cached or estimated label so you know what kind of number you are looking at.
            </p>
          </div>
          <Screenshot
            src="/images/seo/planner-budget.jpg"
            alt="Yathrao budget page showing a planned total of 24,650 rupees for a Fort Kochi trip, per-person cost and a breakdown by category"
            caption="Budget screen: planned total, per-person cost, category breakdown and remaining ceiling."
            width="1440"
            height="1000"
          />
        </div>

        <figure className="mt-10 grid gap-5 rounded-[14px] border border-line bg-surface p-5 sm:grid-cols-[180px_1fr] sm:items-center sm:p-6">
          <img
            src="/images/seo/planner-mobile.jpg"
            alt="Yathrao trip planner on a phone showing Fort Kochi days, travellers, stops and the estimated budget"
            width="390"
            height="844"
            loading="lazy"
            decoding="async"
            className="mx-auto w-[180px] rounded-[14px] border border-line bg-ground object-cover"
          />
          <div>
            <h3 className="font-display text-[22px] leading-tight text-ink">
              The same plan in your pocket
            </h3>
            <p className="mt-2 max-w-[60ch] text-[13px] leading-relaxed text-muted">
              On a phone the planner stacks into a single column with day tabs you can scroll
              sideways. The budget, checklist and saved plan are easy to reach while you are
              travelling. For a paper copy, use the print or PDF action from the planner.
            </p>
          </div>
        </figure>
      </SeoSection>

      <SeoSection
        eyebrow="What is inside"
        title="Features that are built, not promised"
        lede="Every item below works in the planner today. If something is an estimate or depends on a provider, the interface says so."
        className="border-t border-line"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((item) => (
            <div key={item.title} className="surface flex flex-col p-4">
              <item.icon size={18} strokeWidth={1.7} className="text-forest" />
              <h3 className="mt-3 text-[13.5px] leading-snug font-bold text-ink">
                {item.title}
              </h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{item.copy}</p>
            </div>
          ))}
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="The honest bit"
        title="Free, with clear limits"
        lede="A planner is only useful if you know what it does not do. These are the limits you should expect."
        className="border-t border-line"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: ShieldCheck,
              title: "No payments, no bookings",
              copy:
                "Yathrao takes no payment and never books a room, ticket or activity. When you are ready to book, you do it on the provider's site.",
            },
            {
              icon: IndianRupee,
              title: "Estimates are labelled",
              copy:
                "Travel times are planning estimates, not navigation or timetables. Stay rates show live, cached or estimated status. Totals are arithmetic, not quotations.",
            },
            {
              icon: Compass,
              title: "Curated coverage, not every place",
              copy:
                "Automatic drafts cover six destinations we know well. Elsewhere, use the planner as an editable canvas and add your own blocks and notes.",
            },
            {
              icon: MapPinned,
              title: "A free account keeps trips together",
              copy:
                "Sign in to start and save trips. Accounts use Firebase sign-in; your trips stay private to your account unless you publish a read-only share link.",
            },
          ].map((item) => (
            <div key={item.title} className="flex gap-3 rounded-[12px] border border-line bg-surface p-4">
              <item.icon size={17} strokeWidth={1.7} className="mt-0.5 shrink-0 text-sage" />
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
        title="Before you start planning"
        className="border-t border-line"
      >
        <FaqList items={FAQS} />
      </SeoSection>

      <CtaBand />

      <RelatedPages
        links={[
          {
            to: "/travel-itinerary-planner",
            title: "Travel itinerary planner",
            copy: "How blocks, suggested times and travel segments work in detail.",
          },
          {
            to: "/kerala-trip-planner",
            title: "Kerala trip planner",
            copy: "Plan Fort Kochi, Munnar, Wayanad and Varkala with realistic bases.",
          },
          {
            to: "/india-trip-planner",
            title: "India trip planner",
            copy: "Routes, travel days, budgets and honest coverage across India.",
          },
          {
            to: "/travel-planning-guide",
            title: "Travel planning guide",
            copy: "A practical step-by-step method you can use with any tool.",
          },
          {
            to: "/explore",
            title: "Destination guides",
            copy: "Six honest field guides with seasons, nights and rates.",
          },
          {
            to: "/stays",
            title: "Find a stay",
            copy: "Search rooms with labelled rates and totals for your dates.",
          },
        ]}
      />
    </>
  );
}
