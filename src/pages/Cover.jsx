import { useMemo, useState } from "react";
import { Check, Image as ImageIcon, Palette, RotateCcw, Save, Sparkles } from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import SmartImage from "../components/ui/SmartImage";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import { destinations } from "../data/destinations";
import { resolveCover } from "../lib/tripIntel";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const THEMES = [
  { id: "forest", label: "Forest", overlay: "linear-gradient(90deg, rgba(19,45,35,0.94) 0%, rgba(19,45,35,0.62) 58%, rgba(19,45,35,0.24) 100%)", light: false },
  { id: "sage", label: "Sage", overlay: "linear-gradient(90deg, rgba(58,80,63,0.92) 0%, rgba(58,80,63,0.52) 60%, rgba(58,80,63,0.18) 100%)", light: false },
  { id: "terra", label: "Terracotta", overlay: "linear-gradient(90deg, rgba(96,52,32,0.92) 0%, rgba(96,52,32,0.5) 60%, rgba(96,52,32,0.16) 100%)", light: false },
  { id: "midnight", label: "Midnight", overlay: "linear-gradient(90deg, rgba(18,26,33,0.94) 0%, rgba(18,26,33,0.55) 60%, rgba(18,26,33,0.18) 100%)", light: false },
  { id: "cream", label: "Cream", overlay: "linear-gradient(90deg, rgba(247,243,235,0.95) 0%, rgba(247,243,235,0.72) 62%, rgba(247,243,235,0.3) 100%)", light: true },
];

const IMAGE_OPTIONS = [
  { src: "/images/hero.jpg", label: "Coastline" },
  { src: "/images/dest-kochi.jpg", label: "Fort Kochi" },
  { src: "/images/dest-munnar.jpg", label: "Munnar" },
  { src: "/images/dest-wayanad.jpg", label: "Wayanad" },
  { src: "/images/dest-varkala.jpg", label: "Varkala" },
  { src: "/images/dest-bengaluru.jpg", label: "Bengaluru" },
  { src: "/images/dest-goa.jpg", label: "Goa" },
  { src: "/images/story-backwater.jpg", label: "Backwaters" },
  { src: "/images/story-palace.jpg", label: "Palace" },
  { src: "/images/street-kochi.jpg", label: "Street" },
];

export default function Cover() {
  useSeo({
    title: "Trip Cover: A Page for Your Journey",
    description: "Design the cover page for your trip before you print or share the itinerary.",
    path: "/cover",
    private: true,
  });

  const { trip, setCover } = useTrip();
  const toast = useToast();

  const destination = useMemo(() => {
    const name = String(trip.destination || "").toLowerCase();
    return destinations.find((d) => name.includes(d.name.toLowerCase())) || null;
  }, [trip.destination]);

  const resolved = resolveCover(trip, destination);
  const [draft, setDraft] = useState({
    theme: trip.cover?.theme || "forest",
    image: trip.cover?.image || resolved.image,
    title: trip.cover?.title || resolved.title,
    subtitle: trip.cover?.subtitle || resolved.subtitle || "",
  });

  const theme = THEMES.find((row) => row.id === draft.theme) || THEMES[0];
  const dirty =
    (trip.cover?.theme || "forest") !== draft.theme ||
    (trip.cover?.image || resolved.image) !== draft.image ||
    (trip.cover?.title || resolved.title) !== draft.title ||
    (trip.cover?.subtitle || resolved.subtitle || "") !== draft.subtitle;

  const save = () => {
    setCover(draft);
    toast("Cover saved. It is used on the command centre and the shared trip.");
  };

  const reset = () => {
    setCover(null);
    setDraft({
      theme: "forest",
      image: resolved.image,
      title: trip.name || destination?.name || "My trip",
      subtitle: destination?.state ? `${destination.state} · ${destination.season || ""}`.trim() : "",
    });
    toast("Custom cover removed. The destination photograph is used again.");
  };

  return (
    <>
      <PageHeader
        eyebrow="Cover designer"
        title="Give the trip"
        accent="a face."
        description="Choose a photograph, a tone and a title. The preview uses the same frame as the command centre; nothing is uploaded or invented."
        breadcrumb={[{ label: "Home", to: "/" }, { label: "Command centre", to: "/command" }, { label: "Cover" }]}
        action={
          <>
            <Button variant="secondary" size="sm" onClick={reset}>
              <RotateCcw size={13} /> Reset
            </Button>
            <Button size="sm" onClick={save} disabled={!dirty}>
              <Save size={13} /> Save cover
            </Button>
          </>
        }
        stats={[
          { label: "Tone", value: theme.label },
          { label: "Days on the cover", value: trip.days.length },
          { label: "Title", value: draft.title ? `${draft.title.length}/90` : "Untitled" },
        ]}
      />

      <section className="mx-auto max-w-[1240px] px-5 py-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
          <div className="space-y-4">
            {/* Preview */}
            <div className="relative overflow-hidden rounded-[14px] border border-line bg-forest-deep">
              <div className="absolute inset-0">
                <SmartImage src={draft.image} alt="" className="opacity-90" />
                <span aria-hidden="true" className="absolute inset-0" style={{ background: theme.overlay }} />
              </div>
              <div className={cx("relative flex min-h-[300px] flex-col justify-end p-5 sm:min-h-[360px] sm:p-7", theme.light ? "text-ink" : "text-cream")}>
                <p className={cx("text-[10px] font-bold tracking-[0.18em] uppercase", theme.light ? "text-ink/55" : "text-cream/65")}>
                  {trip.destination || "Destination not set"} · {trip.days.length} day{trip.days.length === 1 ? "" : "s"}
                </p>
                <h2 className="mt-2 max-w-[24ch] font-display text-[34px] leading-[0.98] sm:text-[48px]">
                  {draft.title || "Untitled trip"}
                </h2>
                <p className={cx("mt-2 max-w-lg text-[12px] leading-relaxed", theme.light ? "text-ink/70" : "text-cream/78")}>
                  {draft.subtitle || "Add a line about what this trip is for."}
                </p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {[`${trip.travellers} traveller${trip.travellers === 1 ? "" : "s"}`, `${trip.days.length} days`, "Yathrao"].map((chip) => (
                    <span
                      key={chip}
                      className={cx(
                        "rounded-full px-2.5 py-1 text-[10px] font-semibold",
                        theme.light ? "bg-ink/8 text-ink/75" : "bg-ground/14 text-cream/90",
                      )}
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
              {dirty ? (
                <span className="absolute top-3 right-3 rounded-full bg-terra px-2.5 py-1 text-[9.5px] font-bold text-[#2b1a10] shadow-soft">
                  Unsaved changes
                </span>
              ) : (
                <span className="absolute top-3 right-3 rounded-full bg-ground/90 px-2.5 py-1 text-[9.5px] font-bold text-forest shadow-soft">
                  <Check size={10} className="mr-1 inline" /> Saved
                </span>
              )}
            </div>

            {/* Text */}
            <section className="rounded-[12px] border border-line bg-surface p-4">
              <h2 className="h-panel flex items-center gap-1.5">
                <Sparkles size={13} className="text-terra" /> Words
              </h2>
              <div className="mt-3 grid gap-3">
                <div>
                  <label className="label" htmlFor="cover-title">Title</label>
                  <input
                    id="cover-title"
                    className="input"
                    value={draft.title}
                    onChange={(event) => setDraft((prev) => ({ ...prev, title: event.target.value.slice(0, 90) }))}
                    placeholder="Slow days in Fort Kochi"
                  />
                  <p className="mt-1 text-right text-[9.5px] text-muted">{draft.title.length}/90</p>
                </div>
                <div>
                  <label className="label" htmlFor="cover-subtitle">Subtitle</label>
                  <input
                    id="cover-subtitle"
                    className="input"
                    value={draft.subtitle}
                    onChange={(event) => setDraft((prev) => ({ ...prev, subtitle: event.target.value.slice(0, 120) }))}
                    placeholder="Six days of ferries, filter coffee and no alarm"
                  />
                  <p className="mt-1 text-right text-[9.5px] text-muted">{draft.subtitle.length}/120</p>
                </div>
              </div>
            </section>
          </div>

          <aside className="space-y-3">
            <section className="rounded-[12px] border border-line bg-surface p-4">
              <h2 className="h-panel flex items-center gap-1.5">
                <Palette size={13} className="text-sage-strong" /> Tone
              </h2>
              <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                {THEMES.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, theme: row.id }))}
                    aria-pressed={draft.theme === row.id}
                    className={cx(
                      "group rounded-[7px] border p-1 transition-colors hover:-translate-y-0.5",
                      draft.theme === row.id ? "border-forest" : "border-line hover:border-sage",
                    )}
                    title={row.label}
                  >
                    <span className="block h-8 w-full rounded-[4px]" style={{ background: row.overlay }} />
                    <span className="mt-1 block truncate text-[8.5px] font-semibold text-muted">{row.label}</span>
                  </button>
                ))}
              </div>
            </section>

            <section className="rounded-[12px] border border-line bg-surface p-4">
              <h2 className="h-panel flex items-center gap-1.5">
                <ImageIcon size={13} className="text-sage-strong" /> Photograph
              </h2>
              <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                {IMAGE_OPTIONS.map((option) => (
                  <button
                    key={option.src}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, image: option.src }))}
                    aria-pressed={draft.image === option.src}
                    className={cx(
                      "relative overflow-hidden rounded-[7px] border transition-colors",
                      draft.image === option.src ? "border-forest ring-1 ring-forest/30" : "border-line hover:border-sage",
                    )}
                    title={option.label}
                  >
                    <span className="block aspect-[4/3]">
                      <SmartImage src={option.src} alt={option.label} />
                    </span>
                    {draft.image === option.src ? (
                      <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-forest text-cream">
                        <Check size={9} />
                      </span>
                    ) : null}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[9.5px] leading-relaxed text-muted">
                Photographs are the site's own curated images. No external image is fetched or uploaded.
              </p>
              {destination?.image && draft.image !== destination.image ? (
                <button
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, image: destination.image }))}
                  className="mt-2 text-[10.5px] font-semibold text-forest hover:underline"
                >
                  Use the {destination.name} photograph
                </button>
              ) : null}
            </section>

            <section className="rounded-[12px] border border-line bg-ground/60 p-4">
              <p className="text-[10px] font-bold tracking-[0.12em] text-muted uppercase">Where it appears</p>
              <ul className="mt-1.5 space-y-1 text-[10.5px] text-muted">
                <li>· Command centre cover band</li>
                <li>· Read-only shared trip</li>
                <li>· Trip lists when a cover exists</li>
              </ul>
              <p className="mt-2 text-[9.5px] leading-relaxed text-muted">
                The cover lives on the trip document, so it syncs when you are signed in and is included in the
                offline snapshot.
              </p>
              <Badge tone="sage" className="mt-2">No image uploads</Badge>
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
