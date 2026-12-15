import { ArrowRight, Calculator, Database, MapPinned, ShieldCheck } from "lucide-react";
import Button from "../components/ui/Button";
import PageHeader from "../components/ui/PageHeader";
import DemoNote from "../components/ui/DemoNote";
import { useSeo, breadcrumbJsonLd } from "../lib/seo";

const principles = [
  {
    icon: Calculator,
    title: "Show the total, not the teaser",
    copy: "A nightly rate is not a price. We show the whole stay, the return fare and the daily spend, then add it up where you can see it.",
  },
  {
    icon: MapPinned,
    title: "Distance is a cost",
    copy: "Cheaper rooms far from the things you came to see are not cheaper. Travel time and local transport belong in the decision.",
  },
  {
    icon: ShieldCheck,
    title: "Say what is real",
    copy: "Rates carry the provider's status, places come from OpenStreetMap, and anything estimated says so. Nothing pretends to be live availability, and nothing takes a payment.",
  },
];

export default function About() {
  useSeo({
    title: "About Yathrao: How the Planner Works",
    description:
      "What Yathrao does, what is real and what is not, and how the trip plan, budget and map work. Built to be honest about demo data.",
    path: "/about",
    jsonLd: breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "About", path: "/about" },
    ]),
  });
  return (
    <>
      <PageHeader
        eyebrow="About Yathrao"
        title="Every journey deserves"
        accent="a better plan."
        description="Yathrao started with one real trip: finding affordable stays, nearby places, good food and transport meant jumping between countless websites and maps. We wanted it in one place."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "About" }]}
      />

      <section className="mx-auto max-w-[1460px] px-5 py-10 lg:px-8 lg:py-14">
        <div className="grid items-start gap-9 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <p className="max-w-lg text-[14px] leading-relaxed text-muted text-pretty">
              Yathrao makes travel planning simpler, more transparent and more personal — keeping travellers
              in control of their choices and budgets.
            </p>
            <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-muted text-pretty">
              Inspired by <em className="font-display text-[15px] text-ink italic">yatra</em>, meaning journey,
              Yathrao is built around one simple idea:
            </p>
            <p className="mt-5 max-w-lg font-display text-[22px] leading-tight text-forest italic">
              Every journey, made easier.
            </p>
          </div>
          <figure>
            <img
              src="/images/street-kochi.jpg"
              alt="A motorbike loaded with sacks on a Fort Kochi street"
              className="aspect-[4/3] w-full rounded-[var(--radius-card)] border border-line object-cover"
            />
            <figcaption className="mt-2 text-[11px] text-muted">
              Fort Kochi, 8:40am · photograph from Pexels
            </figcaption>
          </figure>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-[1460px] px-5 lg:px-8">
        <div className="grid gap-5 border-y border-line py-8 sm:grid-cols-3">
          {principles.map((item, index) => (
            <div key={item.title} className="flex flex-col">
              <div className="flex items-center justify-between">
                <item.icon size={19} strokeWidth={1.7} className="text-forest" />
                <span className="text-[10.5px] font-bold text-muted">0{index + 1}</span>
              </div>
              <h2 className="mt-3 text-[14px] leading-snug font-bold text-ink">{item.title}</h2>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{item.copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-[1460px] px-5 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-14">
          <div>
            <p className="eyebrow mb-2.5">The honest bit</p>
            <h2 className="display text-[27px] leading-tight text-ink sm:text-[32px]">
              What is real, and what is not.
            </h2>
            <p className="mt-3 text-[13px] leading-relaxed text-muted">
              Yathrao is a working planner, not a mockup. Itineraries, budgets, maps and comparisons are real
              interactions with your own trip. Accounts sync through Firebase; bookings still happen on the
              provider's site.
            </p>
            <DemoNote className="mt-4">
              No guaranteed live inventory, fares, timetables or availability. No payments. Signed out, your
              trips live in this browser; signed in, they are private to your Firebase account.
            </DemoNote>
          </div>

          <div className="overflow-hidden rounded-[12px] border border-line bg-surface">
            <div className="grid grid-cols-[1fr_auto] gap-3 border-b border-line bg-ground/50 px-4 py-2.5 text-[10px] font-bold tracking-[0.12em] text-muted uppercase">
              <span>In the prototype</span>
              <span>Status</span>
            </div>
            {[
              ["Destinations, stays, attractions", "Demo data"],
              ["Transport timetables and fares", "Demo data"],
              ["Itinerary, map and budget maths", "Working"],
              ["Saved trips", "Browser + account"],
              ["Accounts and sync", "Firebase"],
              ["Booking and payments", "On provider sites"],
            ].map(([label, status]) => (
              <div key={label} className="grid grid-cols-[1fr_auto] items-center gap-3 border-b border-line px-4 py-2.5 last:border-0">
                <span className="text-[12.5px] text-ink">{label}</span>
                <span className="text-[10.5px] font-semibold text-muted">{status}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-[1460px] px-5 lg:mt-16 lg:px-8">
        <div className="rounded-[14px] border border-line bg-surface p-5 sm:p-7">
          <div className="flex items-start gap-3">
            <Database size={18} className="mt-0.5 shrink-0 text-sage" />
            <div>
              <h2 className="h-sub text-ink">Built to grow into a real product</h2>
              <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-muted">
                The interface is deliberately separated from its data. Stays come from one module, transport from
                another, and trips are persisted through a single storage layer — so changing the auth
                provider, saved-trip sync, live inventory or a routing API is a matter of replacing those
                seams, not rebuilding the screens.
              </p>
              <ul className="mt-4 grid gap-2 text-[12px] text-ink/80 sm:grid-cols-2">
                {[
                  "Firebase sign-in and private per-user trips",
                  "Live stay inventory and rates",
                  "IRCTC / bus provider fare lookups",
                  "Real map routing and travel times",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <span className="h-1 w-1 rounded-full bg-terra" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-10 max-w-[1460px] px-5 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-[13px] font-bold tracking-[0.1em] text-muted uppercase">Credits</h2>
            <p className="mt-2 text-[12px] leading-relaxed text-muted">
              Photography by contributors to Pexels. State boundaries derived from Natural Earth, simplified for
              the itinerary map. Typefaces: Manrope and Instrument Serif, both under the SIL Open Font Licence.
            </p>
          </div>
          <div className="sm:text-right">
            <Button to="/plan" size="md">
              Open the planner
              <ArrowRight size={14} />
            </Button>
            <p className="mt-2 text-[11px] text-muted">
              Or write to us at{" "}
              <a
                href="mailto:support@dotdvn.me"
                className="font-semibold text-forest hover:underline"
              >
                support@dotdvn.me
              </a>
              .
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
