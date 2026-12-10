import { Link } from "react-router-dom";
import { Lock, LogIn } from "lucide-react";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";

const LoadingPanel = ({ label }) => (
  <div className="mx-auto flex min-h-[55vh] max-w-[1560px] items-center justify-center px-5">
    <div className="w-full max-w-sm space-y-3" aria-label={label} role="status">
      <div className="mx-auto h-9 w-9 animate-pulse rounded-full bg-line/70" />
      <span className="sr-only">{label}</span>
    </div>
  </div>
);

export default function RequireAuth({ children, title, description }) {
  const { user, mode, ready, openAuth } = useAuth();

  // Local demo mode lets people wander freely.
  if (mode === "local" || !mode) return children;

  if (user) return children;
  if (!ready) return <LoadingPanel label="Checking your session" />;

  return (
    <div className="mx-auto flex min-h-[60vh] max-w-[720px] flex-col items-center justify-center gap-5 px-5 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full border border-line bg-sage-soft text-forest">
        <Lock size={20} />
      </span>
      <div className="space-y-2">
        <h1 className="font-display text-[26px] leading-tight text-ink">
          {title || "Sign in to continue"}
        </h1>
        <p className="text-[13.5px] leading-relaxed text-muted">
          {description || "This part of Yathrao is personal. Sign in to keep your trips, budgets and notes together."}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button onClick={openAuth}>
          <LogIn size={15} /> Sign in
        </Button>
        <Button variant="secondary" to="/">
          Continue exploring
        </Button>
      </div>
      <p className="text-[11px] text-muted">
        Guests can browse every public page. Sign in only when you want to do something with your journey.
      </p>
    </div>
  );
}