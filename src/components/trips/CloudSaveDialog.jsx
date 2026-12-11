import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  Loader2,
  X,
} from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useTrip } from "../../context/TripContext";
import { useToast } from "../../context/ToastContext";
import { dateLabel, plural } from "../../lib/format";
import cx from "../../lib/cx";

const dateRange = (trip) =>
  `${dateLabel(trip.startDate, { day: "numeric", month: "short" })} – ${dateLabel(
    trip.endDate || trip.startDate,
    { day: "numeric", month: "short" },
  )}`;

/**
 * The single place where device-only work is explained and offered to an
 * account. Nothing is uploaded until the traveller presses a button, and an
 * import only clears local records after the server confirms them.
 */
export default function CloudSaveDialog({ open, onClose }) {
  const { user, requestAuth } = useAuth();
  const { localTrips, importLocalTrips, saveCurrentTrip, stopCount, sync } = useTrip();
  const toast = useToast();

  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setSelected(localTrips.map((item) => item.id));
    setBusy(false);
    setResult(null);
    setError("");
    // Reset only when the dialog opens; importing updates localTrips and must
    // not wipe the result panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    // Keep a sensible default as the local list loads or shrinks after import.
    setSelected((prev) => {
      const stillThere = prev.filter((id) => localTrips.some((item) => item.id === id));
      return stillThere.length ? stillThere : localTrips.map((item) => item.id);
    });
  }, [open, localTrips]);

  const allSelected = localTrips.length > 0 && selected.length === localTrips.length;
  const importedCount = result?.imported?.length || 0;
  const failedCount = result?.failed?.length || 0;
  const skippedCount = result?.skipped?.length || 0;

  const toggle = (id) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));

  const signIn = () => {
    onClose();
    requestAuth({
      title: "Keep these trips?",
      description:
        "Create an account or sign in and we will offer to bring the trips saved on this device with you.",
    });
  };

  const runImport = async () => {
    const ids = selected.length ? selected : localTrips.map((item) => item.id);
    if (!ids.length) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const outcome = await importLocalTrips(ids);
      setResult(outcome);
      if (outcome.imported.length) {
        toast(
          `${outcome.imported.length} ${plural(outcome.imported.length, "trip")} added to your account.`,
        );
      }
      if (outcome.failed.length) {
        setSelected(outcome.failed.map((row) => row.id));
      }
    } catch (err) {
      setError(err.message || "Could not import your trips. Nothing was removed from this device.");
    } finally {
      setBusy(false);
    }
  };

  const saveDraft = async () => {
    setBusy(true);
    setError("");
    try {
      const saved = await saveCurrentTrip();
      toast(`“${saved?.name || "Your draft"}” saved to your account.`);
      onClose();
    } catch (err) {
      setError(err.message || "Could not save the open draft.");
    } finally {
      setBusy(false);
    }
  };

  // Signing in is required to reach this dialog, so there is no device-only view.
  if (!user) return null;

  /* -------------------------------------------------------- signed-in view */
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={importedCount ? "Device trips imported" : "Bring your device trips with you"}
      description={
        importedCount
          ? "Confirmed trips were removed from this device. Anything that failed is still here."
          : "Choose which trips from this device to add to your account. Existing cloud trips are never overwritten."
      }
      size="md"
    >
      <div className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="flex gap-2.5 rounded-[8px] border border-[#e8c9b8] bg-terra-soft px-3 py-2.5 text-[12px] leading-relaxed font-medium text-[#8c3f1c]"
          >
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        ) : null}

        {importedCount ? (
          <div className="rounded-[10px] border border-line bg-sage-soft/45 p-3.5">
            <p className="flex items-center gap-2 text-[12.5px] font-semibold text-forest">
              <CheckCircle2 size={16} />
              {importedCount} {plural(importedCount, "trip")} now synced
            </p>
            <ul className="mt-2 space-y-1 text-[11.5px] text-muted">
              {result.imported.map((row) => (
                <li key={row.id} className="truncate">
                  {row.name}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {skippedCount ? (
          <div className="rounded-[10px] border border-line bg-shell/70 p-3.5">
            <p className="text-[12px] font-semibold text-ink">
              {skippedCount} already in your account
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">
              Matched by device record or by the same name and dates, so no duplicate was created.
            </p>
          </div>
        ) : null}

        {failedCount ? (
          <div className="rounded-[10px] border border-[#e8c9b8] bg-terra-soft/60 p-3.5">
            <p className="text-[12px] font-semibold text-[#8c3f1c]">
              {failedCount} could not be imported
            </p>
            <ul className="mt-1.5 space-y-1 text-[11px] leading-relaxed text-[#8c3f1c]">
              {result.failed.map((row) => (
                <li key={row.id}>
                  <span className="font-semibold">{row.name}:</span> {row.message}
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
              The local copies were kept intact. You can retry safely.
            </p>
          </div>
        ) : null}

        {localTrips.length ? (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold tracking-[0.12em] text-muted uppercase">
                On this device · {localTrips.length}
              </p>
              <button
                type="button"
                onClick={() => setSelected(allSelected ? [] : localTrips.map((item) => item.id))}
                className="text-[11.5px] font-semibold text-forest hover:underline"
              >
                {allSelected ? "Clear selection" : "Select all"}
              </button>
            </div>

            <ul className="space-y-2">
              {localTrips.map((item) => {
                const checked = selected.includes(item.id);
                return (
                  <li key={item.id}>
                    <label
                      className={cx(
                        "flex cursor-pointer items-start gap-3 rounded-[10px] border p-3 transition-colors",
                        checked ? "border-forest/40 bg-sage-soft/30" : "border-line bg-surface hover:bg-shell/60",
                      )}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggle(item.id)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[#244c3b]"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] font-semibold text-ink">
                          {item.name}
                        </span>
                        <span className="mt-0.5 block text-[10.5px] text-muted">
                          {item.destination || "Destination not set"} · {dateRange(item)} ·{" "}
                          {item.stopCount ?? 0}{" "}
                          {plural(item.stopCount ?? 0, "stop")}
                        </span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>

            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={onClose}>
                <X size={14} /> Not now
              </Button>
              <Button
                onClick={runImport}
                disabled={busy || (!selected.length && !failedCount)}
              >
                {busy ? <Loader2 size={15} className="animate-spin" /> : <Cloud size={15} />}
                {busy
                  ? "Importing…"
                  : failedCount
                    ? "Retry failed trips"
                    : `Import ${selected.length || localTrips.length} ${plural(
                        selected.length || localTrips.length,
                        "trip",
                      )}`}
              </Button>
            </div>
          </>
        ) : (
          <div className="rounded-[10px] border border-dashed border-line-strong bg-shell/50 px-4 py-5 text-center">
            <CheckCircle2 size={20} className="mx-auto text-sage-strong" />
            <p className="mt-2 text-[12.5px] font-semibold text-ink">
              {importedCount ? "This device is clear" : "No device trips are waiting"}
            </p>
            <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
              Trips you save while signed in go straight to your account.
            </p>
          </div>
        )}

        {!sync.serverId && stopCount > 0 ? (
          <div className="flex flex-col gap-2 rounded-[10px] border border-line bg-ground/60 p-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[12px] font-semibold text-ink">The open draft is not in the cloud yet</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                Save the itinerary you have on screen as a separate account trip.
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={saveDraft} disabled={busy}>
              {busy ? <Loader2 size={13} className="animate-spin" /> : <Cloud size={13} />}
              Save open draft
            </Button>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}
