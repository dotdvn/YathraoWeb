import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CloudOff } from "lucide-react";
import { readOfflineSnapshot, snapshotAge } from "../../lib/offline";

/**
 * A small, honest connection notice. It never blocks the app and only appears
 * when the browser reports that it is offline.
 */
export default function OfflineNotice() {
  const [online, setOnline] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  const [snapshot, setSnapshot] = useState(null);

  useEffect(() => {
    const on = () => {
      setOnline(true);
      setSnapshot(null);
    };
    const off = () => {
      setOnline(false);
      setSnapshot(readOfflineSnapshot());
    };
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    if (!navigator.onLine) setSnapshot(readOfflineSnapshot());
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);

  if (online) return null;

  return (
    <div className="border-b border-[#c9a227]/30 bg-[#fbf4dc]">
      <div className="mx-auto flex max-w-[1560px] flex-wrap items-center gap-2 px-5 py-1.5 text-[10.5px] text-[#6d5a10] lg:px-8">
        <CloudOff size={12} className="shrink-0" />
        <span className="font-semibold">You are offline.</span>
        <span>
          {snapshot
            ? `Showing what you saved ${snapshotAge(snapshot.savedAt)}; prices and times are not live.`
            : "Pages already loaded keep working. Save a snapshot while online for a reliable copy."}
        </span>
        <Link to="/offline" className="ml-auto shrink-0 font-bold underline underline-offset-2 hover:text-ink">
          Offline copy
        </Link>
      </div>
    </div>
  );
}
