import { useEffect } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import AuthDialog from "./AuthDialog";

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [pathname, hash]);

  return null;
}

export default function Layout() {
  return (
    <div className="relative flex min-h-screen flex-col bg-cream">
      {/* Page-wide ambience: keeps the wide gutters warm instead of blank. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden overflow-hidden 2xl:block">
        <div className="absolute -top-40 -left-52 h-[560px] w-[560px] rounded-full bg-sage-soft/50 blur-3xl" />
        <div className="absolute top-[38%] -right-56 h-[520px] w-[520px] rounded-full bg-terra-soft/40 blur-3xl" />
        <div className="absolute bottom-40 left-1/4 h-[420px] w-[420px] rounded-full bg-sage-soft/30 blur-3xl" />
      </div>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-forest focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-cream"
      >
        Skip to content
      </a>
      <ScrollManager />
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <AuthDialog />
    </div>
  );
}
