import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import WordBlur from "../ui/WordBlur";

/**
 * Editorial opener modelled on the reference: a framed, full-bleed photograph
 * with the floating navigation sitting over it, an oversized left-aligned
 * statement, a quiet badge and two pill actions.
 */
export default function Hero() {
  const [photoFailed, setPhotoFailed] = useState(false);

  return (
    <section className="relative -mt-[74px] bg-[#11120c] px-2 pt-2 pb-2 sm:-mt-[82px] sm:px-3 sm:pt-3 sm:pb-3">
      <div className="relative overflow-hidden rounded-[24px] bg-[#e8e0d0] sm:rounded-[30px]">
        <div className="relative min-h-[78svh] sm:min-h-[calc(100svh-1.5rem)]">
          {photoFailed ? (
            <div className="tile-fallback absolute inset-0" aria-hidden="true" />
          ) : (
            <img
              src="/images/dest-varkala.jpg"
              alt="The red laterite cliff and long beach at Varkala, Kerala"
              width="1600"
              height="1069"
              fetchPriority="high"
              onError={() => setPhotoFailed(true)}
              className="absolute inset-0 h-full w-full object-cover object-center brightness-[1.08] saturate-[0.72]"
            />
          )}

          {/* A washed, warm light keeps the typography dark and legible while
              the photograph still carries the right-hand side of the frame. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(90deg,rgba(247,242,231,0.97)_0%,rgba(247,242,231,0.88)_30%,rgba(247,242,231,0.5)_60%,rgba(247,242,231,0.08)_86%,rgba(20,20,15,0.06)_100%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(247,242,231,0.55)_0%,rgba(247,242,231,0.02)_38%,rgba(20,20,15,0.14)_100%)]"
          />
          {/* On a phone the copy runs the full width of the frame, so the pale
              wash has to cover the whole picture, not only the left edge. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[linear-gradient(180deg,rgba(247,242,231,0.92)_0%,rgba(247,242,231,0.8)_44%,rgba(247,242,231,0.55)_76%,rgba(247,242,231,0.3)_100%)] sm:hidden"
          />
          <div aria-hidden="true" className="grain-overlay absolute inset-0 opacity-25" />

          <div className="relative mx-auto flex min-h-[78svh] max-w-[1480px] flex-col justify-center px-6 pt-28 pb-12 sm:min-h-[calc(100svh-1.5rem)] sm:px-10 sm:pb-20 lg:px-14 lg:pt-28 lg:pb-24">
            <div className="max-w-[900px]">
              <p className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/55 px-3.5 py-1.5 text-[10.5px] font-semibold text-[#272a22] shadow-[0_1px_0_rgba(255,255,255,0.65)_inset] backdrop-blur-md">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[#6e8a5e]" />
                YOUR NEXT JOURNEY STARTS HERE
              </p>

              <WordBlur
                as="h1"
                text="Every journey, made easier."
                className="mt-5 max-w-[17ch] text-[clamp(2.9rem,6.4vw,6.7rem)] leading-[0.94] font-semibold tracking-[-0.055em] text-[#171913]"
                stagger={65}
              />

              <p className="mt-5 max-w-[48ch] text-[14px] leading-[1.7] text-[#3e4036] sm:text-[15.5px]">
                Look up the places worth your time. Compare rooms from real booking
                providers. Keep your cafés, the distances between them and the day
                plan in one place — and watch the total as you build it.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Link
                  to="/start"
                  className="group inline-flex items-center gap-3 rounded-full bg-[#a9c39a] py-1.5 pr-1.5 pl-5 text-[13px] font-bold text-[#141a12] shadow-[0_10px_30px_-16px_rgba(17,18,12,0.8)] transition-colors hover:bg-[#b9d2aa]"
                >
                  Start planning
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#141a12]/10 transition-transform group-hover:translate-x-0.5">
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </span>
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/65 px-5 py-3 text-[13px] font-semibold text-[#1b1d17] backdrop-blur-md transition-colors hover:bg-white/85"
                >
                  Explore destinations
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
