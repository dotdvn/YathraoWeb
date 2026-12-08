import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  ChevronDown,
  LogOut,
  Menu,
  Search,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import Logo from "../brand/Logo";
import Button from "../ui/Button";
import ThemeToggle from "./ThemeToggle";
import { useAuth } from "../../context/AuthContext";
import cx from "../../lib/cx";

const primary = [
  { to: "/explore", label: "Explore" },
  { to: "/stays", label: "Stays" },
  { to: "/transport", label: "Transport" },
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
  { to: "/transport", label: "Getting there", detail: "Trains, buses, flights and ferries" },
  { to: "/budget", label: "Budget", detail: "Planned against what you actually spent" },
  { to: "/journal", label: "Travel journal", detail: "Notes, photographs and visited places" },
  { to: "/plan/print", label: "Print itinerary", detail: "A designed PDF for the road" },
  { to: "/vault", label: "Travel vault", detail: "Bookings, references and documents" },
  { to: "/companion", label: "Trip companion", detail: "Today, next stop and delays" },
  { to: "/profile", label: "Your preferences", detail: "Food, pace, stays and access" },
];

const allLinks = [...primary, ...more.filter((item) => item.to !== "/start")];

export default function Navbar({ onOpenSearch }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const moreRef = useRef(null);
  const menuRef = useRef(null);
  const { user, openAuth, signOut } = useAuth();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setMoreOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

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

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-cream/94 backdrop-blur-md supports-[backdrop-filter]:bg-cream/85">
      <div className="mx-auto flex h-[68px] max-w-[1560px] items-center justify-between gap-4 px-5 lg:px-8">
        <Link to="/" aria-label="Yatrao home" className="rounded-sm">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-0.5 lg:flex">
          {primary.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cx(
                  "relative px-3 py-2 text-[13px] font-semibold transition-colors",
                  isActive
                    ? "text-forest after:absolute after:inset-x-3 after:-bottom-[5px] after:h-[2px] after:rounded-full after:bg-terra"
                    : "text-ink/70 hover:text-forest",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}

          <div className="relative" ref={moreRef}>
            <button
              type="button"
              onClick={() => setMoreOpen((value) => !value)}
              aria-expanded={moreOpen}
              aria-haspopup="true"
              className={cx(
                "flex items-center gap-1 px-3 py-2 text-[13px] font-semibold transition-colors",
                moreOpen ? "text-forest" : "text-ink/70 hover:text-forest",
              )}
            >
              More
              <ChevronDown size={14} className={cx("transition-transform", moreOpen && "rotate-180")} />
            </button>
            {moreOpen ? (
              <div className="absolute top-full right-0 mt-2 max-h-[70vh] w-[326px] overflow-y-auto rounded-[12px] border border-line bg-surface p-2 shadow-lift animate-fade">
                {more.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="block rounded-[7px] px-3 py-2 transition-colors hover:bg-shell"
                  >
                    <span className="block text-[12.5px] font-semibold text-ink">{item.label}</span>
                    <span className="mt-0.5 block text-[10.5px] leading-snug text-muted">{item.detail}</span>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <ThemeToggle />
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex items-center gap-2 rounded-full border border-line bg-surface/70 py-1.5 pr-2 pl-3 text-[12px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest"
            aria-label="Search Yatrao (Ctrl K)"
          >
            <Search size={13} />
            Search
            <kbd className="ml-1 hidden rounded-[4px] border border-line bg-cream px-1 py-0.5 text-[9px] font-bold text-muted xl:block">
              Ctrl K
            </kbd>
          </button>

          <NavLink
            to="/trips"
            className={({ isActive }) =>
              cx(
                "flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold transition-colors",
                isActive ? "text-forest" : "text-ink/75 hover:text-forest",
              )
            }
          >
            <Wallet size={14} /> My trips
          </NavLink>

          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pr-2.5 pl-1.5 text-[13px] font-semibold text-ink transition-colors hover:border-sage"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-forest text-[11px] font-bold text-cream">
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                {user.name.split(" ")[0]}
                <ChevronDown size={14} className={cx("text-muted transition-transform", menuOpen && "rotate-180")} />
              </button>
              {menuOpen ? (
                <div
                  role="menu"
                  className="absolute top-full right-0 mt-2 w-60 overflow-hidden rounded-[10px] border border-line bg-surface p-1.5 shadow-lift animate-fade"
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
                      className="flex items-center gap-2 rounded-[6px] px-2.5 py-2 text-[13px] text-ink hover:bg-shell"
                    >
                      <item.icon size={14} /> {item.label}
                    </Link>
                  ))}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      signOut();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2 rounded-[6px] px-2.5 py-2 text-left text-[13px] text-ink hover:bg-shell"
                  >
                    <LogOut size={14} /> Sign out
                  </button>
                </div>
              ) : null}
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={openAuth}>
                Sign in
              </Button>
              <Button size="sm" to="/start">
                Start a trip
              </Button>
            </>
          )}
        </div>

        <div className="flex items-center gap-0.5 lg:hidden">
          <ThemeToggle />
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search Yatrao"
            className="rounded-md p-2 text-ink transition-colors hover:bg-shell"
          >
            <Search size={19} />
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((value) => !value)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="-mr-1 rounded-md p-2 text-ink transition-colors hover:bg-shell"
          >
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-nav"
          className="max-h-[calc(100dvh-68px)] overflow-y-auto border-t border-line bg-cream px-5 pt-3 pb-6 lg:hidden animate-fade"
        >
          <nav aria-label="Mobile" className="grid grid-cols-2 gap-1.5">
            {allLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cx(
                    "rounded-[8px] border px-3 py-2.5 text-[13.5px] font-semibold transition-colors",
                    isActive
                      ? "border-sage/50 bg-sage-soft text-forest"
                      : "border-line text-ink hover:border-sage",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-line pt-4">
            <div className="flex items-center justify-between gap-2 rounded-[8px] border border-line px-3 py-2">
              <span className="text-[12.5px] font-semibold text-ink">Appearance</span>
              <ThemeToggle withLabel />
            </div>
            {user ? (
              <>
                <p className="text-[12px] text-muted">Signed in as {user.name}</p>
                <Button variant="secondary" size="md" to="/profile">
                  Your preferences
                </Button>
                <Button variant="ghost" size="md" onClick={signOut}>
                  Sign out
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" size="md" onClick={openAuth}>
                  Sign in
                </Button>
                <Button size="md" to="/start">
                  Start a trip
                </Button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
