import { useEffect, useState } from "react";
import CloudSaveDialog from "./CloudSaveDialog";
import { useAuth } from "../../context/AuthContext";
import { useTrip } from "../../context/TripContext";

const SEEN_KEY = "yatrao:importPromptSeen";

/**
 * After sign-in, offer device trips once per browser session. This is the only
 * automatic prompt in the app: guests never see it, and it never uploads
 * anything by itself.
 */
export default function GuestImportPrompt() {
  const { user, ready } = useAuth();
  const { localTrips } = useTrip();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!ready || !user || !localTrips.length) return;
    try {
      if (window.sessionStorage.getItem(SEEN_KEY)) return;
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      /* storage unavailable — still offer once for this render tree */
    }
    setOpen(true);
  }, [ready, user, localTrips.length]);

  return <CloudSaveDialog open={open} onClose={() => setOpen(false)} />;
}
