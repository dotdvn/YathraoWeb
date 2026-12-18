import { ArrowUpRight, Check, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import {
  CtaBand,
  FaqList,
  RelatedPages,
  SeoSection,
} from "../components/seo/SeoContent";
import { useSeo, breadcrumbJsonLd, faqJsonLd, webPageJsonLd } from "../lib/seo";

const FAQS = [
  {
    q: "How far ahead should I plan a trip?",
    a: "Plan the shape early and the details later. Dates, budget ceiling and bases are worth deciding weeks or months ahead, especially for trains, flights and peak season. Day-by-day blocks can wait until the week before, when you know the weather and your energy.",
  },
  {
    q: "How do I choose a travel planner website?",
    a: "Look for a tool that shows its estimates clearly, lets you edit the plan, works on a phone, keeps your data private and does not pretend to have live prices or availability it cannot verify. A planner should help you decide, not hide the arithmetic.",
  },
  {
    q: "Is it better to plan every hour of a trip?",
    a: "No. Plan around fixed points like transport, tickets and check-in, then leave gaps. One anchor in the morning and one in the afternoon is usually enough. A plan with no slack breaks on the first delayed train.",
  },
  {
    q: "How do I budget for a trip without guessing?",
    a: "Start with transport and accommodation, since those are the largest and easiest to check. Then estimate food, attractions and local travel per day. Add a buffer of at least ten percent and record actual spending during the trip.",
  },
  {
    q: "Should I share my itinerary with other people?",
    a: "Share the plan with people travelling with you, and leave a copy at home. A read-only link is safer than sending screenshots that quickly go stale. Do not share booking references or personal documents in public.",
  },
];

const JSON_LD = [
  {
    ...webPageJsonLd({
      path: "/travel-planning-guide",
      name: "How to Plan a Trip: A Practical Travel Planning Guide",
      description:
        "A step-by-step guide to planning a trip: dates, bases, transport, daily pacing, budgeting, bookings and how to judge a travel planner tool.",
      type: "Article",
    }),
    headline: "How to Plan a Trip: A Practical Travel Planning Guide",
    datePublished: "2026-12-16",
    dateModified: "2026-12-16",
    author: { "@type": "Organization", name: "Yathrao", url: "https://yathrao.com/" },
    publisher: { "@id": "https://yathrao.com/#organization" },
    image: "https://yathrao.com/og.jpg",
  },
  breadcrumbJsonLd([
    { name: "Home", path: "/" },
    { name: "Travel planning guide", path: "/travel-planning-guide" },
  ]),
  faqJsonLd(FAQS),
];

const STEPS = [
  {
    n: "01",
    title: "Set the shape: dates, nights, budget and pace",
    copy:
      "Before you look at a single hotel, decide how many nights you have, what you can spend in total and how fast you want to move. Write the numbers down. A relaxed pace means fewer stops and more time in one place; a packed pace is fine for a city break, less so for a hill road.",
  },
  {
    n: "02",
    title: "Choose bases, not a checklist of sights",
    copy:
      "A base is a place you sleep for two nights or more. Two bases in a week is usually better than four. Each base should have a reason: heritage lanes, tea country, a beach, a city you want to walk. Group day trips around each base so you are not crossing the same town twice.",
  },
  {
    n: "03",
    title: "Put transport in the plan first",
    copy:
      "Trains, flights, buses and hill drives are fixed points. Add the real departure and arrival times first, then arrange the days around them. Leave a generous buffer between a hill drive and a booked train. Never assume two connections will meet.",
  },
  {
    n: "04",
    title: "Build each day around areas and meals",
    copy:
      "Pick one area for the morning and one for the afternoon. Put lunch somewhere near the middle. Add a rest block after a heavy morning, and stop planning once the day is full. An itinerary that needs every minute to go right is not a plan, it is a hope.",
  },
  {
    n: "05",
    title: "Price it before you book it",
    copy:
      "List stay, transport, food, attractions and local travel separately. Add a buffer for the things you did not think of. Use per-person and per-day figures to see if the total is realistic. During the trip, record what you actually spend and compare it with the plan.",
  },
  {
    n: "06",
    title: "Book on provider sites, then keep one copy",
    copy:
      "Book rooms and tickets with the hotel, airline, railway or operator. Save confirmations in one place. Keep the final plan somewhere you can read offline or on paper, and share a read-only version with the people travelling with you.",
  },
];

export default function TravelPlanningGuide() {
  useSeo({
    title: "How to Plan a Trip: A Practical Travel Planning Guide",
    description:
      "A practical travel planning guide: choose dates and bases, plan transport first, pace each day, budget honestly, and judge a travel planner website on what it really does.",
    path: "/travel-planning-guide",
    type: "article",
    jsonLd: JSON_LD,
  });

  return (
    <>
      <PageHeader
        eyebrow="Travel planning guide"
        title="How to Plan a Trip,"
        accent="Step by Step"
        description="A good trip plan is not a minute-by-minute schedule. It is a small set of decisions that make the rest of the trip easier. This guide explains a method you can use with a notebook, a spreadsheet or Yathrao."
        breadcrumb={[
          { label: "Home", path: "/" },
          { label: "Travel planning guide" },
        ]}
        action={
          <>
            <Button to="/start" size="md">
              Try it in the planner
            </Button>
            <Button to="/travel-planner" variant="secondary" size="md">
              See the travel planner
            </Button>
          </>
        }
      />

      <SeoSection
        eyebrow="The method"
        title="Six steps from a rough idea to a real trip"
        lede="Do these in order. Skipping the first two steps is why so many itineraries collapse on day two."
      >
        <ol className="grid gap-4 sm:grid-cols-2">
          {STEPS.map((step) => (
            <li key={step.n} className="surface flex gap-4 p-5">
              <span className="font-display text-[24px] leading-none text-sage-strong italic">
                {step.n}
              </span>
              <div>
                <h3 className="text-[14px] leading-snug font-bold text-ink">{step.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{step.copy}</p>
              </div>
            </li>
          ))}
        </ol>
      </SeoSection>

      <SeoSection
        eyebrow="Choosing a tool"
        title="How to judge a travel planner website"
        lede="There is no single best travel planner website for everyone. Judge one on whether it helps you make decisions and whether it is honest about what it knows."
        className="border-t border-line"
      >
        <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-[12px] border border-line bg-surface p-5">
            <p className="eyebrow mb-3">Worth checking</p>
            <ul className="space-y-2.5">
              {[
                "You can edit every part of the plan, including the order and times.",
                "Estimates are labelled as estimates, not presented as live data.",
                "It works on a phone, not only a desktop.",
                "It shows cost totals in your currency, with per-person or per-day figures.",
                "You can print, export or share the plan without locking it behind an account you cannot leave.",
                "It says clearly what it does not do: bookings, live availability, timetables.",
              ].map((item) => (
                <li key={item} className="flex gap-2 text-[12.5px] leading-relaxed text-muted">
                  <Check size={14} className="mt-0.5 shrink-0 text-forest" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="space-y-4">
            <h3 className="font-display text-[22px] leading-tight text-ink">
              Where Yathrao fits
            </h3>
            <p className="text-[13px] leading-relaxed text-muted">
              Yathrao is a free online travel planner built for India. It covers the middle of the
              method: destination guides, a day-by-day itinerary with editable blocks, travel
              segments between stops, stay and food discovery, and a budget that separates planned
              from actual spending.
            </p>
            <p className="text-[13px] leading-relaxed text-muted">
              It does not book anything, take payment or claim live timetables. Automatic drafts
              cover six curated destinations. For everywhere else, it gives you a clean editor and
              lets you build the days yourself.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/travel-planner" className="link-quiet inline-flex items-center gap-1">
                Online travel planner <ArrowUpRight size={11} />
              </Link>
              <Link to="/travel-itinerary-planner" className="link-quiet inline-flex items-center gap-1">
                Travel itinerary planner <ArrowUpRight size={11} />
              </Link>
            </div>
          </div>
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Common mistakes"
        title="What usually goes wrong"
        className="border-t border-line"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            {
              title: "Too many bases",
              copy:
                "Every hotel change eats half a day. Count transfer days as travel days and cut one base before you add another.",
            },
            {
              title: "No slack",
              copy:
                "Museums close, trains run late and rain happens. Leave an empty block in the afternoon and a buffer in the budget.",
            },
            {
              title: "Unpriced plans",
              copy:
                "A plan that ignores food, local transport and entry fees is a wish list. Price every category, then adjust the plan to fit.",
            },
          ].map((item) => (
            <div key={item.title} className="surface p-4">
              <Compass size={17} strokeWidth={1.7} className="text-sage" />
              <h3 className="mt-3 text-[13px] font-bold text-ink">{item.title}</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">{item.copy}</p>
            </div>
          ))}
        </div>
      </SeoSection>

      <SeoSection
        eyebrow="Questions"
        title="Travel planning FAQ"
        className="border-t border-line"
      >
        <FaqList items={FAQS} />
      </SeoSection>

      <CtaBand
        title="Put the method to work on your next trip."
        copy="Start with dates, destination and budget. Yathrao makes the first draft and shows the arithmetic. You stay in control."
        primary={{ to: "/start", label: "Start planning" }}
        secondary={{ to: "/explore", label: "Browse destinations" }}
      />

      <RelatedPages
        links={[
          {
            to: "/travel-planner",
            title: "Online travel planner",
            copy: "What Yathrao does, with real screenshots of the planner.",
          },
          {
            to: "/travel-itinerary-planner",
            title: "Travel itinerary planner",
            copy: "Editable blocks, suggested times and travel segments.",
          },
          {
            to: "/kerala-trip-planner",
            title: "Kerala trip planner",
            copy: "A worked example of the method for a week in Kerala.",
          },
          {
            to: "/india-trip-planner",
            title: "India trip planner",
            copy: "Route shapes, rupee budgets and honest coverage.",
          },
        ]}
      />
    </>
  );
}
