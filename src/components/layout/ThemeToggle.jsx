import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import cx from "../../lib/cx";
import { getThemePreference, nextThemePreference, resolveTheme, setThemePreference } from "../../lib/theme";

const LABEL = { system: "Auto", light: "Day", dark: "Night" };

/**
 * Three-state appearance switch: Auto follows the operating system, Day and
 * Night lock it. The choice is stored locally and applies before first paint.
 */
export default function ThemeToggle({ className, withLabel = false }) {
  const [preference, setPreference] = useState(getThemePreference);
  const [resolved, setResolved] = useState(resolveTheme);

  useEffect(() => {
    const sync = () => {
      setPreference(getThemePreference());
      setResolved(resolveTheme());
    };
    window.addEventListener("yatrao:theme", sync);
    const query = window.matchMedia?.("(prefers-color-scheme: dark)");
    query?.addEventListener?.("change", sync);
    return () => {
      window.removeEventListener("yatrao:theme", sync);
      query?.removeEventListener?.("change", sync);
    };
  }, []);

  const cycle = () => {
    const next = nextThemePreference(preference);
    setResolved(setThemePreference(next));
    setPreference(next);
  };

  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`Appearance: ${LABEL[preference]} (${resolved}). Switch to ${LABEL[nextThemePreference(preference)]}`}
      title={`Appearance: ${LABEL[preference]}`}
      className={cx(
        "relative flex min-h-10 min-w-10 items-center justify-center gap-1.5 rounded-full border border-line bg-surface/70 px-2.5 py-2 text-[12px] font-semibold text-muted transition-colors hover:border-sage hover:text-forest",
        className,
      )}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        <Sun size={14} className="theme-sun absolute" />
        <Moon size={14} className="theme-moon absolute" />
      </span>
      {withLabel ? <span>{LABEL[preference]}</span> : null}
    </button>
  );
}
