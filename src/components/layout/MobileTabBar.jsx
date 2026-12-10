import { NavLink } from "react-router-dom";
import { CalendarDays, Compass, MapPin, UtensilsCrossed, Wallet } from "lucide-react";
import cx from "../../lib/cx";

const tabs = [
  { to: "/explore", label: "Explore", icon: Compass },
  { to: "/eat", label: "Eat", icon: UtensilsCrossed },
  { to: "/plan", label: "Plan", icon: CalendarDays, primary: true },
  { to: "/stays", label: "Stays", icon: MapPin },
  { to: "/trips", label: "Trips", icon: Wallet },
];

/**
 * Thumb-reachable navigation for phones. The full menu still lives in the
 * header; this bar only carries the five places people move between most.
 */
export default function MobileTabBar() {
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-3 bottom-3 z-[60] rounded-full border border-line bg-ground/92 pb-[env(safe-area-inset-bottom)] shadow-lift backdrop-blur-xl lg:hidden"
    >
      <ul className="mx-auto flex max-w-lg items-stretch justify-around px-1">
        {tabs.map((tab) => (
          <li key={tab.to} className="flex-1">
            <NavLink
              to={tab.to}
              className={({ isActive }) =>
                cx(
                  "group flex min-h-[58px] flex-col items-center justify-center gap-1 px-1 py-2 text-[9.5px] font-bold tracking-[0.02em] transition-colors",
                  isActive ? "text-forest" : "text-muted hover:text-forest",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={cx(
                      "relative flex h-7 w-9 items-center justify-center rounded-full transition-all duration-200",
                      isActive
                        ? tab.primary
                          ? "bg-forest text-forest-deep shadow-soft"
                          : "bg-sage-soft text-sage-strong"
                        : "text-muted group-hover:bg-shell",
                    )}
                  >
                    <tab.icon size={tab.primary ? 16 : 17} strokeWidth={isActive ? 2.2 : 1.8} />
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
