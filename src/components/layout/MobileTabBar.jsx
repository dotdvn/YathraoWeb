import { NavLink } from "react-router-dom";
import { CalendarDays, Compass, Home, UserRound, Wallet } from "lucide-react";
import cx from "../../lib/cx";

const tabs = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/plan", label: "Plan", icon: CalendarDays, primary: true },
  { to: "/trips", label: "Trips", icon: Wallet },
  { to: "/profile", label: "Profile", icon: UserRound },
];

/**
 * Thumb-reachable navigation for phones. The full menu still lives in the
 * header; this bar carries the four places people move between most, plus the
 * primary planning action in the middle.
 */
export default function MobileTabBar() {
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-2 bottom-2 z-[60] rounded-[22px] border border-line bg-ground/95 shadow-lift backdrop-blur-xl lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {tabs.map((tab) => (
          <li key={tab.to} className="flex-1">
            <NavLink
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cx(
                  "group flex min-h-[58px] flex-col items-center justify-center gap-1 rounded-[16px] px-1 py-1.5 text-[10px] font-bold tracking-[0.01em] transition-colors",
                  isActive ? "text-forest" : "text-muted active:text-forest",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cx(
                      "relative flex items-center justify-center rounded-full transition-all duration-200",
                      tab.primary ? "h-9 w-11" : "h-8 w-10",
                      isActive
                        ? tab.primary
                          ? "bg-forest text-forest-deep shadow-soft"
                          : "bg-sage-soft text-sage-strong"
                        : "text-muted group-active:bg-shell",
                    )}
                  >
                    <tab.icon size={tab.primary ? 18 : 19} strokeWidth={isActive ? 2.2 : 1.8} />
                    {isActive ? (
                      <span
                        aria-hidden="true"
                        className={cx(
                          "absolute -bottom-1 h-1 w-1 rounded-full",
                          tab.primary ? "bg-terra" : "bg-forest",
                        )}
                      />
                    ) : null}
                  </span>
                  {tab.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
