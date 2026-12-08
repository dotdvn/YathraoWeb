import { LifeBuoy, Mail, MapPin } from "lucide-react";
import Badge from "../components/ui/Badge";
import PageHeaderMarks from "../components/ui/PageHeaderMarks";

const emails = [
  {
    address: "support@dotdvn.me",
    label: "General questions & support",
    note: "Feedback, ideas, or a trip you cannot quite make the numbers work for.",
    subject: "Hello Yatrao",
  },
  {
    address: "data@yatrao.in",
    label: "Report a data error",
    note: "Wrong bus timing, a misleading rate or a place that has closed. We would rather know.",
    subject: "Data correction",
  },
  {
    address: "press@yatrao.in",
    label: "Press & partnerships",
    note: "Properties, transport operators and anyone building travel tools for India.",
    subject: "Partnership enquiry",
  },
];

const faqs = [
  {
    q: "Can I book a stay through Yatrao?",
    a: "No. Yatrao plans and compares; it does not process payments or reservations. Rates carry a provider status where one is connected, and otherwise say they are estimates. Use the operator link to check real availability.",
  },
  {
    q: "Where are my saved trips stored?",
    a: "In this browser, using local storage while you are signed out. Signing in with Firebase Authentication saves trips to Cloud Firestore so they follow you to another device. Clearing site data removes the local draft.",
  },
  {
    q: "How accurate are the travel times?",
    a: "They are estimates from straight-line distances at an average road speed, with a small city-traffic allowance. Hill roads in Munnar and Wayanad are slower than the number suggests.",
  },
  {
    q: "Why only six destinations?",
    a: "Because we would rather write six useful guides than sixty thin ones. The data layer is built to take more without changing the interface.",
  },
];

export default function Contact() {
  return (
    <>
      <section className="relative overflow-hidden border-b border-line bg-shell/50">
        <PageHeaderMarks />
        <div className="relative mx-auto max-w-[1560px] px-5 pt-9 pb-12 lg:px-8 lg:pt-12 lg:pb-14">
          <p className="eyebrow mb-2.5">Contact</p>
          <h1 className="display max-w-[22ch] text-[32px] leading-[1.07] text-ink sm:text-[40px]">
            Tell us where the maths went wrong.
          </h1>
          <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-muted">
            This is a small prototype with no support desk. Email reaches a real
            person, usually within two working days.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1560px] px-5 py-8 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_0.9fr] lg:gap-12">
          <div>
            <h2 className="text-[16px] font-bold text-ink">Write to us</h2>
            <ul className="mt-3 space-y-3">
              {emails.map((item) => (
                <li
                  key={item.address}
                  className="rounded-[12px] border border-line bg-surface p-4"
                >
                  <p className="text-[10px] font-bold tracking-[0.12em] text-muted uppercase">
                    {item.label}
                  </p>
                  <a
                    href={`mailto:${item.address}?subject=${encodeURIComponent(item.subject)}`}
                    className="mt-1 flex items-center gap-2 text-[14px] font-bold text-forest hover:underline"
                  >
                    <Mail size={14} />
                    {item.address}
                  </a>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                    {item.note}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center gap-3 rounded-[12px] border border-line bg-surface p-4">
              <p className="text-[10px] font-bold tracking-[0.12em] text-muted mr-2">
                Find us
              </p>
              <a
                href="https://www.instagram.com/dotdvn.js"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Instagram @dotdvn.js"
                className="rounded-full border border-line p-2 text-muted transition-colors hover:border-forest hover:text-forest"
              >
                Instagram: @dotdvn.js
              </a>
              <a
                href="https://dotdvn.me"
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Website dotdvn.me"
                className="rounded-full border border-line p-2 text-muted transition-colors hover:border-forest hover:text-forest"
              >
                dotdvn.me
              </a>
              <a
                href="mailto:support@dotdvn.me"
                aria-label="Email support@dotdvn.me"
                className="rounded-full border border-line p-2 text-muted transition-colors hover:border-forest hover:text-forest"
              >
                support@dotdvn.me
              </a>
            </div>

            <div className="mt-4 flex items-start gap-3 rounded-[12px] border border-line bg-sage-soft/40 p-4">
              <MapPin size={15} className="mt-0.5 shrink-0 text-forest/70" />
              <p className="text-[12px] leading-relaxed text-[#3f5748]">
                <span className="font-bold">Where we are</span>
                <br />
                Kochi, Kerala. No walk-in office, no phone line — email is
                genuinely the fastest way to reach us.
              </p>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-[16px] font-bold text-ink">
                Before you write
              </h2>
              <Badge tone="neutral">FAQ</Badge>
            </div>
            <div className="mt-3 divide-y divide-line rounded-[12px] border border-line bg-surface">
              {faqs.map((item) => (
                <details key={item.q} className="group px-4 py-3">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[12.5px] font-semibold text-ink marker:hidden">
                    {item.q}
                    <span className="text-[16px] leading-none text-muted transition-transform group-open:rotate-45">
                      +
                    </span>
                  </summary>
                  <p className="mt-2 text-[12px] leading-relaxed text-muted">
                    {item.a}
                  </p>
                </details>
              ))}
            </div>
            <div className="mt-4 flex items-start gap-2.5 rounded-[10px] border border-line bg-cream/70 p-3.5">
              <LifeBuoy size={15} className="mt-0.5 shrink-0 text-sage" />
              <p className="text-[11.5px] leading-relaxed text-muted">
                Planning an emergency? This is not a support line and it is not
                monitored around the clock. For a trip in progress, contact your
                accommodation or operator directly.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}