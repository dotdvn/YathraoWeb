import { Compass } from "lucide-react";
import Button from "../components/ui/Button";
import { useSeo } from "../lib/seo";

export default function NotFound() {
  useSeo({
    title: "Page not found",
    description: "That page does not exist. Head back to the Yathrao home page or browse the places we document.",
    private: true,
  });

  return (
    <section className="relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="paper-grid absolute inset-0 opacity-60" />
        <div className="absolute top-0 left-1/2 h-[420px] w-[420px] -translate-x-1/2 rounded-full bg-sage-soft/70 blur-3xl" />
        <div className="absolute bottom-0 left-1/4 h-[280px] w-[280px] rounded-full bg-terra-soft/60 blur-3xl" />
      </div>

      <div className="relative mx-auto flex max-w-[640px] flex-col items-center px-5 py-20 text-center lg:py-28">
      <span className="relative flex h-14 w-14 items-center justify-center rounded-full border border-line bg-surface text-sage shadow-soft">
        <span aria-hidden="true" className="absolute inset-0 -m-2 rounded-full border border-sage/20" />
        <Compass size={22} strokeWidth={1.6} />
      </span>
      <p className="eyebrow mt-5">404 · off the map</p>
      <h1 className="display mt-2 text-[32px] leading-tight text-ink">
        This road does not go anywhere.
      </h1>
      <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-muted">
        The page you were looking for is not here. The itinerary planner, the stays and the destination
        guides all are.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Button to="/">Back home</Button>
        <Button to="/plan" variant="secondary">
          Open the planner
        </Button>
      </div>

      <p className="mt-8 font-display text-[15px] leading-tight text-sage-strong italic">
        Sometimes the detour is the point.
      </p>
      </div>
    </section>
  );
}
