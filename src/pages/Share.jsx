import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  EyeOff,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  Share2,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import PageHeader from "../components/ui/PageHeader";
import Button from "../components/ui/Button";
import Badge from "../components/ui/Badge";
import { useAuth } from "../context/AuthContext";
import { useTrip } from "../context/TripContext";
import { useToast } from "../context/ToastContext";
import {
  makeShareToken,
  publishShare,
  revokeShare,
  shareUrl,
  sanitizeSharedTrip,
} from "../lib/share";
import { dateLabel, inr } from "../lib/format";
import { useSeo } from "../lib/seo";
import { trackEvent } from "../lib/analytics";
import { blockDuration, blockEndLabel, blockType, dayPlanSummary, isTravelType } from "../lib/itineraryBlocks";

const rowCount = (trip) =>
  (trip.days || []).reduce((sum, day) => sum + dayPlanSummary(day).stops, 0);

export default function Share() {
  useSeo({
    title: "Share a Trip: Send the Plan to Someone",
    description: "Share your itinerary, checklist and bookings with someone travelling with you.",
    path: "/share",
    private: true,
  });

  const { user, mode } = useAuth();
  const { trip, budget, setShare, saveCurrentTrip } = useTrip();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  const token = trip.share?.token || null;
  const isPublic = trip.share?.mode === "read-only" && Boolean(token);
  const url = token ? shareUrl(token) : "";

  useEffect(() => {
    setCopied(false);
  }, [token]);

  const preview = useMemo(() => sanitizeSharedTrip(trip), [trip]);

  // Guests cannot write a public Firestore snapshot, so they can still send
  // the plan as a text summary through the device's own share sheet.
  const shareSummary = async () => {
    const lines = [
      `${trip.name}${trip.destination ? ` — ${trip.destination}` : ""}`,
      `${dateLabel(trip.startDate)} – ${dateLabel(trip.endDate || trip.startDate)} · ${trip.travellers} traveller${trip.travellers === 1 ? "" : "s"}`,
      "",
    ];
    (trip.days || []).forEach((day, index) => {
      const blocks = (day.blocks || []).filter(Boolean);
      const stops = (day.stops || []).filter((stop) => !stop.skipped);
      lines.push(`Day ${index + 1}`);
      if (blocks.length) {
        blocks.forEach((block) => {
          const type = blockType(block.type);
          const mins = blockDuration(block);
          const end = blockEndLabel(block);
          const time = block.start ? `${block.start}${end ? `–${end}` : ""}` : "--:--";
          const title = block.title || type.label;
          const route = block.from || block.to ? ` (${block.from || "Start"} → ${block.to || "Destination"})` : "";
          const detail = isTravelType(block.type) ? route : block.location ? ` — ${block.location}` : "";
          lines.push(`  ${time}  ${title}${detail}${mins ? ` · ${mins} min` : ""}`);
        });
      } else {
        stops.forEach((stop) =>
          lines.push(`  ${stop.time || "--:--"}  ${stop.name}${stop.notes ? ` — ${stop.notes}` : ""}`),
        );
      }
      if (!blocks.length && !stops.length) lines.push("  Nothing planned yet.");
      lines.push("");
    });
    if (trip.stay?.name) lines.push(`Stay: ${trip.stay.name}`);
    if (trip.transport?.operator) lines.push(`Travel: ${trip.transport.operator}`);
    lines.push(`Estimated: ${inr(budget.total)} for ${trip.travellers}`);
    lines.push("Shared from Yathrao. Costs are planning estimates.");
    const text = lines.join("\n");
    try {
      if (navigator.share) {
        await navigator.share({ title: trip.name, text });
        toast("Trip summary shared.");
      } else {
        await navigator.clipboard.writeText(text);
        toast("Trip summary copied — paste it anywhere.");
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        setError("Could not open the share sheet. Try the print view or copy the plan manually.");
      }
    }
  };

  const publish = async () => {
    if (!user) {
      await shareSummary();
      return;
    }
    setBusy(true);
    setError("");
    try {
      const nextToken = token || makeShareToken();
      const nextShare = {
        ...(trip.share || {}),
        mode: "read-only",
        token: nextToken,
        updatedAt: new Date().toISOString(),
      };
      await publishShare(user.id, trip, nextToken);
      setShare(nextShare);
      await saveCurrentTrip({ share: nextShare }).catch(() => {});
      trackEvent("share_link_published");
      toast("Read-only link published. Anyone with the link can open it without signing in.");
    } catch (err) {
      setError(err.message || "Could not publish the link.");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async () => {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      await revokeShare(token);
      const nextShare = {
        ...(trip.share || {}),
        mode: "private",
        token: null,
        updatedAt: new Date().toISOString(),
      };
      setShare(nextShare);
      await saveCurrentTrip({ share: nextShare }).catch(() => {});
      toast("Link revoked. The public snapshot was deleted.");
    } catch (err) {
      setError(err.message || "Could not revoke the link.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast("Link copied.");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError(
        "Clipboard access was blocked. Select and copy the link manually.",
      );
    }
  };

  return (
    <>
      <PageHeader
        eyebrow="Share this trip"
        title="A plan worth"
        accent="sending."
        description="Create an unguessable read-only link to the itinerary. The public snapshot deliberately excludes documents, booking references, notes, expenses and personal events."
        breadcrumb={[
          { label: "Home", to: "/" },
          { label: "Command centre", to: "/command" },
          { label: "Share" },
        ]}
        action={
          <Button to="/cover" variant="secondary" size="sm">
            <Share2 size={13} /> Cover designer
          </Button>
        }
        stats={[
          { label: "Status", value: isPublic ? "Live" : "Private" },
          { label: "Days shared", value: preview.days.length },
          { label: "Stops shared", value: rowCount(trip) },
        ]}
      />

      <section className="mx-auto max-w-[1080px] px-5 py-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-[1.25fr_1fr]">
          <section className="rounded-[12px] border border-line bg-surface p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="eyebrow mb-1">Current status</p>
                <h2 className="flex items-center gap-2 text-[18px] font-bold tracking-[-0.01em] text-ink">
                  {isPublic ? (
                    <>
                      <Link2 size={16} className="text-forest" /> Read-only link
                      is live
                    </>
                  ) : (
                    <>
                      <Lock size={16} className="text-muted" /> Private to you
                    </>
                  )}
                </h2>
              </div>
              <Badge tone={isPublic ? "forest" : "neutral"}>
                {isPublic ? "Published" : "Private"}
              </Badge>
            </div>

            <p className="mt-2 max-w-lg text-[12px] leading-relaxed text-muted">
              {isPublic
                ? "Anyone with the link can read this snapshot, even without signing in. It does not update until you publish changes, and you can revoke it at any time."
                : "Nothing is public. Creating a link stores a sanitised snapshot in a separate collection that only this trip's owner can write to or delete."}
            </p>

            {mode !== "firebase" ? (
              <p className="mt-3 rounded-[8px] border border-[#c9a227]/35 bg-[#fbf4dc]/70 px-3 py-2.5 text-[11px] leading-relaxed text-[#6d5a10]">
                Sharing needs Firebase authentication and Firestore. This build
                is running in local mode, so links cannot be published here. Add
                the VITE_FIREBASE_* variables to enable it.
              </p>
            ) : null}

            {isPublic ? (
              <div className="mt-4">
                <label className="label" htmlFor="share-url">
                  Public link
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="share-url"
                    className="input flex-1 text-[11.5px]"
                    value={url}
                    readOnly
                    onFocus={(event) => event.target.select()}
                  />
                  <div className="flex gap-2">
                    <Button variant="secondary" size="sm" onClick={copy}>
                      {copied ? <Check size={13} /> : <Copy size={13} />}{" "}
                      {copied ? "Copied" : "Copy"}
                    </Button>
                    <Button
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      size="sm"
                    >
                      <ExternalLink size={13} /> Open
                    </Button>
                  </div>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted">
                  <span>Token: {token}</span>
                  {trip.share?.updatedAt ? (
                    <span>
                      · saved{" "}
                      {new Date(trip.share.updatedAt).toLocaleString("en-IN")}
                    </span>
                  ) : null}
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    onClick={publish}
                    disabled={busy || mode !== "firebase"}
                  >
                    {busy ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <RefreshCw size={13} />
                    )}{" "}
                    Publish latest changes
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={revoke}
                    disabled={busy || mode !== "firebase"}
                  >
                    <Trash2 size={13} /> Revoke link
                  </Button>
                </div>
              </div>
            ) : (
              <div className="mt-4">
                <Button
                  size="sm"
                  onClick={publish}
                  disabled={busy || (user && mode !== "firebase")}
                >
                  {busy ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : user ? (
                    <Link2 size={13} />
                  ) : (
                    <Share2 size={13} />
                  )}{" "}
                  {user ? "Create read-only link" : "Share a summary"}
                </Button>
                <p className="mt-2 text-[10.5px] leading-relaxed text-muted">
                  A private snapshot is stored separately so only the link can read it.
                </p>
              </div>
            )}

            {error ? (
              <p className="mt-3 rounded-[8px] border border-terra/30 bg-terra-soft/40 px-3 py-2 text-[11px] text-terra-strong">
                {error}
              </p>
            ) : null}

            <div className="mt-5 rounded-[9px] border border-line bg-ground/50 p-3">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                <ShieldCheck size={12} className="text-sage-strong" /> What the
                snapshot contains
              </p>
              <ul className="mt-2 grid gap-1 text-[10.5px] text-muted sm:grid-cols-2">
                <li>· Trip name, destination and dates</li>
                <li>· {rowCount(trip)} stops and timeline items with times and durations</li>
                <li>· Stay name and area (no rate shown publicly)</li>
                <li>· Transport operator and service (no references)</li>
                <li>· Cover title and subtitle</li>
                <li>· Traveller count</li>
              </ul>
            </div>
          </section>

          <aside className="space-y-3">
            <section className="rounded-[12px] border border-line bg-surface p-4">
              <h2 className="h-panel flex items-center gap-1.5">
                <EyeOff size={13} className="text-terra" /> Never shared
              </h2>
              <ul className="mt-2 space-y-1 text-[10.5px] text-muted">
                <li>· Booking references and document numbers</li>
                <li>· Uploaded documents and tickets</li>
                <li>· Personal notes on stops</li>
                <li>· Expense entries and budget actuals</li>
                <li>· Personal calendar events</li>
                <li>· Your email, account or sign-in details</li>
              </ul>
              <p className="mt-2 text-[10px] leading-relaxed text-muted">
                The share document is built from an allow-list, not by hiding
                fields after copying the whole trip.
              </p>
            </section>

            <section className="rounded-[12px] border border-line bg-forest-deep p-4 text-cream">
              <p className="text-[10px] font-bold tracking-[0.14em] text-cream/60 uppercase">
                Preview
              </p>
              <p className="mt-1.5 font-display text-[22px] leading-tight">
                {preview.name}
              </p>
              <p className="mt-1 text-[11px] text-cream/70">
                {preview.destination || "Destination not set"}
                {preview.startDate
                  ? ` · ${dateLabel(preview.startDate)} – ${dateLabel(preview.endDate)}`
                  : ""}
              </p>
              <p className="mt-2 text-[10.5px] text-cream/75">
                {preview.days.length} days · {rowCount(trip)} stops ·{" "}
                {preview.travellers} traveller
                {preview.travellers === 1 ? "" : "s"}
              </p>
              {preview.stay?.name ? (
                <p className="mt-1 text-[10.5px] text-cream/70">
                  Staying at {preview.stay.name}
                </p>
              ) : null}
              {trip.budget ? (
                <p className="mt-2 text-[10px] text-cream/50">
                  Budget ceiling ({inr(trip.budget)}) is not part of the public
                  snapshot.
                </p>
              ) : null}
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
