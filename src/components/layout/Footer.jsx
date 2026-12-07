import { Link } from "react-router-dom";
import { Mail, MapPin, ArrowUpRight } from "lucide-react";
import Logo from "../brand/Logo";
import { destinations } from "../../data/destinations";

const planLinks = [
  { label: "Start a trip", to: "/start" },
  { label: "Trip planner", to: "/plan" },
  { label: "Food & cafés", to: "/eat" },
  { label: "Find a stay", to: "/stays" },
  { label: "Getting there", to: "/transport" },
  { label: "Budget manager", to: "/budget" },
  { label: "Travel vault", to: "/vault" },
  { label: "Trip companion", to: "/companion" },
];

const companyLinks = [
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
  { label: "Privacy policy", to: "/legal#privacy" },
  { label: "Terms", to: "/legal#terms" },
];

export default function Footer() {
  return (
    <footer className="relative mt-24 overflow-hidden bg-forest text-cream/80">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-10 h-72 w-72 rounded-full bg-sage/15 blur-3xl" />
        <div className="absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-terra/10 blur-3xl" />
      </div>
      <div className="relative mx-auto max-w-[1560px] px-5 py-14 lg:px-8 lg:py-18">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div>
            <Logo tone="light" />
            <p className="mt-4 max-w-[15rem] text-[13px] leading-relaxed text-cream/70">
              A calmer way to plan an Indian trip. Real rooms, the running total and the plan, in one place.
            </p>
            <p className="mt-6 font-serif text-[26px] leading-tight text-cream italic">
              Go places.
              <br />
              Make memories.
            </p>
            <div className="mt-6 flex items-center gap-2">
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Yatrao on Instagram"
                className="rounded-full border border-cream/20 p-2 text-cream/70 transition-colors hover:border-cream/50 hover:text-cream"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Yatrao on YouTube"
                className="rounded-full border border-cream/20 p-2 text-cream/70 transition-colors hover:border-cream/50 hover:text-cream"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <rect x="2" y="5" width="20" height="14" rx="4" />
                  <path d="M10.5 9.2l5 2.8-5 2.8z" fill="currentColor" stroke="none" />
                </svg>
              </a>
              <a
                href="mailto:hello@yatrao.in"
                aria-label="Email Yatrao"
                className="rounded-full border border-cream/20 p-2 text-cream/70 transition-colors hover:border-cream/50 hover:text-cream"
              >
                <Mail size={15} />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-[10.5px] font-bold tracking-[0.18em] text-cream/65 uppercase">Explore destinations</h3>
            <ul className="mt-4 space-y-2.5">
              {destinations.map((d) => (
                <li key={d.slug}>
                  <Link
                    to={`/explore/${d.slug}`}
                    className="group flex items-center justify-between text-[13px] text-cream/75 transition-colors hover:text-cream"
                  >
                    {d.name}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10.5px] font-bold tracking-[0.18em] text-cream/65 uppercase">Travel planning</h3>
            <ul className="mt-4 space-y-2.5">
              {planLinks.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="group flex items-center justify-between text-[13px] text-cream/75 transition-colors hover:text-cream">
                    {link.label}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-[10.5px] font-bold tracking-[0.18em] text-cream/65 uppercase">Company</h3>
            <ul className="mt-4 space-y-2.5">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="group flex items-center justify-between text-[13px] text-cream/75 transition-colors hover:text-cream">
                    {link.label}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-cream/15 pt-6 text-[11.5px] text-cream/65 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Yatrao. Every journey, made easier.</p>
          <p className="flex items-center gap-1.5">
            <MapPin size={12} /> Made in Thiruvalla
          </p>
        </div>
        <p className="mt-5 max-w-3xl text-[11px] leading-relaxed text-cream/65">
          Hotel rates are returned by booking providers and labelled live, cached or estimated; property
          locations, attractions and distances come from OpenStreetMap contributors. Yatrao is not a booking
          engine and takes no payment — confirm the rate with the property before you book. Where a figure is a
          curated sample it is marked as an estimate. Photography under the Pexels licence.
        </p>
      </div>
    </footer>
  );
}