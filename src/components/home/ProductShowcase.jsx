import { ArrowRight, ArrowUpRight, BedDouble, Check, MapPin, UtensilsCrossed } from "lucide-react";
import { Link } from "react-router-dom";
import SectionHeading from "../ui/SectionHeading";

/* Every preview here is a still picture of a real screen, drawn with the same
   tokens. Nothing is clickable and no rate, rating or availability is invented —
   prices only appear when a provider returns them. */

function Note({ children }) {
  return (
    <p className="mt-3 border-t border-line/80 pt-2.5 text-[10.5px] leading-snug text-muted-soft">
      {children}
    </p>
  );
}

function StayPreview() {
  const rows = [
    { name: "Heritage house, Fort Kochi", area: "Near the waterfront", save: "Free cancellation" },
    { name: "Backwater cottage, Kumbalangi", area: "6 km from town", save: "Breakfast included" },
    { name: "Garden stay, Mattancherry", area: "Walk to the palace", save: "Pay at the property" },
  ];

  return (
    <div className="overflow-hidden rounded-[10px] border border-line bg-ground/70">
      <div className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
        <span className="text-[10px] font-bold tracking-[0.12em] text-muted uppercase">
          Fort Kochi · 3 nights · 2 guests
        </span>
        <span className="rounded-full border border-line bg-surface px-2 py-0.5 text-[9.5px] font-semibold text-forest">
          List + map
        </span>
      </div>
      <div className="grid sm:grid-cols-[1.15fr_1fr]">
        <div className="divide-y divide-line/80">
          {rows.map((row) => (
            <div key={row.name} className="flex items-start justify-between gap-2 px-3 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-bold text-ink">{row.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[9.5px] text-muted">
                  <MapPin size={9} aria-hidden="true" /> {row.area}
                </p>
                <p className="mt-0.5 text-[9.5px] text-sage-strong">{row.save}</p>
              </div>
              <span className="shrink-0 rounded-[5px] border border-line bg-surface px-1.5 py-1 text-center">
                <span className="block text-[8px] leading-none text-muted">per night</span>
                <span className="mt-0.5 block text-[9.5px] leading-none font-bold text-forest">Live rate</span>
              </span>
            </div>
          ))}
        </div>
        <div className="relative hidden border-l border-line bg-sage-soft/60 sm:block">
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-60"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(78,107,84,0.12) 1px, transparent 1px), linear-gradient(to bottom, rgba(78,107,84,0.12) 1px, transparent 1px)",
              backgroundSize: "26px 26px",
            }}
          />
          <span className="absolute top-[22%] left-[24%] rounded-full border border-line-strong bg-surface px-1.5 py-0.5 text-[8.5px] font-bold text-forest shadow-sm">
            ₹
          </span>
          <span className="absolute top-[48%] left-[56%] rounded-full border border-line-strong bg-surface px-1.5 py-0.5 text-[8.5px] font-bold text-forest shadow-sm">
            ₹
          </span>
          <span className="absolute top-[70%] left-[30%] rounded-full border border-forest bg-forest px-1.5 py-0.5 text-[8.5px] font-bold text-cream shadow-sm">
            2
          </span>
          <span className="absolute right-2 bottom-2 rounded-[3px] bg-ground/90 px-1 text-[7.5px] text-muted">
            © OpenStreetMap
          </span>
        </div>
      </div>
    </div>
  );
}

function ItineraryPreview() {
  const stops = [
    { time: "08:30", title: "Breakfast at a bakery", meta: "Chosen by you", icon: UtensilsCrossed },
    { time: "10:00", title: "Dutch Palace, Mattancherry", meta: "4 km · 12 min by car", icon: MapPin },
    { time: "13:15", title: "Chinese fishing nets", meta: "2 km · 9 min walk", icon: MapPin },
    { time: "18:30", title: "Kathakali, make-up from 5 pm", meta: "Booked for Day 1", icon: BedDouble },
  ];

  return (
    <div className="rounded-[10px] border border-line bg-ground/70 p-3">
      <div className="flex items-center gap-1.5" aria-hidden="true">
        {["Day 1", "Day 2", "Day 3"].map((day, index) => (
          <span
            key={day}
            className={
              index === 0
                ? "rounded-full bg-forest px-2.5 py-1 text-[9.5px] font-bold text-cream"
                : "rounded-full border border-line bg-surface px-2.5 py-1 text-[9.5px] font-semibold text-muted"
            }
          >
            {day}
          </span>
        ))}
      </div>
      <ol className="mt-2.5 space-y-0">
        {stops.map((stop, index) => (
          <li key={stop.title} className="relative flex gap-2.5 pb-2.5 last:pb-0">
            {index < stops.length - 1 ? (
              <span aria-hidden="true" className="absolute top-3.5 left-[27px] h-full w-px bg-line" />
            ) : null}
            <span className="w-11 shrink-0 pt-0.5 text-[9.5px] font-bold text-muted tabular-nums">{stop.time}</span>
            <span className="mt-1 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-sage/60 bg-sage-soft text-forest">
              <stop.icon size={8} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[11px] leading-tight font-semibold text-ink">{stop.title}</span>
              <span className="mt-0.5 block text-[9.5px] leading-tight text-muted">{stop.meta}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function ChoicesPreview() {
  const choices = [
    { label: "Heritage house", tag: "stay" },
    { label: "Backwater cottage", tag: "stay" },
    { label: "Filter coffee, 7 am", tag: "food" },
    { label: "Kathakali, evening", tag: "place" },
    { label: "Street food walk", tag: "food" },
  ];

  return (
    <div className="rounded-[10px] border border-line bg-ground/70 p-3">
      <ul className="space-y-1.5">
        {choices.map((choice, index) => (
          <li
            key={choice.label}
            className="flex items-center gap-2 rounded-[6px] border border-line bg-surface px-2 py-1.5"
          >
            <span
              className={
                index < 3
                  ? "flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[3px] bg-forest text-cream"
                  : "h-3.5 w-3.5 shrink-0 rounded-[3px] border border-line-strong bg-ground"
              }
            >
              {index < 3 ? <Check size={9} strokeWidth={3.5} aria-hidden="true" /> : null}
            </span>
            <span className="min-w-0 flex-1 truncate text-[10.5px] font-medium text-ink">{choice.label}</span>
            <span className="shrink-0 text-[8.5px] font-semibold tracking-[0.08em] text-muted uppercase">
              {choice.tag}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BudgetPreview() {
  const parts = [
    { label: "Stay", value: 42, tone: "bg-forest" },
    { label: "Food", value: 22, tone: "bg-sage-strong" },
    { label: "Travel", value: 18, tone: "bg-terra" },
    { label: "Entries", value: 8, tone: "bg-gold" },
    { label: "Buffer", value: 10, tone: "bg-line-strong" },
  ];

  return (
    <div className="rounded-[10px] border border-line bg-ground/70 p-3">
      <div className="flex items-baseline justify-between">
        <span className="text-[9.5px] font-bold tracking-[0.12em] text-muted uppercase">Trip total</span>
        <span className="price text-[15px] font-bold text-forest">₹45,000</span>
      </div>
      <div className="mt-2 flex h-2.5 overflow-hidden rounded-full">
        {parts.map((part) => (
          <span key={part.label} className={part.tone} style={{ width: `${part.value}%` }} />
        ))}
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 sm:grid-cols-3">
        {parts.map((part) => (
          <li key={part.label} className="flex items-center gap-1.5 text-[9.5px] text-muted">
            <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${part.tone}`} />
            {part.label}
            <span className="ml-auto font-semibold text-ink tabular-nums">{part.value}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Panel({ kicker, title, copy, preview, note, action, className }) {
  return (
    <article
      className={`flex flex-col rounded-[14px] border border-line bg-surface p-4 sm:p-5 ${className || ""}`}
    >
      <p className="text-[9.5px] font-bold tracking-[0.16em] text-terra-strong uppercase">{kicker}</p>
      <h3 className="mt-1.5 font-display text-[21px] leading-[1.1] text-ink">{title}</h3>
      <p className="mt-1.5 text-[12px] leading-relaxed text-muted">{copy}</p>
      <div className="mt-3.5">{preview}</div>
      {action ? (
        <Link
          to={action.to}
          className="group mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-forest"
        >
          <span className="border-b border-transparent pb-0.5 transition-colors group-hover:border-forest/40">
            {action.label}
          </span>
          <ArrowRight
            size={12}
            className="transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      ) : null}
      {note ? <Note>{note}</Note> : null}
    </article>
  );
}

export default function ProductShowcase() {
  return (
    <section className="mx-auto mt-12 max-w-[1560px] px-5 lg:mt-16 lg:px-8">
      <SectionHeading
        eyebrow="Inside the app"
        title={
          <>
            Less scrolling, more{" "}
            <span className="display text-forest italic">deciding</span>
          </>
        }
        description="Here are four parts of Yathrao, shown as they look today. These are pictures, not live results — open the real screen from any link."
        action={{ label: "Start planning", to: "/start" }}
      />

      <div className="mt-6 grid gap-3 lg:grid-cols-12">
        <Panel
          className="lg:col-span-7"
          kicker="Compare rooms"
          title="Every room, every provider, in one place"
          copy="Pick your dates and area. Read the list next to a map of the same rooms. Each rate tells you which provider sent it. We don't make prices up and we don't add a mark-up."
          preview={<StayPreview />}
          action={{ label: "Open the stay search", to: "/stays" }}
          note="A drawing of the live split-screen search. A rate only appears when a provider sends one."
        />

        <div className="grid gap-3 lg:col-span-5">
          <Panel
            kicker="Build the days"
            title="An itinerary with distances that matter"
            copy="Places, food stops and travel time, in the order you'll do them. Distances come from where the places really are."
            preview={<ItineraryPreview />}
            note="One example day in Fort Kochi. The times and names are yours to change."
          />
        </div>

        <Panel
          className="lg:col-span-5"
          kicker="Your call"
          title="We recommend. You choose."
          copy="Tick the hotels, cafés and attractions you like. Swap out anything we suggest. The plan should sound like you, not like us."
          preview={<ChoicesPreview />}
          action={{ label: "Browse food & cafés", to: "/eat" }}
        />

        <Panel
          className="lg:col-span-7"
          kicker="Know the total"
          title="See what the trip costs before you book"
          copy="Stay, food, travel and entry tickets add up in one place. Live rates and rough estimates are marked differently, so the total never pretends to be a quote."
          preview={<BudgetPreview />}
          action={{ label: "Open the budget", to: "/budget" }}
          note="An example plan. Your own numbers come from the stays, stops and spending you pick."
        />
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-muted">
        These previews use the same styles as the app. We label them as examples on purpose.
        <ArrowUpRight size={11} className="ml-1 inline-block text-sage-strong" aria-hidden="true" />
      </p>
    </section>
  );
}
