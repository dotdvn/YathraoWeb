import { Link } from "react-router-dom";
import { ArrowUpRight, Mail } from "lucide-react";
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

const guideLinks = [
  { label: "Online travel planner", to: "/travel-planner" },
  { label: "Itinerary planner", to: "/travel-itinerary-planner" },
  { label: "Kerala trip planner", to: "/kerala-trip-planner" },
  { label: "India trip planner", to: "/india-trip-planner" },
  { label: "Travel planning guide", to: "/travel-planning-guide" },
];

const companyLinks = [
  { label: "About", to: "/about" },
  { label: "Privacy policy", to: "/legal#privacy" },
  { label: "Terms", to: "/legal#terms" },
];

export default function Footer() {
  const { user } = useAuth();

  return (
    <footer className="relative overflow-hidden border-t border-line bg-shell">
      <div className="mx-auto max-w-[1460px] px-5 pt-14 pb-6 lg:px-10 lg:pt-20">
        <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr] lg:gap-10">
          <div>
            <Logo />
            <p className="mt-4 max-w-[26ch] text-[13px] leading-relaxed text-muted">
              An Indian travel planner. Real rooms, a running total, and one plan you can hold on to.
            </p>
            <a
              href="mailto:support@dotdvn.me"
              translate="no"
              className="mt-5 inline-flex items-center gap-2 text-[12.5px] text-muted transition-colors hover:text-forest"
            >
              <Mail size={13} /> support@dotdvn.me
            </a>
            <p className="mt-6 hidden max-w-[22ch] text-[11px] leading-relaxed text-muted-soft lg:block">
              Made in Thiruvalla · 9.38° N, 76.57° E
            </p>
          </div>

          <nav aria-label="Destinations">
            <h3 className="text-[10px] font-bold tracking-[0.2em] text-muted-soft uppercase">Explore</h3>
            <ul className="mt-4 space-y-2.5">
              {destinations.map((destination) => (
                <li key={destination.slug}>
                  <Link
                    to={`/explore/${destination.slug}`}
                    className="group flex items-center justify-between text-[13px] text-muted transition-colors hover:text-ink"
                  >
                    {destination.name}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Travel planning">
            <h3 className="text-[10px] font-bold tracking-[0.2em] text-muted-soft uppercase">Planning</h3>
            <ul className="mt-4 space-y-2.5">
              {planLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group flex items-center justify-between text-[13px] text-muted transition-colors hover:text-ink"
                  >
                    {link.label}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Travel planning guides">
            <h3 className="text-[10px] font-bold tracking-[0.2em] text-muted-soft uppercase">Guides</h3>
            <ul className="mt-4 space-y-2.5">
              {guideLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group flex items-center justify-between text-[13px] text-muted transition-colors hover:text-ink"
                  >
                    {link.label}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Company">
            <h3 className="text-[10px] font-bold tracking-[0.2em] text-muted-soft uppercase">Company</h3>
            <ul className="mt-4 space-y-2.5">
              {companyLinks.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="group flex items-center justify-between text-[13px] text-muted transition-colors hover:text-ink"
                  >
                    {link.label}
                    <ArrowUpRight size={11} className="opacity-0 transition-opacity group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
            {user?.instagram ? (
              <a
                href={`https://www.instagram.com/${user.instagram}`}
                target="_blank"
                rel="noreferrer noopener"
                translate="no"
                className="mt-4 inline-flex text-[12px] text-muted transition-colors hover:text-ink"
              >
                @{user.instagram}
              </a>
            ) : null}
          </nav>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-line pt-5 text-[11px] text-muted-soft sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Yathrao. Every journey, made easier.</p>
          <p className="max-w-xl leading-relaxed">
            Rates come from booking providers and are labelled live, cached or estimated. Places and
            distances from OpenStreetMap contributors. Yathrao takes no payment.
          </p>
        </div>

        {/* Oversized wordmark, clipped by the page edge. */}
        <div aria-hidden="true" className="mt-8 select-none overflow-hidden">
          <p className="-mb-[0.18em] text-[19vw] leading-[0.8] font-extrabold tracking-[-0.055em] text-ink/60">
            Yathrao
          </p>
        </div>
      </div>
    </footer>
  );
}
