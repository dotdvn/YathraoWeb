import {
  ArrowLeftRight,
  CalendarDays,
  Clock,
  MapPin,
  Printer,
  Share2,
  Sparkles,
} from "lucide-react";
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

const FAQS = [
  {
    q: "What is a travel itinerary planner?",
    a: "A travel itinerary planner helps you turn dates and places into a day-by-day schedule. Yathrao does that with editable blocks for visits, meals, travel, stays and rest, plus a route map and budget.",
  },
  {
    q: "Can I change an itinerary after Yathrao builds it?",
    a: "Yes. The generated draft is a starting point. Add, edit, reorder or delete any block, move a block to another day, add a day or replace a stop. Your manual edits are kept.",
  },
  {
    q: "How does Yathrao estimate travel time between stops?",
    a: "It uses straight-line distance between the stops and a typical average speed for the mode you pick, plus a small buffer for city conditions. The result is labelled a planning estimate. It is not live traffic, a timetable or navigation.",
  },
  {
    q: "Will Yathrao overwrite times I set myself?",
    a: "No. Manual times are not overwritten. Automatic suggestions are only used when you ask for an auto-plan or when a block has no time yet. If two blocks overlap, Yathrao offers to move the following block instead of silently changing your plan.",
  },
  {
    q: "Can I print or share my itinerary?",
    a: "Yes. Print or save the plan as a PDF from the planner, and publish a read-only link from the Share screen when you want to send it to someone travelling with you.",
  },
];

const JSON_LD = [
  webPageJsonLd({
    path: "/travel-itinerary-planner",
    name: "Travel Itinerary Planner with Editable Blocks",
    description:
      "Build a day-by-day travel itinerary with editable blocks, suggested times, travel segments, a route map and a printable plan.",
    about: "https://yathrao.com/travel-itinerary-planner#app",
    mainEntity: "https://yathrao.com/travel-itinerary-planner#app",
  }),
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": "https://yathrao.com/travel-itinerary-planner#app",
    name: "Yathrao Itinerary Planner",
    url: "https://yathrao.com/travel-itinerary-planner",
    description:
      "Day-by-day itinerary builder with editable visit, travel, food, stay and rest blocks, suggested times, travel segments and route map.",
    applicationCategory: "TravelApplication",
    operatingSystem: "Web browser",
    isAccessibleForFree: true,
    inLanguage: "en-IN",
    publisher: { "@id": "https://yathrao.com/#organization" },
  },
  breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Travel itinerary planner", path: "/travel-itinerary-planner" },
  ]),
  faqJsonLd(FAQS),
];

const BLOCK_GROUPS = [
  {
    title: "Plan blocks",
    items: ["Visit or attraction", "Food or restaurant", "Hotel or stay", "Shopping", "Rest or break", "Custom activity"],
    copy:
      "Use a plan block for anything where you stay in one place: a museum, lunch, check-in, a market or a slow chai break.",
  },
  {
    title: "Travel blocks",
    items: ["Travel by road", "Metro", "Bus", "Train", "Ferry or water metro"],
    copy:
      "Use a travel block for movement between two places. Pick the mode and Yathrao uses a typical average speed for that mode.",
  },
];

export default function TravelItineraryPlanner() {
  useSeo({
    title: "Travel Itinerary Planner with Editable Blocks",
    description:
      "Plan a day-by-day travel itinerary with editable blocks for visits, meals and travel. See suggested times, travel segments between stops and a route map. Free to use.",
    path: "/travel-itinerary-planner",
    jsonLd: JSON_LD,
  });

  return (
    <>
      <PageHeader
        eyebrow="Travel itinerary planner"
        title="Build a Travel Itinerary"
        accent="You Can Actually Change"
        description="A good itinerary is not a minute-by-minute contract. Yathrao gives you a structured day with editable blocks, sensible suggested times and travel segments between stops, so the plan still works when the day does not."
        breadcrumb={[
          { label: "Home", to: "/" },
          { label: "Travel itinerary planner" },
        ]}
        action={
          <>
            <Button to="/start" size="md">
              Build my itinerary <Sparkles size={14} />
            </Button>
            <Button to="/travel-planner" variant="secondary" size="md">
              See the full planner
            </Button>
          </>
        }
      />

      <SeoSection
        eyebrow="Blocks, not rigid rows"
        title="A day you can rearrange without starting over"
        lede="Each day in the planner is a timeline of blocks. A block has a type, a title, a start time and a duration. Some fields can stay empty: saving never forces you to fill every box."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {BLOCK_GROUPS.map((group) => (
            <div key={group.title} className="surface p-5">
              <p className="eyebrow mb-2">{group.title}</p>
              <div className="flex flex-wrap gap-1.5">
                {group.items.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-line bg-ground/60 px-2.5 py-1 text-[11px] font-semibold text-ink"
                  >
                    {item}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-muted">{group.copy}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: CalendarDays,
              title: "Move blocks between days",
              copy:
                "Weather turns, a museum is closed or you simply want a slower morning. Move a block to another day without rebuilding the rest.",
            },
            {
              icon: ArrowLeftRight,
              title: "Reorder or swap stops",
              copy:
                "Arrange the day in the order that makes sense on the map. The day timeline and route map update together.",
            },
            {
              icon: MapPin,
              title: "Add your own anything",
              copy:
                "Not every good stop is on a list. Add a custom activity for a friend's recommendation, a shop or a long lunch.",
            },
          ].map((item) => (
            <div key={item.title} className="flex gap-3">
              <item.icon size={17} strokeWidth={1.7} className="mt-0.5 shrink-0 text-forest" />
              <div>
                <h3 className="text-[13px] font-bold text-ink">{item.title}</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{item.copy}</p>
              </div>
            </div>
          ))}
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Time estimation"
        title="Suggested automatically, edited manually"
        lede="An itinerary is mostly a question of time. Yathrao helps you see whether a day fits before you are standing outside a closed gate at 6pm."
        className="border-t border-line"
      >
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <div className="space-y-4">
            {[
              {
                icon: Sparkles,
                title: "Automatic draft",
                copy:
                  "The Create a trip form asks for dates, travellers, budget, pace and interests. The planner builds a day-by-day draft from the curated places it has, with start times that account for visits and travel between stops.",
              },
              {
                icon: Clock,
                title: "Manual control",
                copy:
                  "Change a start time, set a duration or insert a break yourself. Manual times are kept; an auto-plan does not erase your edits.",
              },
              {
                icon: CalendarDays,
                title: "Adjust the day",
                copy:
                  "Running late? Shift the remaining stops later in one action. Overlapping blocks can be moved to the end of the block above them instead of sitting on top of each other.",
              },
            ].map((item) => (
              <div key={item.title} className="surface flex gap-3 p-4">
                <item.icon size={17} strokeWidth={1.7} className="mt-0.5 shrink-0 text-forest" />
                <div>
                  <h3 className="text-[13.5px] font-bold text-ink">{item.title}</h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{item.copy}</p>
                </div>
              </div>
            ))}
          </div>
          <Screenshot
            src="/images/seo/planner-overview.jpg"
            alt="Yathrao itinerary planner showing a three-day Fort Kochi plan with day tabs, start and end dates, pace options and a route map"
            caption="A generated draft: day tabs, dates, pace, stop totals and the route map stay in view while you edit."
            width="1440"
            height="1000"
          />
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Travel segments"
        title="Travel time between stops is part of the plan"
        lede="Two places can look close on a map and still take an hour. The planner estimates the segment between stops and lets you choose how you would make it."
        className="border-t border-line"
      >
        <div className="surface p-5 sm:p-6">
          <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
            <div>
              <h3 className="font-display text-[22px] leading-tight text-ink">
                Modes with realistic averages
              </h3>
              <p className="mt-2 text-[13px] leading-relaxed text-muted">
                Walk, bike, auto, taxi, car, metro, bus, train and ferry each carry a typical
                average speed and a small buffer. Choose the one you will really use, not the most
                optimistic one.
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {["Walk", "Bike", "Auto", "Taxi", "Car", "Metro", "Bus", "Train", "Ferry"].map(
                  (mode) => (
                    <span
                      key={mode}
                      className="rounded-full border border-line bg-ground/60 px-2.5 py-1 text-[11px] font-semibold text-ink"
                    >
                      {mode}
                    </span>
                  ),
                )}
              </div>
            </div>
            <div className="rounded-[10px] border border-line bg-ground/50 p-4">
              <p className="text-[11px] font-bold tracking-[0.14em] text-sage-strong uppercase">
                Read this first
              </p>
              <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
                Every travel time is a planning estimate based on distance and a typical speed. It
                is not live traffic, a train timetable, a bus schedule or turn-by-turn navigation.
                For a fixed train or flight, add the real departure time and leave a generous
                buffer.
              </p>
            </div>
          </div>
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Finishing the plan"
        title="Print it, share it, keep it with you"
        className="border-t border-line"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              icon: Printer,
              title: "Print or PDF",
              copy:
                "Print-friendly itinerary output lets you carry the day plan without opening the app on a slow connection.",
            },
            {
              icon: Share2,
              title: "Read-only share link",
              copy:
                "Publish a link so friends or family can read the plan. You can revoke the link when the trip is over.",
            },
            {
              icon: MapPin,
              title: "Checklist and notes",
              copy:
                "Keep the practical parts close: a packing checklist, trip notes and alerts built from your own saved dates.",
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
        eyebrow="Questions"
        title="Itinerary planner FAQ"
        className="border-t border-line"
      >
        <FaqList items={FAQS} />
      </SeoSection>

      <CtaBand
        title="Turn a rough idea into a real day plan."
        copy="Start with three questions. Edit every block after that. No payment, no booking, no pressure."
        primary={{ to: "/start", label: "Start a trip" }}
        secondary={{ to: "/kerala-trip-planner", label: "Kerala trip planner" }}
      />

      <RelatedPages
        links={[
          {
            to: "/travel-planner",
            title: "Online travel planner",
            copy: "The whole picture: discovery, itinerary, stays, food and budget.",
          },
          {
            to: "/travel-planning-guide",
            title: "Travel planning guide",
            copy: "How to plan a trip step by step, with or without an app.",
          },
          {
            to: "/india-trip-planner",
            title: "India trip planner",
            copy: "How to plan multi-city routes across India without overpacking.",
          },
          {
            to: "/kerala-trip-planner",
            title: "Kerala trip planner",
            copy: "Where to base yourself in Kerala and how many nights to give each place.",
          },
        ]}
      />
    </>
  );
}
