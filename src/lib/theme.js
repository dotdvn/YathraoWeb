import { readStore, writeStore } from "./storage";

/**
 * Night explorer theme.
 *
 * The preference is one of "system" | "light" | "dark". "system" follows the
 * OS and keeps following it while the tab is open. The house appearance is the
 * dark, earthy one, so a first visit lands there. The resolved theme is a
 * `light` class on <html>, which re-points the colour tokens in index.css.
 */
const KEY = "theme";

export const THEMES = ["system", "light", "dark"];

export function getThemePreference() {
  const value = readStore(KEY, "dark");
  return THEMES.includes(value) ? value : "dark";
}

export function resolveTheme(preference = getThemePreference()) {
  if (preference === "dark" || preference === "light") return preference;
  if (typeof window === "undefined" || !window.matchMedia) return "dark";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(preference = getThemePreference()) {
  if (typeof document === "undefined") return "dark";
  const resolved = resolveTheme(preference);
  const root = document.documentElement;
  root.classList.toggle("light", resolved === "light");
  root.classList.toggle("dark", resolved === "dark");
  root.dataset.theme = resolved;
  root.style.colorScheme = resolved;
  return resolved;
}

export function setThemePreference(preference) {
  const next = THEMES.includes(preference) ? preference : "system";
  writeStore(KEY, next);
  const resolved = applyTheme(next);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("yatrao:theme", { detail: { preference: next, resolved } }));
  }
  return resolved;
}

/** Cycle system → dark → light → system, the order the header button uses. */
export function nextThemePreference(preference = getThemePreference()) {
  const index = THEMES.indexOf(preference);
  return THEMES[(index + 1) % THEMES.length];
}

/** Keep "system" live when the OS switches appearance mid-session. */
export function watchSystemTheme() {
  if (typeof window === "undefined" || !window.matchMedia) return () => {};
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => {
    if (getThemePreference() === "system") applyTheme("system");
  };
  if (query.addEventListener) query.addEventListener("change", onChange);
  else query.addListener?.(onChange);
  return () => {
    if (query.removeEventListener) query.removeEventListener("change", onChange);
    else query.removeListener?.(onChange);
  };
}
