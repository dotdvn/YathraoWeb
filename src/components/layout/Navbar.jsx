import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ArrowUpRight,
  ChevronDown,
  Cloud,
  CloudOff,
  LogOut,
  Menu,
  Search,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import Logo from "../brand/Logo";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "../../context/AuthContext";
import { useTrip } from "../../context/TripContext";
import cx from "../../lib/cx";
import useFocusTrap from "../../lib/useFocusTrap";

const primary = [
  { to: "/explore", label: "Explore" },
  { to: "/stays", label: "Stays" },
  { to: "/eat", label: "Food" },
  { to: "/plan", label: "Plan" },
];

const more = [
  { to: "/start", label: "Start a trip", detail: "Dates, budget, pace and people" },
  { to: "/command", label: "Command centre", detail: "Progress, next stop and what needs attention" },
  { to: "/variants", label: "Itinerary variants", detail: "Compare relaxed, balanced and explorer plans" },
  { to: "/alerts", label: "Alert centre", detail: "Schedule, budget, closures and live weather" },
  { to: "/calendar", label: "Trip calendar", detail: "Itinerary days and personal reminders" },
  { to: "/checklist", label: "Checklist", detail: "Packing templates and progress" },
  { to: "/nearby", label: "Around me", detail: "Live places near your stay or location" },
  { to: "/playback", label: "Route playback", detail: "Watch a day's route play in order" },
  { to: "/share", label: "Share trip", detail: "A sanitised read-only link" },
  { to: "/cover", label: "Cover designer", detail: "Photograph, tone and title for the trip" },
  { to: "/offline", label: "Offline copy", detail: "A saved snapshot for patchy signal" },
  { to: "/budget", label: "Budget", detail: "Planned against what you actually spent" },
  { to: "/journal", label: "Travel journal", detail: "Notes, photographs and visited places" },
  { to: "/plan/print", label: "Print itinerary", detail: "A designed PDF for the road" },
  { to: "/profile", label: "Your preferences", detail: "Food, pace, stays and access" },
];

const allLinks = [...primary, ...more.filter((item) => item.to !== "/start")];

export default function Navbar({ onOpenSearch }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const moreRef = useRef(null);
  const menuRef = useRef(null);
  const mobilePanelRef = useRef(null);
  const { user, openAuth, signOut } = useAuth();
  const { localTrips, sync } = useTrip();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  // The mobile menu is portaled to <body> and paints above the page, so the
  // page behind it is inert while the menu is open: no stray tab stops, and
  // no clicks on covered content.
  useEffect(() => {
    if (!mobileOpen) return undefined;
    const root = document.getElementById("root");
    const overflow = document.body.style.overflow;
    root?.setAttribute("inert", "");
    document.body.style.overflow = "hidden";
    return () => {
      root?.removeAttribute("inert");
      document.body.style.overflow = overflow;
    };
  }, [mobileOpen]);

  // Keep focus inside the panel, close on Escape and restore focus on close.
  // Declared after the inert effect, so `inert` is gone before focus returns.
  useFocusTrap(mobilePanelRef, mobileOpen, () => setMobileOpen(false));

  useEffect(() => {
    if (!moreOpen && !menuOpen) return undefined;
    const onClick = (event) => {
      if (moreOpen && !moreRef.current?.contains(event.target)) setMoreOpen(false);
      if (menuOpen && !menuRef.current?.contains(event.target)) setMenuOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") {
        setMoreOpen(false);
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen, menuOpen]);

  const isHome = location.pathname === "/";

  return (
    <header className="sticky top-0 z-50 px-2 pt-2 sm:px-4">
      <div className="nav-pill mx-auto flex w-fit max-w-[95vw] items-center justify-between gap-2 pr-1.5 pl-1.5">
        <div className="flex min-w-0 flex-1 items-center justify-between gap-1 lg:flex-none lg:justify-start lg:pr-3">
          <Link to="/" aria-label="Yathrao home" className="shrink-0 rounded-full px-1.5 py-1">
            <Logo />
          </Link>

          <nav aria-label="Main" className="hidden items-center gap-0.5 lg:ml-2 lg:flex">
            {primary.map((link) => (
              <NavLink key={link.to} to={link.to} className="nav-link">
                {link.label}
              </NavLink>
            ))}

            <div className="relative" ref={moreRef}>
              <button
                type="button"
                onClick={() => setMoreOpen((value) => !value)}
                aria-expanded={moreOpen}
                aria-haspopup="true"
                className={cx("nav-link gap-1", moreOpen && "text-ink")}
              >
                More
                <ChevronDown size={13} className={cx("transition-transform", moreOpen && "rotate-180")} />
              </button>
              {moreOpen ? (
                <div className="absolute top-full left-0 mt-3 max-h-[70vh] w-[330px] overflow-y-auto rounded-[18px] border border-line bg-surface p-2 shadow-lift animate-fade">
                  {more.map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      className="block rounded-[10px] px-3 py-2 transition-colors hover:bg-sage-soft"
                    >
                      <span className="block text-[12.5px] font-semibold text-ink">{item.label}</span>
                      <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">{item.detail}</span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </nav>

          <div className="flex items-center gap-1 lg:hidden">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search Yathrao"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink transition-colors active:bg-sage-soft"
            >
              <Search size={17} />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((value) => !value)}
              aria-expanded={mobileOpen}
              aria-controls="mobile-nav"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-sage-soft/70 text-ink transition-colors active:bg-sage-soft"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        <div className="hidden items-center gap-1 lg:flex">
          <button
            type="button"
            onClick={onOpenSearch}
            className="nav-link gap-1.5"
            title="Search Yathrao"
          >
            <Search size={13} />
            Search
            <kbd
              aria-hidden="true"
              className="ml-0.5 hidden rounded-full border border-line bg-shell px-1.5 py-0.5 text-[9px] font-bold text-muted-soft xl:inline"
            >
              Ctrl K
            </kbd>
          </button>
          {isHome ? null : <ThemeToggle />}
          <NavLink
            to="/trips"
            className={({ isActive }) => cx("nav-link gap-1.5", isActive && "text-ink")}
          >
            <Wallet size={13} /> My trips
          </NavLink>

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="nav-link gap-1.5 text-ink"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-forest text-[10px] font-bold text-forest-deep">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                {user.name.split(" ")[0]}
                <ChevronDown size={13} className={cx("text-muted transition-transform", menuOpen && "rotate-180")} />
              </button>
              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute top-full right-0 mt-3 w-60 overflow-hidden rounded-[14px] border border-line bg-surface p-1.5 shadow-lift animate-fade"
                >
                  <div className="px-2.5 py-2">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{user.name}</p>
                    <p className="truncate text-[11.5px] text-muted">{user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-line" />
                  {[
                    { to: "/profile", label: "Your preferences", icon: UserRound },
                    { to: "/trips", label: "My trips", icon: Wallet },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      role="menuitem"
                      className="flex items-center gap-2 rounded-[8px] px-2.5 py-2 text-[13px] text-ink hover:bg-sage-soft"
                    >
                      <item.icon size={14} /> {item.label}
                    </Link>
                  ))}
                  {localTrips.length ? (
                    <Link
                      to="/trips"
                      role="menuitem"
                      className="flex items-center gap-2 rounded-[8px] px-2.5 py-2 text-[13px] text-forest hover:bg-sage-soft"
                    >
                      <CloudOff size={14} /> Import {localTrips.length} device{" "}
                      {localTrips.length === 1 ? "trip" : "trips"}
                    </Link>
                  ) : null}
                  {sync.state === "saving" ? (
                    <p className="flex items-center gap-2 px-2.5 py-1.5 text-[11px] text-muted">
                      <Cloud size={13} /> Saving changes…
                    </p>
                  ) : null}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      signOut();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-ink hover:bg-sage-soft"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <button type="button" onClick={openAuth} className="nav-link">
                Sign in
              </button>
              <Link to="/start" className="nav-cta gap-2">
                Plan a trip
                <ArrowUpRight size={12} aria-hidden="true" />
              </Link>
            </>
          )}
        </div>
      </div>

      {mobileOpen
        ? createPortal(
            <div
              id="mobile-nav"
              ref={mobilePanelRef}
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              tabIndex={-1}
              className="fixed inset-x-3 top-[64px] bottom-3 z-[70] overflow-y-auto overscroll-contain rounded-[20px] border border-line bg-surface px-4 pt-3 pb-6 shadow-lift focus:outline-none lg:hidden animate-fade"
              style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
            >
              <div className="flex items-center justify-between gap-3 pb-2.5">
                <p className="text-[10px] font-bold tracking-[0.16em] text-muted-soft uppercase">
                  Menu
                </p>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-muted transition-colors hover:bg-shell hover:text-ink"
                >
                  <X size={17} />
                </button>
              </div>

              <nav aria-label="Mobile" className="grid grid-cols-2 gap-1.5">
            {allLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cx(
                    "rounded-[10px] px-3 py-2.5 text-[13px] font-semibold transition-colors",
                    isActive ? "bg-forest text-forest-deep" : "bg-shell text-ink hover:bg-sage-soft",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
            {isHome ? null : (
              <div className="flex items-center justify-between gap-2 rounded-[10px] bg-shell px-3 py-2">
                <span className="text-[12.5px] font-semibold text-ink">Appearance</span>
                <ThemeToggle withLabel />
              </div>
            )}
            {user ? (
              <>
                <p className="text-[12px] text-muted">Signed in as {user.name}</p>
                {localTrips.length ? (
                  <Link
                    to="/trips"
                    className="flex items-center justify-center gap-2 rounded-full bg-sage-soft py-2.5 text-[13px] font-semibold text-forest"
                  >
                    <CloudOff size={13} /> Import {localTrips.length} device{" "}
                    {localTrips.length === 1 ? "trip" : "trips"}
                  </Link>
                ) : null}
                <Link to="/profile" className="nav-cta justify-center">
                  Your preferences
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  className="rounded-full border border-line-strong py-2.5 text-[13px] font-semibold text-ink"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={openAuth}
                  className="rounded-full border border-line-strong py-2.5 text-[13px] font-semibold text-ink"
                >
                  Sign in
                </button>
                <Link to="/start" className="nav-cta justify-center gap-2 py-2.5">
                  Plan a trip
                  <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </>
            )}
              </div>
            </div>,
            document.body,
          )
        : null}
    </header>
  );
}
