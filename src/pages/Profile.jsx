import { useEffect, useState } from "react";
import {
  Accessibility,
  Check,
  Compass,
  IndianRupee,
  LogOut,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { useSeo } from "../lib/seo";
import {
  ACCESSIBILITY_CHOICES,
  BUDGET_CHOICES,
  CUISINE_CHOICES,
  DEFAULT_PREFERENCES,
  DIET_CHOICES,
  INTEREST_CHOICES,
  PACE_CHOICES,
  STAY_TYPE_CHOICES,
  TRANSPORT_CHOICES,
  loadPreferences,
  preferencesFromUser,
  preferenceCount,
  savePreferencesLocal,
  toggleInList,
} from "../lib/preferences";

const FIELD = "input";

function Group({ title, hint, options, values, onToggle, className = "" }) {
  return (
    <fieldset className={className}>
      {title ? <legend className="label">{title}</legend> : null}
      {hint ? <p className="-mt-1 mb-2 text-[10.5px] leading-snug text-muted">{hint}</p> : null}
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const active = values.includes(option);
          return (
            <button
              key={option}
              type="button"
              onClick={() => onToggle(option)}
              aria-pressed={active}
              className={
                active
                  ? "inline-flex items-center gap-1 rounded-full border border-forest bg-forest px-2.5 py-1 text-[10.5px] font-semibold text-cream capitalize"
                  : "inline-flex items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[10.5px] font-semibold text-muted capitalize transition-colors hover:border-sage hover:text-forest"
              }
            >
              {active ? <Check size={10} /> : null}
              {option.replace("-", " ")}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export default function Profile() {
  useSeo({
    title: "Your Yathrao Profile and Preferences",
    description: "Your display name, currency, travel interests, diet and budget style.",
    path: "/profile",
    private: true,
  });

  const { user, saveProfile, signOut } = useAuth();
  const toast = useToast();
  const [preferences, setPreferences] = useState(() => loadPreferences());
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState(null);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!user) return;
    setPreferences(preferencesFromUser(user));
  }, [user]);

  const set = (key, value) => {
    setDirty(true);
    setPreferences((prev) => ({ ...prev, [key]: value }));
  };

  const toggle = (key, value) => {
    setDirty(true);
    setPreferences((prev) => ({ ...prev, [key]: toggleInList(prev[key] || [], value) }));
  };

  const save = async () => {
    setSaving(true);
    try {
      savePreferencesLocal(preferences);
      if (user && saveProfile) {
        await saveProfile({ preferences });
      }
      setSavedAt(new Date().toISOString());
      setDirty(false);
      toast(
        user
          ? "Preferences saved to your account and this browser."
          : "Preferences saved in this browser. Sign in to sync them.",
      );
    } catch (error) {
      toast(error.message || "Could not save those preferences.", "error");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setPreferences({ ...DEFAULT_PREFERENCES });
    setDirty(true);
    toast("Preferences reset. Save to keep the reset.", "info");
  };

  const count = preferenceCount(preferences);

  return (
    <>
      <PageHeader
        eyebrow="Profile & preferences"
        title="Tell Yathrao how you"
        accent="actually travel"
        description="These choices tune suggestions and the starting point of a new plan. They never hide a place or stop you choosing something else."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Profile" }]}
        action={
          <Badge tone={user ? "forest" : "neutral"}>
            {user ? `Signed in as ${user.name?.split(" ")[0] || "you"}` : "Local preferences"}
          </Badge>
        }
        stats={[
          { label: "Choices saved", value: count },
          { label: "Pace", value: preferences.pace },
          { label: "Interests", value: preferences.interests.length },
        ]}
      />

      <section className="mx-auto max-w-[1180px] px-5 py-8 lg:px-8">
        <div className="grid gap-5 lg:grid-cols-[1.55fr_0.75fr]">
          <div className="surface p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
              <div>
                <h2 className="h-sub text-ink">Your travel preferences</h2>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  {count} {count === 1 ? "choice" : "choices"} saved ·{" "}
                  {user ? "synced to your account" : "kept in this browser"}
                </p>
              </div>
              <Badge tone="sage">{preferences.pace} pace</Badge>
            </div>

            <div className="mt-5 space-y-6">
              <Group
                title="Cuisines you enjoy"
                hint="Used to rank food suggestions. It does not filter them out."
                options={CUISINE_CHOICES}
                values={preferences.cuisines}
                onToggle={(value) => toggle("cuisines", value)}
              />

              <Group
                title="Dietary preferences"
                hint="Vegetarian and vegan places are highlighted where the record confirms them."
                options={DIET_CHOICES}
                values={preferences.diet}
                onToggle={(value) => toggle("diet", value)}
              />

              <fieldset>
                <legend className="label flex items-center gap-1.5">
                  <Compass size={11} className="text-sage" /> Travel pace
                </legend>
                <div className="flex flex-wrap gap-1.5">
                  {PACE_CHOICES.map((pace) => (
                    <button
                      key={pace}
                      type="button"
                      onClick={() => set("pace", pace)}
                      aria-pressed={preferences.pace === pace}
                      className={
                        preferences.pace === pace
                          ? "rounded-[7px] border border-forest bg-forest px-3 py-1.5 text-[11.5px] font-semibold text-cream capitalize"
                          : "rounded-[7px] border border-line px-3 py-1.5 text-[11.5px] font-semibold text-muted capitalize transition-colors hover:border-sage hover:text-forest"
                      }
                    >
                      {pace}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[10.5px] text-muted">
                  A pace is a target for the engine, not a limit on the places you pin.
                </p>
              </fieldset>

              <Group
                title="Interests"
                hint="The plan starts with more of these and fewer of everything else."
                options={INTEREST_CHOICES}
                values={preferences.interests}
                onToggle={(value) => toggle("interests", value)}
              />

              <Group
                title="Budget style"
                hint="A nudge for ranking, not a hard filter. Prices remain visible either way."
                options={BUDGET_CHOICES}
                values={preferences.budget}
                onToggle={(value) => toggle("budget", value)}
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <Group
                  title="Preferred stays"
                  options={STAY_TYPE_CHOICES}
                  values={preferences.stayTypes}
                  onToggle={(value) => toggle("stayTypes", value)}
                />
                <Group
                  title="Preferred transport"
                  options={TRANSPORT_CHOICES}
                  values={preferences.transport}
                  onToggle={(value) => toggle("transport", value)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label flex items-center gap-1.5" htmlFor="pref-nightly">
                    <IndianRupee size={11} className="text-sage" /> Nightly room ceiling
                  </label>
                  <input
                    id="pref-nightly"
                    type="number"
                    min="0"
                    step="500"
                    className={FIELD}
                    value={preferences.maxNightly}
                    onChange={(event) => set("maxNightly", Number(event.target.value) || 0)}
                  />
                  <p className="mt-1 text-[10.5px] text-muted">Used as the default filter in the stay finder.</p>
                </div>
                <div>
                  <label className="label flex items-center gap-1.5" htmlFor="pref-notes">
                    <UtensilsCrossed size={11} className="text-sage" /> Food notes (optional)
                  </label>
                  <textarea
                    id="pref-notes"
                    rows={2}
                    className={`${FIELD} resize-y`}
                    placeholder="Allergies, no early breakfasts, always filter coffee…"
                    value={preferences.notes}
                    onChange={(event) => set("notes", event.target.value)}
                  />
                </div>
              </div>

              <div>
                <p className="label flex items-center gap-1.5">
                  <Accessibility size={11} className="text-sage" /> Accessibility needs
                </p>
                <Group
                  options={ACCESSIBILITY_CHOICES}
                  values={preferences.accessibility}
                  onToggle={(value) => toggle("accessibility", value)}
                />
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  ["requireAc", "I need an AC room"],
                  ["requireBathroom", "I need an attached bathroom"],
                  ["familyFriendly", "Travelling as a family"],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center gap-2 rounded-[8px] border border-line bg-ground/40 px-3 py-2 text-[11.5px] text-ink"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(preferences[key])}
                      onChange={(event) => set(key, event.target.checked)}
                      className="h-4 w-4 rounded border-line accent-[#214c3b]"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
              <div>
                <p className="text-[10.5px] text-muted">
                  {dirty
                    ? "Unsaved changes — save to use them in new plans."
                    : savedAt
                      ? `Saved ${new Date(savedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
                      : "Preferences are applied when you build a trip."}
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={reset}>
                  Reset
                </Button>
                <Button size="sm" onClick={save} disabled={saving}>
                  {saving ? "Saving…" : "Save preferences"}
                  <Sparkles size={13} />
                </Button>
              </div>
            </div>
          </div>

          <aside className="space-y-4">
            <section className="surface p-4">
              <p className="eyebrow">Account</p>
              {user ? (
                <>
                  <div className="mt-2.5 flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-sage-soft font-display text-[18px] text-forest"
                    >
                      {(user.name || user.email || "T").trim().charAt(0).toUpperCase()}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-display text-[18px] leading-tight text-ink">
                        {user.name || "Traveller"}
                      </span>
                      <span className="block truncate text-[11px] text-muted">{user.email}</span>
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1.5 text-[11px] text-forest">
                    <Check size={12} /> Trips sync to Firestore
                  </p>
                  {signOut ? (
                    <button
                      type="button"
                      onClick={signOut}
                      className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-muted hover:text-[#a4471f]"
                    >
                      <LogOut size={11} /> Sign out
                    </button>
                  ) : null}
                </>
              ) : (
                <>
                  <p className="mt-1.5 text-[12.5px] font-bold text-ink">Not signed in</p>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                    Preferences and the current draft are saved in this browser only. Sign in from the
                    navigation bar to keep trips across devices.
                  </p>
                </>
              )}
            </section>

            <section className="rounded-[10px] border border-line bg-sage-soft/45 p-4">
              <p className="text-[11.5px] leading-relaxed text-forest">
                <span className="font-bold">Preferences advise; they never decide.</span> If you open
                the food page and choose a place outside your diet, it can still be added. The engine
                only uses these values to order suggestions and to fill defaults.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button to="/start" variant="secondary" size="sm">
                  New trip with these
                </Button>
                <Button to="/eat" variant="ghost" size="sm">
                  Food & cafés
                </Button>
              </div>
            </section>

            <section className="rounded-[10px] border border-line bg-surface p-4">
              <p className="eyebrow">Privacy</p>
              <h2 className="h-panel mt-1">Where this lives</h2>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">
                Preferences live on your own user document under <code className="text-[10.5px]">preferences</code>.
                The Firestore rules only allow the signed-in owner to read or write it.
              </p>
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
