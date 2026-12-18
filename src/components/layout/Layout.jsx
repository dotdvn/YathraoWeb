import { useEffect, useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";
import Footer from "./Footer";
import AuthDialog from "./AuthDialog";
import CommandPalette from "./CommandPalette";
import MobileTabBar from "./MobileTabBar";
import OfflineNotice from "./OfflineNotice";
import ScrollProgress from "./ScrollProgress";
import CompareDrawer from "../compare/CompareDrawer";
import { trackPageView } from "../../lib/analytics";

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
  const { pathname } = useLocation();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    trackPageView(pathname);
  }, [pathname]);

  useEffect(() => {
    const onKey = (event) => {
      const target = event.target;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable);
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((value) => !value);
        return;
      }
      if (typing) return;
      if (event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col bg-ground">
      {/* Page-wide ambience: keeps the wide gutters warm instead of blank. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden overflow-hidden 2xl:block">
        <div className="absolute -top-40 -left-52 h-[560px] w-[560px] rounded-full bg-sage-soft/60 blur-3xl" />
        <div className="absolute top-[38%] -right-56 h-[520px] w-[520px] rounded-full bg-terra-soft/50 blur-3xl" />
        <div className="absolute bottom-40 left-1/4 h-[420px] w-[420px] rounded-full bg-sage-soft/40 blur-3xl" />
      </div>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-[100] focus:rounded-md focus:bg-forest focus:px-4 focus:py-2 focus:text-[13px] focus:font-semibold focus:text-cream"
      >
        Skip to content
      </a>
      <ScrollManager />
      <ScrollProgress />
      <Navbar onOpenSearch={() => setSearchOpen(true)} />
      <OfflineNotice />
      {/* Reserve the first screen while a route mounts. Without this the footer
          paints high up and jumps down when the page arrives (layout shift). */}
      <main id="main" className="min-h-[calc(100svh-68px)] flex-1">
        <div key={pathname} className="page-enter">
          <Outlet />
        </div>
      </main>
      {/* The stays finder is a full-height split view; a footer would only add a second scroll. */}
      {pathname === "/stays" ? null : <Footer />}
      <div
        aria-hidden="true"
        className="lg:hidden"
        style={{ height: "calc(84px + env(safe-area-inset-bottom))" }}
      />
      <MobileTabBar />
      <CompareDrawer />
      <CommandPalette open={searchOpen} onClose={() => setSearchOpen(false)} />
      <AuthDialog />
    </div>
  );
}
