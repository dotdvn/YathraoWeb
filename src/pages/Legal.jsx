import { Link } from "react-router-dom";
import { ArrowRight, Scale, ShieldCheck } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import { useSeo, breadcrumbJsonLd } from "../lib/seo";

const sections = [
  {
    id: "privacy",
    title: "Privacy policy",
    updated: "Last updated 16 December 2026",
    body: [
      {
        h: "What this prototype stores",
        p: "Yathrao keeps your working itinerary in your browser's local storage. If you sign in, your profile, trips, itinerary and saved places are stored in Google Cloud Firestore under your account. Provider searches (stays, places, geocoding) are sent to this site's API, which forwards them to SerpApi or OpenStreetMap without your identity.",
      },
      {
        h: "Accounts",
        p: "Accounts are handled by Firebase Authentication (email and password, or Google). Passwords are stored and checked by Firebase, never by Yathrao. Your name, email and profile photo are kept in a private Firestore document that only your account can read, and trips are protected by security rules that block every other account.",
      },
      {
        h: "Analytics and cookies",
        p: "Yathrao loads no advertising trackers. When the site owner enables Google Analytics 4, it measures page views and planner actions such as creating a draft, adding a block or saving a trip so the planner can be improved. It does not receive your itinerary text, notes or account details, and shared-trip tokens are not sent. Fonts are served from the site itself rather than a font CDN.",
      },
      {
        h: "External links",
        p: "Links to IRCTC, redBus, KSRTC, Google Flights and similar sites are informational. Once you leave Yathrao, those sites' own privacy policies apply.",
      },
    ],
  },
  {
    id: "terms",
    title: "Terms of use",
    updated: "Last updated 5 December 2026",
    body: [
      {
        h: "A planning tool, not a booking service",
        p: "Yathrao helps you compare and estimate. It does not sell travel, take payments, issue tickets or hold reservations. Every price, rating, timetable and availability shown is illustrative demo data unless explicitly labelled otherwise.",
      },
      {
        h: "Estimates",
        p: "Costs include typical Indian mid-range rates and exclude taxes and peak-season surcharges unless stated. Travel times are approximations, not navigation. Confirm details with the provider before you commit money.",
      },
      {
        h: "Photography and data",
        p: "Destination photography is used under the Pexels licence. Map boundaries are derived from Natural Earth. Attraction names and descriptions are editorial summaries written for this prototype.",
      },
      {
        h: "Liability",
        p: "This is a demonstration build provided as-is, without warranty. Do not rely on it for a booking decision without checking the source. We are not liable for costs incurred from acting on demo data.",
      },
      {
        h: "Contact",
        p: "Questions about either document: support@dotdvn.me. More about the project at dotdvn.me or on Instagram, @dotdvn.js.",
      },
    ],
  },
];

const short = [
  "No advertising trackers. Analytics is optional and off unless configured.",
  "Nothing is sold, booked or charged here.",
  "Signed in, your trips live in your own account.",
  "Signed out, everything stays in this browser.",
];

export default function Legal() {
  useSeo({
    title: "Privacy and Terms",
    description:
      "How Yathrao handles your trip data, account sign-in and the terms of use. Read before you plan.",
    path: "/legal",
    jsonLd: breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Privacy and Terms", path: "/legal" },
    ]),
  });
  return (
    <>
      <PageHeader
        eyebrow="Legal"
        title="Privacy and terms"
        description="Written to be read. If something here is unclear, that is a fault in the writing, not in you — tell us and we will fix it."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Legal" }]}
        action={
          <p className="flex items-center gap-2 text-[11px] font-semibold text-[#3e4036]">
            <Scale size={13} className="text-[#4d6b46]" />
            Two documents · updated 5 December 2026
          </p>
        }
      />

      <section className="mx-auto max-w-[1460px] px-5 py-10 lg:px-8 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-[190px_minmax(0,820px)] 2xl:grid-cols-[210px_minmax(0,760px)_minmax(0,1fr)] 2xl:gap-16">
          <aside className="hidden lg:block">
            <div className="sticky top-[92px]">
              <p className="text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">
                Contents
              </p>
              <nav
                aria-label="Document contents"
                className="mt-3 border-l border-line"
              >
                {sections.map((section) => (
                  <a
                    key={section.id}
                    href={`#${section.id}`}
                    className="-ml-px block border-l-2 border-transparent py-2 pl-3 text-[12.5px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest"
                  >
                    {section.title}
                  </a>
                ))}
              </nav>
              <p className="mt-6 font-display text-[17px] leading-tight text-forest italic">
                Plain words, few of them.
              </p>
            </div>
          </aside>

          <div className="min-w-0">
            <nav
              aria-label="On this page"
              className="flex gap-2 border-y border-line py-3 lg:hidden"
            >
              {sections.map((section) => (
                <a key={section.id} href={`#${section.id}`} className="chip">
                  {section.title}
                </a>
              ))}
            </nav>

            <div className="mt-8 space-y-10">
              {sections.map((section) => (
                <section
                  key={section.id}
                  id={section.id}
                  className="scroll-mt-24"
                >
                  <h2 className="display text-[24px] text-ink">
                    {section.title}
                  </h2>
                  <p className="mt-1 text-[11px] text-muted">
                    {section.updated}
                  </p>
                  <div className="mt-5 space-y-5">
                    {section.body.map((block) => (
                      <div key={block.h}>
                        <h3 className="text-[13px] font-bold text-ink">
                          {block.h}
                        </h3>
                        <p className="mt-1.5 text-[13px] leading-relaxed text-muted text-pretty">
                          {block.p}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <p className="mt-10 border-t border-line pt-4 text-[11.5px] text-muted">
              Back to{" "}
              <Link
                to="/"
                className="font-semibold text-forest hover:underline"
              >
                the homepage
              </Link>{" "}
              or{" "}
              <Link
                to="/contact"
                className="font-semibold text-forest hover:underline"
              >
                contact us
              </Link>
              .
            </p>
          </div>

          <aside className="hidden 2xl:block">
            <div className="sticky top-[92px] space-y-3">
              <div className="rounded-[12px] border border-line bg-surface p-4">
                <p className="flex items-center gap-2 text-[10.5px] font-bold tracking-[0.14em] text-muted uppercase">
                  <ShieldCheck size={13} className="text-sage" /> In short
                </p>
                <ul className="mt-3 space-y-2.5">
                  {short.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2 text-[11.5px] leading-relaxed text-muted"
                    >
                      <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-sage" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[12px] border border-line bg-ground/70 p-4">
                <p className="text-[11.5px] leading-relaxed text-muted">
                  Something here wrong, out of date, or harder to read than it
                  needs to be?
                </p>
                <Link
                  to="/contact"
                  className="mt-3 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-forest hover:underline"
                >
                  Tell us <ArrowRight size={12} />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
