import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight, Mail, MapPin } from "lucide-react";
import Logo from "../brand/Logo";
import { useAuth } from "../../context/AuthContext";
import { destinations } from "../../data/destinations";

const planLinks = [
  { label: "Start a trip", to: "/start" },
  { label: "Trip planner", to: "/plan" },
  { label: "Food & cafés", to: "/eat" },
  { label: "Find a stay", to: "/stays" },
  { label: "Budget manager", to: "/budget" },
];

const companyLinks = [
  { label: "About", to: "/about" },
  { label: "Privacy policy", to: "/legal#privacy" },
  { label: "Terms", to: "/legal#terms" },
];

export default function Footer() {
  const { user } = useAuth();
  const isLoggedIn = !!user;
  return (
    <footer className="relative mt-24 overflow-hidden bg-forest text-cream/80">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-24 -left-10 h-72 w-72 rounded-full bg-sage/15 blur-3xl" />
        <div className="absolute -right-10 -bottom-24 h-64 w-64 rounded-full bg-terra/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[1560px] px-5 py-10 lg:px-8 lg:py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-12">
          <div className="col-span-2 md:col-span-1">
            <Logo tone="light" />
            <p className="mt-3 max-w-[16rem] text-[13px] leading-relaxed text-cream/70">
              A calmer way to plan an Indian trip. Real rooms, a running total, and one plan you can hold on to.
            </p>
            <p className="mt-5 font-serif text-[22px] leading-tight text-cream italic sm:text-[26px]">
              Go places.
              <br />
              Make memories.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <a
                href="mailto:support@dotdvn.me"
                translate="no"
                className="group inline-flex items-center gap-2 rounded-full border border-cream/20 bg-cream/5 py-1.5 pr-3.5 pl-1.5 text-[12.5px] text-cream/80 transition-colors hover:border-cream/40 hover:bg-cream/10 hover:text-cream"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cream/10 text-cream/75 transition-colors group-hover:text-cream">
                  <Mail size={12} />
                </span>
                support@dotdvn.me
              </a>
              <a
                href="https://www.instagram.com/dotdvn.js"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Instagram @dotdvn.js"
                translate="no"
                className="group inline-flex items-center gap-2 rounded-full border border-cream/20 bg-cream/5 py-1.5 pr-3.5 pl-1.5 text-[12.5px] text-cream/80 transition-colors hover:border-cream/40 hover:bg-cream/10 hover:text-cream"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-cream/10 text-cream/75 transition-colors group-hover:text-cream">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5" />
                    <circle cx="12" cy="12" r="4" />
                    <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                @dotdvn.js
              </a>
            </div>
          </div>

          <nav aria-label="Destinations">
            <h3 className="flex items-baseline gap-2 text-[10.5px] font-bold tracking-[0.18em] text-cream/65 uppercase">
              <span className="font-serif text-[12px] font-normal text-cream/45 italic">01</span>
              Explore destinations
            </h3>
            <ul className="mt-3 space-y-2 md:mt-4 md:space-y-2.5">
              {destinations.map((destination) => (
                <li key={destination.slug}>
                  <Link
                    to={`/explore/${destination.slug}`}
                    className="group flex items-center justify-between text-[13px] text-cream/75 transition-colors hover:text-cream"
                  >
                    {destination.name}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Travel planning">
            <h3 className="flex items-baseline gap-2 text-[10.5px] font-bold tracking-[0.18em] text-cream/65 uppercase">
              <span className="font-serif text-[12px] font-normal text-cream/45 italic">02</span>
              Travel planning
            </h3>
            <ul className="mt-3 space-y-2 md:mt-4 md:space-y-2.5">
              {planLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group flex items-center justify-between text-[13px] text-cream/75 transition-colors hover:text-cream"
                  >
                    {link.label}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company">
            <h3 className="flex items-baseline gap-2 text-[10.5px] font-bold tracking-[0.18em] text-cream/65 uppercase">
              <span className="font-serif text-[12px] font-normal text-cream/45 italic">03</span>
              Company
            </h3>
            <ul className="mt-3 space-y-2 md:mt-4 md:space-y-2.5">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group flex items-center justify-between text-[13px] text-cream/75 transition-colors hover:text-cream"
                  >
                    {link.label}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>

            <a
              href="#main"
              className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-cream/20 px-3 py-1.5 text-[11px] font-semibold text-cream/75 transition-colors hover:border-cream/50 hover:text-cream md:mt-6"
            >
              <ArrowUp size={12} /> Back to top
            </a>
          </nav>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-cream/15 pt-5 text-[11.5px] text-cream/65 sm:flex-row sm:items-center sm:justify-between md:mt-12 md:pt-6">
          <p>© {new Date().getFullYear()} Yathrao. Every journey, made easier.</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-cream/75">
            {user?.instagram && (
              <a
                href={`https://www.instagram.com/${user.instagram}`}
                target="_blank"
                rel="noreferrer noopener"
                className="hover:text-cream transition-colors"
              >
                @{user.instagram}
              </a>
            )}
            {user?.website && (
              <a
                href={user.website}
                target="_blank"
                rel="noreferrer noopener"
                className="hover:text-cream transition-colors"
              >
                {user.website}
              </a>
            )}
            {user?.supportEmail && (
              <a
                href={`mailto:${user.supportEmail}`}
                className="inline-flex items-center gap-1.5 hover:text-cream transition-colors"
              >
                <Mail size={12} /> {user.supportEmail}
              </a>
            )}
            <span className="flex items-center gap-1.5">
              <MapPin size={12} /> Made in Thiruvalla · 9.38° N, 76.57° E
            </span>
          </div>
        </div>

        <p className="mt-4 max-w-3xl text-[11px] leading-relaxed text-cream/60 md:mt-5">
          Booking providers send us the hotel rates, and each one says live, cached or estimated. Places,
          attractions and distances come from OpenStreetMap contributors. Yathrao is not a booking engine and
          takes no payment, so please confirm the rate with the property before you book. Sample stays are marked
          as estimates. Photography under the Pexels licence.
        </p>
      </div>
    </footer>
  );
}
