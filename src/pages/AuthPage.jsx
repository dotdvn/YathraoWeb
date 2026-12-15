import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  User,
} from "lucide-react";
import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { friendlyError, needsGoogleSetup } from "../lib/authErrors";
import cx from "../lib/cx";
import { useSeo } from "../lib/seo";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function GoogleMark({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.5 14.5 0 0 1 9.77 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.94 23.94 0 0 0 0 24c0 3.88.93 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function Field({ id, label, icon: Icon, error, children }) {
  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        {Icon && <Icon size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-muted" />}
        {children}
      </div>
      {error ? <p className="mt-1.5 text-[11.5px] font-medium text-[#a4471f]">{error}</p> : null}
    </div>
  );
}

/**
 * Full-page sign in / create account. The modal dialog still handles in-context
 * prompts; these routes are for direct links, emails and the account menu.
 */
export default function AuthPage() {
  useSeo({
    title: "Sign in or create a Yathrao account",
    description: "Create a Yathrao account or sign in to save trips. Signing in imports the draft on this device.",
    private: true,
    path: "/login",
  });

  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const { user, ready, mode, firebaseReady, signIn, signUp, googleSignIn, resetPassword } = useAuth();
  const fbMode = mode === "firebase" && firebaseReady;

  const [tab, setTab] = useState(location.pathname === "/signup" ? "signup" : "signin");
  const [view, setView] = useState("form"); // form | reset-sent
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const next = new URLSearchParams(location.search).get("next") || "/trips";

  useEffect(() => {
    setTab(location.pathname === "/signup" ? "signup" : "signin");
    setView("form");
    setErrors({});
    setFormError("");
  }, [location.pathname]);

  useEffect(() => {
    if (ready && user) navigate(next, { replace: true });
  }, [ready, user, navigate, next]);

  const update = (key) => (event) => {
    setForm((prev) => ({ ...prev, [key]: event.target.value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError("");
  };

  const validate = () => {
    const nextErrors = {};
    if (tab === "signup" && form.name.trim().length < 2) {
      nextErrors.name = "Tell us what to call you.";
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      nextErrors.email = form.email.trim()
        ? "That email address looks incomplete."
        : "Enter your email address.";
    }
    if (fbMode && form.password.length < 6) {
      nextErrors.password = form.password ? "Use at least 6 characters." : "Enter your password.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setBusy(true);
    setFormError("");
    try {
      if (tab === "signup") {
        await signUp({
          email: form.email.trim(),
          password: form.password,
          name: form.name.trim(),
        });
        toast("Account created. Your trips can now sync.");
      } else {
        await signIn({ email: form.email.trim(), password: form.password });
        toast("Welcome back.");
      }
      navigate(next, { replace: true });
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (!EMAIL_RE.test(form.email.trim())) {
      setErrors({ email: "Enter the email address on your account." });
      return;
    }
    setBusy(true);
    setFormError("");
    try {
      await resetPassword(form.email.trim());
      setView("reset-sent");
    } catch (err) {
      setFormError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setFormError("");
    try {
      await googleSignIn();
      toast("Signed in with Google.");
      navigate(next, { replace: true });
    } catch (err) {
      setFormError(
        needsGoogleSetup(err)
          ? "Google sign-in is not switched on for this project yet. Use email instead."
          : friendlyError(err),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto max-w-[1180px] px-3 py-6 sm:px-5 sm:py-10 lg:px-8 lg:py-16">
      <div className="grid overflow-hidden rounded-[20px] border border-line bg-surface shadow-soft lg:grid-cols-[1.05fr_0.95fr]">
        <div className="flex flex-col justify-center px-4 py-7 sm:px-10 sm:py-9 lg:px-12">
          <p className="eyebrow">Your account</p>
          <h1 className="mt-2 font-display text-[32px] leading-[1.04] tracking-[-0.03em] text-ink sm:text-[38px]">
            {tab === "signup" ? "Keep every plan." : "Welcome back."}
          </h1>
          <p className="mt-2 max-w-[42ch] text-[13px] leading-relaxed text-muted">
            {tab === "signup"
              ? "A free account keeps your itineraries on every device you sign in to."
              : "Sign in to open your trips and keep them on every device you use."}
          </p>

          {fbMode ? (
            <div
              role="tablist"
              aria-label="Sign in or create an account"
              className="mt-6 grid grid-cols-2 gap-1 rounded-[10px] bg-shell p-1"
            >
              {[
                ["signin", "Sign in"],
                ["signup", "Create account"],
              ].map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  onClick={() => {
                    setTab(key);
                    setView("form");
                    setErrors({});
                    setFormError("");
                  }}
                  className={cx(
                    "h-9 rounded-[8px] text-[12.5px] font-semibold transition-all duration-200",
                    tab === key ? "bg-surface text-forest shadow-soft" : "text-muted hover:text-ink",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : null}

          {view === "reset-sent" ? (
            <div className="mt-6 space-y-4">
              <div className="rounded-[10px] border border-line bg-sage-soft/40 p-4">
                <p className="flex items-center gap-2 text-[12.5px] font-semibold text-forest">
                  <KeyRound size={15} /> Reset link sent
                </p>
                <p className="mt-1.5 text-[12px] leading-relaxed text-muted">
                  Open the link sent to <span className="font-semibold text-ink">{form.email.trim()}</span>{" "}
                  and choose a new password. The link expires in an hour.
                </p>
              </div>
              <div className="flex gap-2">
                <Button variant="secondary" onClick={() => setView("form")}>
                  Back to sign in
                </Button>
                <Button variant="ghost" disabled={busy} onClick={handleReset}>
                  {busy ? <Loader2 size={14} className="animate-spin" /> : null} Send again
                </Button>
              </div>
            </div>
          ) : (
            <form className="mt-6 space-y-4" noValidate onSubmit={handleSubmit}>
              {fbMode ? (
                <>
                  <button
                    type="button"
                    onClick={handleGoogle}
                    disabled={busy}
                    className="flex h-11 w-full items-center justify-center gap-2.5 rounded-[9px] border border-line-strong bg-surface text-[13px] font-semibold text-ink transition-colors hover:border-forest hover:bg-shell disabled:pointer-events-none disabled:opacity-60"
                  >
                    {busy ? <Loader2 size={16} className="animate-spin" /> : <GoogleMark />}
                    Continue with Google
                  </button>
                  <div className="flex items-center gap-3">
                    <span className="h-px flex-1 bg-line" />
                    <span className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">or</span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                </>
              ) : null}

              {tab === "signup" || !fbMode ? (
                <Field id="page-name" label="Your name" icon={User} error={errors.name}>
                  <input
                    id="page-name"
                    className="input pl-8"
                    placeholder="Ananya Menon"
                    value={form.name}
                    onChange={update("name")}
                    autoComplete="name"
                  />
                </Field>
              ) : null}

              <Field id="page-email" label="Email" icon={Mail} error={errors.email}>
                <input
                  id="page-email"
                  type="email"
                  inputMode="email"
                  className="input pl-8"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={update("email")}
                  autoComplete="email"
                />
              </Field>

              {fbMode ? (
                <div>
                  <Field id="page-password" label="Password" icon={Lock} error={errors.password}>
                    <input
                      id="page-password"
                      type={showPassword ? "text" : "password"}
                      className="input pr-10 pl-8"
                      placeholder={tab === "signup" ? "At least 6 characters" : "Your password"}
                      value={form.password}
                      onChange={update("password")}
                      autoComplete={tab === "signup" ? "new-password" : "current-password"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-muted transition-colors hover:text-ink"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </Field>
                  {tab === "signin" ? (
                    <div className="mt-1.5 flex justify-end">
                      <button
                        type="button"
                        onClick={handleReset}
                        disabled={busy}
                        className="text-[11.5px] font-semibold text-muted transition-colors hover:text-forest disabled:opacity-60"
                      >
                        Forgot your password?
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {formError ? (
                <div
                  role="alert"
                  className="rounded-[8px] border border-[#e8c9b8] bg-terra-soft px-3 py-2.5 text-[12px] leading-relaxed font-medium text-[#8c3f1c]"
                >
                  {formError}
                </div>
              ) : null}

              <Button type="submit" className="w-full" disabled={busy || !ready}>
                {busy ? <Loader2 size={15} className="animate-spin" /> : null}
                {busy
                  ? tab === "signup"
                    ? "Creating account…"
                    : "Signing in…"
                  : tab === "signup"
                    ? "Create account"
                    : "Sign in"}
              </Button>

              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted">
                <ShieldCheck size={14} className="mt-0.5 shrink-0 text-sage-strong" />
                {fbMode
                  ? "Secured by Firebase Authentication. Trip documents are private to your account."
                  : "Demo mode: your email starts a local session. No password and nothing shared with third parties."}
              </p>

              <p className="text-center text-[12px] text-muted">
                {tab === "signin" ? "New to Yathrao? " : "Already have an account? "}
                <Link
                  to={tab === "signin" ? "/signup" : "/login"}
                  className="font-semibold text-forest underline decoration-line-strong underline-offset-4 hover:decoration-forest"
                >
                  {tab === "signin" ? "Create an account" : "Sign in"}
                </Link>
              </p>
            </form>
          )}
        </div>

        <aside className="relative hidden overflow-hidden bg-forest p-8 text-cream lg:flex lg:flex-col lg:justify-between">
          <img
            src="/images/story-backwater.jpg"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-forest/90 via-forest/75 to-forest-deep/95"
          />
          <div className="relative">
            <p className="text-[10px] font-bold tracking-[0.24em] text-cream/60 uppercase">Why sign in</p>
            <h2 className="mt-5 max-w-[12ch] font-display text-[34px] leading-[1.04]">
              One plan, everywhere.
            </h2>
          </div>
          <ul className="relative space-y-3">
            {[
              "Cloud trips that follow you between devices",
              "Your trips follow you to every device",
              "Your notes, expenses and preferences preserved",
            ].map((line) => (
              <li key={line} className="flex items-start gap-2.5 text-[12px] leading-relaxed text-cream/80">
                <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ground/15">
                  <Check size={10} strokeWidth={3} />
                </span>
                {line}
              </li>
            ))}
          </ul>
          <p className="relative text-[10.5px] leading-relaxed text-cream/50">
            No account is needed to browse, plan, export or keep trips on this device.
          </p>
        </aside>
      </div>
    </section>
  );
}
