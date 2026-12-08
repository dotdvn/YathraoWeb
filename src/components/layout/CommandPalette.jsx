import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BedDouble,
  BookOpen,
  BusFront,
  CalendarDays,
  Compass,
  CornerDownLeft,
  FileText,
  Map as MapIcon,
  MapPin,
  Moon,
  Plus,
  Search,
  Sparkles,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { destinations, destinationBySlug } from "../../data/destinations";
import { experiences } from "../../data/experiences";
import { collections } from "../../data/collections";
import { stays } from "../../data/stays";
import { useTrip } from "../../context/TripContext";
import cx from "../../lib/cx";
import { readStore } from "../../lib/storage";
import { getThemePreference, nextThemePreference, setThemePreference } from "../../lib/theme";

const PAGES = [
  { label: "Home", to: "/", icon: Compass, keywords: "start landing" },
  { label: "Explore destinations", to: "/explore", icon: MapPin, keywords: "places guides map" },
  { label: "Eat & cafés", to: "/eat", icon: UtensilsCrossed, keywords: "food restaurants meals" },
  { label: "Stay finder", to: "/stays", icon: BedDouble, keywords: "hotels rooms accommodation" },
  { label: "Trip planner", to: "/plan", icon: CalendarDays, keywords: "itinerary days plan" },
  { label: "Command centre", to: "/command", icon: Compass, keywords: "overview dashboard progress next stop" },
  { label: "Itinerary variants", to: "/variants", icon: Sparkles, keywords: "compare relaxed balanced explorer plans" },
  { label: "Alert centre", to: "/alerts", icon: Compass, keywords: "weather closures budget warnings" },
  { label: "Trip calendar", to: "/calendar", icon: CalendarDays, keywords: "month events reminders" },
  { label: "Checklist", to: "/checklist", icon: Compass, keywords: "packing list templates" },
  { label: "Around me", to: "/nearby", icon: MapPin, keywords: "nearby places location osm" },
  { label: "Route playback", to: "/playback", icon: MapPin, keywords: "animate route map" },
  { label: "Share trip", to: "/share", icon: CalendarDays, keywords: "link read-only public" },
  { label: "Cover designer", to: "/cover", icon: Sparkles, keywords: "cover photo title theme" },
  { label: "Offline copy", to: "/offline", icon: CalendarDays, keywords: "snapshot download saved" },
  { label: "Getting there", to: "/transport", icon: BusFront, keywords: "train bus flight ferry" },
  { label: "Budget", to: "/budget", icon: Wallet, keywords: "cost money spend" },
  { label: "My trips", to: "/trips", icon: Wallet, keywords: "saved trips" },
  { label: "Trip companion", to: "/companion", icon: Sparkles, keywords: "today offline next stop" },
  { label: "Profile & preferences", to: "/profile", icon: Compass, keywords: "account settings pace diet" },
  { label: "Travel vault", to: "/vault", icon: CalendarDays, keywords: "documents tickets bookings" },
];

const GROUP_ORDER = [
  "Actions",
  "Pages",
  "Destinations",
  "Stays",
  "Experiences",
  "Places",
  "Collections",
  "Trips",
];

function groupRank(group) {
  const index = GROUP_ORDER.indexOf(group);
  return index === -1 ? GROUP_ORDER.length : index;
}

export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const { trip, savedTrips = [] } = useTrip();
  const runTimer = useRef(null);

  useEffect(() => () => clearTimeout(runTimer.current), []);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const items = useMemo(() => {
    const savedPlaces = readStore("savedNearby", []);
    const themeLabel = { system: "Auto", light: "Day", dark: "Night" }[getThemePreference()];
    const actions = [
      {
        id: "action-autoplan",
        group: "Actions",
        label: "Auto-plan this trip",
        subtitle: "Rebuild the itinerary for your dates and pace",
        icon: Sparkles,
        keywords: "generate itinerary automatically magic",
        run: () => {
          navigate("/plan");
          setTimeout(() => window.dispatchEvent(new Event("yatrao:autoplan")), 350);
        },
      },
      {
        id: "action-map",
        group: "Actions",
        label: "Open map focus mode",
        subtitle: "Full-screen trip map with filters and a list view",
        icon: MapIcon,
        keywords: "map pins route expand filters",
        run: () => {
          navigate("/plan");
          setTimeout(() => window.dispatchEvent(new Event("yatrao:focusmap")), 350);
        },
      },
      {
        id: "action-pdf",
        group: "Actions",
        label: "Export itinerary as PDF",
        subtitle: "Print-ready document with days, map sketch and costs",
        icon: FileText,
        keywords: "pdf print download document export",
        run: () => navigate("/plan/print"),
      },
      {
        id: "action-journal",
        group: "Actions",
        label: "Write in the travel journal",
        subtitle: "Notes, photographs and visited places",
        icon: BookOpen,
        keywords: "journal diary notes memories photos",
        run: () => navigate("/journal"),
      },
      {
        id: "action-theme",
        group: "Actions",
        label: "Switch night mode",
        subtitle: `Appearance is ${themeLabel} — cycles Auto, Night and Day`,
        icon: Moon,
        keywords: "dark light theme night appearance",
        run: () => setThemePreference(nextThemePreference(getThemePreference())),
      },
      {
        id: "action-new",
        group: "Actions",
        label: "Start a new trip",
        subtitle: "Dates, budget and pace in one form",
        icon: Plus,
        keywords: "new trip begin start",
        run: () => navigate("/start"),
      },
    ];

    const all = [
      ...actions,
      ...PAGES.map((page) => ({
        id: `page-${page.to}`,
        group: "Pages",
        label: page.label,
        subtitle: page.to,
        to: page.to,
        icon: page.icon,
        keywords: page.keywords,
      })),
      ...destinations.map((destination) => ({
        id: `destination-${destination.slug}`,
        group: "Destinations",
        label: destination.name,
        subtitle: `${destination.state} · ${destination.season} · from ₹${destination.fromPrice.toLocaleString("en-IN")}/night`,
        to: `/explore/${destination.slug}`,
        icon: MapPin,
        keywords: `${destination.blurb} ${destination.tags.join(" ")}`,
      })),
      ...stays.map((stay) => ({
        id: `stay-${stay.id}`,
        group: "Stays",
        label: stay.name,
        subtitle: `${stay.type} · ${stay.city}${stay.pricePerNight ? ` · from ₹${stay.pricePerNight.toLocaleString("en-IN")}/night` : ""}`,
        to: `/stays?dest=${encodeURIComponent(stay.city)}`,
        icon: BedDouble,
        keywords: `${stay.blurb} ${stay.city} ${stay.type} hotel room`,
      })),
      ...experiences.map((experience) => {
        const slug = experience.destination.toLowerCase().replace(/\s+/g, "-");
        const destination = destinationBySlug(slug);
        return {
          id: `experience-${experience.id}`,
          group: "Experiences",
          label: experience.title,
          subtitle: `${experience.destination} · ${experience.category}`,
          to: destination ? `/explore/${slug}` : `/eat?destination=${encodeURIComponent(experience.destination)}`,
          icon: Sparkles,
          keywords: `${experience.summary} ${experience.tags.join(" ")}`,
        };
      }),
      ...(Array.isArray(savedPlaces) ? savedPlaces : []).slice(0, 12).map((place) => ({
        id: `place-${place.id}`,
        group: "Places",
        label: place.name,
        subtitle: [place.category, place.address].filter(Boolean).join(" · ") || "Saved place",
        to: "/nearby",
        icon: MapPin,
        keywords: `saved place ${place.category || ""} ${place.address || ""}`,
      })),
      ...collections.map((collection) => ({
        id: `collection-${collection.id}`,
        group: "Collections",
        label: collection.title,
        subtitle: collection.kicker,
        to: `/start?destination=${encodeURIComponent(
          destinationBySlug(collection.slugs[0])?.name || "Fort Kochi",
        )}&collection=${collection.id}`,
        icon: Compass,
        keywords: `${collection.description} ${collection.kicker}`,
      })),
      ...(trip?.name
        ? [
            {
              id: "trip-current",
              group: "Trips",
              label: trip.name,
              subtitle: `Current draft · ${trip.destination || "no destination yet"}`,
              to: "/plan",
              icon: CalendarDays,
              keywords: `${trip.destination} current draft`,
            },
          ]
        : []),
      ...savedTrips.slice(0, 8).map((saved) => ({
        id: `trip-${saved.id}`,
        group: "Trips",
        label: saved.name,
        subtitle: `${saved.destination || "Saved trip"} · ${saved.nightCount || 0} nights`,
        to: "/trips",
        icon: Wallet,
        keywords: saved.destination || "",
      })),
    ];

    const needle = query.trim().toLowerCase();
    const filtered = needle
      ? all.filter((item) =>
          `${item.label} ${item.subtitle} ${item.keywords}`.toLowerCase().includes(needle),
        )
      : all.filter((item) => item.group === "Pages" || item.group === "Destinations");

    return filtered
      .sort((a, b) => {
        const aStarts = a.label.toLowerCase().startsWith(needle) ? 0 : 1;
        const bStarts = b.label.toLowerCase().startsWith(needle) ? 0 : 1;
        return aStarts - bStarts || groupRank(a.group) - groupRank(b.group);
      })
      .slice(0, 24);
  }, [query, trip, savedTrips]);

  useEffect(() => {
    if (!open) return undefined;
    setQuery("");
    setActive(0);
    const previous = document.activeElement;
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query]);

  useEffect(() => {
    const node = listRef.current?.querySelector(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const go = (item) => {
    if (!item) return;
    onClose();
    if (typeof item.run === "function") {
      // Let the palette unmount and restore body scroll before acting.
      runTimer.current = setTimeout(() => item.run(), 60);
      return;
    }
    navigate(item.to);
  };

  const onKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => (value + 1) % Math.max(1, items.length));
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => (value - 1 + items.length) % Math.max(1, items.length));
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      go(items[active]);
    }
  };

  let lastGroup = null;

  return createPortal(
    <div className="fixed inset-0 z-[95] flex items-start justify-center px-4 pt-[9vh] sm:pt-[12vh]">
      <button
        type="button"
        aria-label="Close search"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 cursor-default bg-ink/45 backdrop-blur-[2px] animate-fade"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search Yatrao"
        className="relative w-full max-w-xl overflow-hidden rounded-[14px] border border-line bg-surface shadow-lift animate-rise"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4 py-3">
          <Search size={17} className="shrink-0 text-sage-strong" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Search pages, destinations, trips…"
            aria-label="Search pages, destinations and trips"
            aria-controls="command-results"
            aria-activedescendant={items[active] ? `command-${items[active].id}` : undefined}
            autoComplete="off"
            className="h-7 min-w-0 flex-1 bg-transparent text-[14px] font-medium text-ink outline-none placeholder:font-normal placeholder:text-muted/75"
          />
          <kbd className="hidden rounded-[5px] border border-line bg-cream px-1.5 py-0.5 text-[9.5px] font-bold text-muted sm:block">
            Esc
          </kbd>
        </div>

        <div ref={listRef} id="command-results" role="listbox" className="max-h-[56vh] overflow-y-auto p-1.5">
          {items.length ? (
            items.map((item, index) => {
              const Icon = item.icon || Compass;
              const showGroup = item.group !== lastGroup;
              lastGroup = item.group;
              return (
                <div key={item.id}>
                  {showGroup ? (
                    <p className="px-2.5 pt-2.5 pb-1 text-[9.5px] font-bold tracking-[0.16em] text-muted uppercase">
                      {item.group}
                    </p>
                  ) : null}
                  <button
                    type="button"
                    id={`command-${item.id}`}
                    data-index={index}
                    role="option"
                    aria-selected={active === index}
                    onMouseEnter={() => setActive(index)}
                    onClick={() => go(item)}
                    className={cx(
                      "flex w-full items-center gap-3 rounded-[8px] px-2.5 py-2 text-left transition-colors",
                      active === index ? "bg-sage-soft/80" : "hover:bg-cream",
                    )}
                  >
                    <span
                      className={cx(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                        active === index ? "bg-forest text-cream" : "bg-cream text-sage-strong",
                      )}
                    >
                      <Icon size={14} strokeWidth={1.8} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-ink">{item.label}</span>
                      <span className="block truncate text-[10.5px] text-muted">{item.subtitle}</span>
                    </span>
                    {active === index ? (
                      <CornerDownLeft size={13} className="shrink-0 text-sage-strong" />
                    ) : (
                      <ArrowRight size={12} className="shrink-0 text-line-strong" />
                    )}
                  </button>
                </div>
              );
            })
          ) : (
            <div className="px-4 py-10 text-center">
              <p className="text-[13px] font-semibold text-ink">Nothing found for “{query}”</p>
              <p className="mt-1 text-[11.5px] text-muted">
                Try a destination, “hotels”, “food”, “budget” or a page name.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line bg-cream/60 px-4 py-2 text-[9.5px] text-muted">
          <span className="flex items-center gap-2">
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-line bg-surface px-1 py-0.5">↑</kbd>
              <kbd className="rounded border border-line bg-surface px-1 py-0.5">↓</kbd>
              to move
            </span>
            <span className="flex items-center gap-1">
              <kbd className="rounded border border-line bg-surface px-1 py-0.5">↵</kbd>
              to open
            </span>
          </span>
          <span className="hidden sm:block">Yatrao quick search</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
