import { Link } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  CalendarDays,
  Map as MapIcon,
  Radio,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import Hero from "../components/home/Hero";
import LiveStays from "../components/home/LiveStays";
import SectionHeading from "../components/ui/SectionHeading";
import Button from "../components/ui/Button";
import DestinationCard from "../components/destinations/DestinationCard";
import { destinations } from "../data/destinations";

const steps = [
  {
    icon: CalendarDays,
    title: "Set the dates and the place",
    copy: "One search covers rooms, guests and the nights you actually need. No account required to look.",
    to: "/stays",
    link: "Search stays",
  },
  {
    icon: BedDouble,
    title: "Compare rooms on the real total",
    copy: "Every card shows what the stay costs, whether the rate is live, and how far it is from the centre.",
    to: "/stays",
    link: "See live rates",
  },
  {
    icon: Wallet,
    title: "Keep the plan and the money together",
    copy: "Save the trip, add days and stops, and let the budget recalculate as the plan changes.",
    to: "/plan",
    link: "Open the planner",
  },
];

const honest = [
  {
    icon: Radio,
    title: "Rates come with a label",
    copy: "Live, cached or estimated is printed on every price. Nothing is dressed up as a quote when it is not one.",
  },
  {
    icon: MapIcon,
    title: "Maps and places from OpenStreetMap",
    copy: "Property locations, attractions and distances are OpenStreetMap data, attributed wherever they appear.",
  },
  {
    icon: ShieldCheck,
    title: "Your trips are yours",
    copy: "Signed in, a trip is stored in your Firebase account and readable by nobody else. Signed out, it stays in this browser.",
  },
];

export default function Home() {
  return (
    <>
      <Hero />

      <LiveStays />

      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <SectionHeading
          eyebrow="Where to go"
          title={
            <>
              Places worth{" "}
              <span className="font-serif font-normal text-forest italic">slowing down</span> for
            </>
          }
          description="Six in the south, chosen for the kind of trip where the travelling is part of the point."
          action={{ label: "All destinations", to: "/explore" }}
        />
        <div className="-mx-5 mt-7 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-1 no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
          {destinations.map((destination) => (
            <DestinationCard
              key={destination.slug}
              destination={destination}
              className="w-[272px] shrink-0 sm:w-auto"
            />
          ))}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          Starting budgets are seasonal estimates for a mid-range double room, not live rates. Open a
          destination to search real rooms for your dates.
        </p>
      </section>

      <section className="mt-16 border-y border-line bg-shell/60 lg:mt-24">
        <div className="mx-auto grid max-w-[1560px] gap-10 px-5 py-12 lg:grid-cols-[0.85fr_1.4fr] lg:gap-14 lg:px-8 lg:py-16">
          <div>
            <p className="eyebrow mb-2.5">How Yatrao works</p>
            <h2 className="text-[27px] leading-[1.12] font-bold tracking-[-0.03em] text-ink sm:text-[32px]">
              Plan the money first.{" "}
              <span className="font-serif font-normal text-forest italic">Then the fun.</span>
            </h2>
            <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-muted text-pretty">
              Most trip planning goes wrong at the last step: the total. Yatrao builds the arithmetic into
              every decision, so you know what a trip really costs before you commit to it.
            </p>
            <Button to="/plan" variant="secondary" size="md" className="mt-6">
              Open the planner
              <ArrowRight size={15} />
            </Button>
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
          eyebrow="No invented numbers"
          title={
            <>
              What is{" "}
              <span className="font-serif font-normal text-forest italic">live</span> here, and what
              is an estimate
            </>
          }
          description="A travel site is only useful if you can tell the difference. This is exactly where each figure on Yatrao comes from."
        />
        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          {honest.map((item) => (
            <div
              key={item.title}
              className="group flex flex-col rounded-[12px] border border-line bg-surface p-5 transition-[border-color,box-shadow,transform] duration-300 hover:-translate-y-0.5 hover:border-sage/60 hover:shadow-soft"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-sage-soft text-forest">
                <item.icon size={15} strokeWidth={1.8} />
              </span>
              <h3 className="mt-3.5 text-[13.5px] font-bold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{item.copy}</p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11px] leading-relaxed text-muted">
          Fares and timetables are not connected to a live provider yet, so treat anything with an
          estimated label as a sample rather than a quote.
        </p>
      </section>

      <section className="mx-auto mt-16 max-w-[1560px] px-5 lg:mt-24 lg:px-8">
        <div className="grid items-center gap-9 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div className="grid grid-cols-2 gap-3">
            <img
              src="/images/story-family.jpg"
              alt="A family packing a car for a road trip"
              loading="lazy"
              className="arch-top aspect-[4/5] w-full border border-line object-cover"
            />
            <img
              src="/images/food-kerala.jpg"
              alt="A Kerala fish curry served in a clay pot"
              loading="lazy"
              className="mt-7 aspect-[4/5] w-full rounded-[12px] border border-line object-cover"
            />
          </div>
          <div>
            <p className="eyebrow mb-2.5">Why we built Yatrao</p>
            <h2 className="text-[27px] leading-[1.12] font-bold tracking-[-0.03em] text-ink sm:text-[32px]">
              A family trip should not need a{" "}
              <span className="font-serif font-normal text-forest italic">spreadsheet</span>.
            </h2>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted text-pretty">
              Somewhere between the twelfth browser tab and the third group chat, planning a holiday stops
              being fun. We wanted one place that holds the dates, the rooms and the money — and says
              plainly when something is a good deal and when it is not.
            </p>
            <p className="mt-3 text-[13.5px] leading-relaxed text-muted text-pretty">
              Yatrao is built around Indian trips: hill stations reached by long bus rides, coastal towns
              with two good seasons, and families who need to know the total before they book anything.
            </p>
            <Button to="/about" variant="link" size="sm" className="mt-4">
              Read our approach
              <ArrowRight size={13} />
            </Button>
          </div>
        </div>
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
            <h2 className="mt-3 max-w-[24ch] font-serif text-[32px] leading-[1.1] text-cream sm:text-[38px]">
              Start with your dates. We&rsquo;ll do the arithmetic.
            </h2>
            <p className="mt-3 max-w-md text-[13px] leading-relaxed text-cream/80">
              Three days in Fort Kochi, a week across the hills, or one long weekend in Goa — the planner
              keeps the days, the stops and the total in one place.
            </p>
          </div>
          <div className="relative flex flex-col gap-2 sm:flex-row lg:justify-end">
            <Button to="/plan" variant="terra">
              Open the planner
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
