import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, LogOut, Menu, X } from "lucide-react";
import Logo from "../brand/Logo";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import cx from "../../lib/cx";

const links = [
  { to: "/explore", label: "Explore" },
  { to: "/stays", label: "Stays" },
  { to: "/trips", label: "My Trips" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);
  const { user, openAuth, signOut } = useAuth();
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onClick = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-cream/92 backdrop-blur-md supports-[backdrop-filter]:bg-cream/80">
      <div className="mx-auto flex h-[66px] max-w-[1560px] items-center justify-between gap-4 px-5 lg:px-8">
        <Link to="/" aria-label="Yatrao home" className="rounded-sm">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-0.5 md:flex">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                cx(
                  "rounded-full px-3.5 py-2 text-[13.5px] font-semibold transition-colors",
                  isActive ? "bg-sage-soft text-forest" : "text-ink/70 hover:text-forest",
                )
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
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
              {menuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 overflow-hidden rounded-[10px] border border-line bg-surface p-1.5 shadow-lift animate-fade"
                >
                  <div className="px-2.5 py-2">
                    <p className="truncate text-[12.5px] font-semibold text-ink">{user.name}</p>
                    <p className="truncate text-[11.5px] text-muted">{user.email}</p>
                  </div>
                  <div className="my-1 h-px bg-line" />
                  <Link
                    to="/trips"
                    role="menuitem"
                    className="block rounded-[6px] px-2.5 py-2 text-[13px] text-ink hover:bg-shell"
                  >
                    My trips
                  </Link>
                  <Link
                    to="/plan"
                    role="menuitem"
                    className="block rounded-[6px] px-2.5 py-2 text-[13px] text-ink hover:bg-shell"
                  >
                    Trip planner
                  </Link>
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
              )}
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" onClick={openAuth}>
                Sign in
              </Button>
              <Button size="sm" to="/plan">
                Get Started
              </Button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          className="-mr-1 rounded-md p-2 text-ink transition-colors hover:bg-shell md:hidden"
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {mobileOpen && (
        <div id="mobile-nav" className="border-t border-line bg-cream px-5 pt-3 pb-5 md:hidden animate-fade">
          <nav aria-label="Mobile" className="flex flex-col">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  cx(
                    "border-b border-line/70 py-3 text-[15px] font-semibold",
                    isActive ? "text-forest" : "text-ink",
                  )
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2">
            {user ? (
              <>
                <p className="text-[12px] text-muted">Signed in as {user.name}</p>
                <Button variant="secondary" size="md" to="/trips">
                  Go to my trips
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
                <Button size="md" to="/plan">
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
