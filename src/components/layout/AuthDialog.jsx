import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MailCheck,
  ShieldCheck,
  User,
} from "lucide-react";
import Modal from "../ui/Modal";
import Button from "../ui/Button";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import cx from "../../lib/cx";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const FIREBASE_ERRORS = {
  "auth/invalid-credential": "Email or password is incorrect.",
  "auth/invalid-login-credentials": "Email or password is incorrect.",
  "auth/wrong-password": "Email or password is incorrect.",
  "auth/user-not-found": "Email or password is incorrect.",
  "auth/invalid-email": "That email address looks incomplete.",
  "auth/missing-password": "Enter your password.",
  "auth/email-already-in-use": "That email already has an account. Try signing in instead.",
  "auth/weak-password": "Use a password with at least 6 characters.",
  "auth/too-many-requests": "Too many attempts. Wait a minute and try again.",
  "auth/user-disabled": "This account has been disabled. Contact support if that is unexpected.",
  "auth/popup-blocked": "Your browser blocked the Google window. Allow pop-ups and try again.",
  "auth/popup-closed-by-user": null,
  "auth/cancelled-popup-request": null,
  "auth/network-request-failed": "We could not reach Firebase. Check your connection and try again.",
  "auth/operation-not-allowed": "Google sign-in is not switched on for this Firebase project yet.",
};

const onLoopbackIp = () =>
  typeof window !== "undefined" &&
  (/^127\./.test(window.location.hostname) || window.location.hostname === "[::1]");

/**
 * Firebase authorises `localhost` out of the box but not the bare 127.0.0.1
 * origin, which is the most common reason Google sign-in fails in development.
 */
function domainMessage() {
  if (typeof window === "undefined") return "Google sign-in is blocked for this domain.";
  const { hostname, host, port, protocol } = window.location;
  if (onLoopbackIp()) {
    return (
      `Google sign-in is blocked because Firebase does not authorise ${host}. ` +
      `It authorises localhost by default — open the app at ${protocol}//localhost:${port} and it will work.`
    );
  }
  return (
    `Google sign-in is blocked because ${hostname} is not an authorised Firebase domain. ` +
    "Add it in Firebase → Authentication → Settings → Authorized domains."
  );
}

function friendlyError(err) {
  const code = String(err?.code || "");
  if (code === "auth/unauthorized-domain") return domainMessage();
  if (code in FIREBASE_ERRORS) {
    const mapped = FIREBASE_ERRORS[code];
    if (mapped === null) return "";
    return mapped;
  }
  const message = String(err?.message || "");
  if (/provider is not enabled|operation-not-allowed/i.test(message)) {
    return "Google sign-in is not switched on for this Firebase project yet.";
  }
  if (/unauthorized domain|auth\/unauthorized-domain/i.test(message)) {
    return domainMessage();
  }
  return message || "Something went wrong. Please try again.";
}

const needsGoogleSetup = (err) => {
  const code = String(err?.code || "");
  return (
    code === "auth/operation-not-allowed" ||
    /provider is not enabled|operation-not-allowed/i.test(String(err?.message || ""))
  );
};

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
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-[11.5px] font-medium text-[#a4471f]">
          {error}
        </p>
      )}
    </div>
  );
}

/** Brand panel for the wide dialog: fills the space either side of the form. */
function AuthPanel() {
  const points = [
    "Trips, days and stops saved to your account",
    "Every price labelled live, cached or estimated",
    "Nothing shared with other travellers",
  ];
  return (
    <div className="relative flex h-full min-h-[520px] flex-col justify-between overflow-hidden bg-forest p-7 text-cream">
      <img
        src="/images/story-backwater.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover opacity-30"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-forest/90 via-forest/75 to-forest-deep/95"
      />
      <div className="relative">
        <p className="text-[10px] font-bold tracking-[0.24em] text-cream/60 uppercase">Yathrao</p>
        <h3 className="mt-5 font-serif text-[31px] leading-[1.08] text-cream">
          Trips that add up,
          <br />
          <em className="italic text-cream/85">before you go.</em>
        </h3>
        <ul className="mt-7 space-y-3">
          {points.map((point) => (
            <li key={point} className="flex items-start gap-2.5 text-[12px] leading-relaxed text-cream/80">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-cream/15">
                <Check size={10} strokeWidth={3} />
              </span>
              {point}
            </li>
          ))}
        </ul>
      </div>
      <p className="relative text-[10.5px] leading-relaxed text-cream/50">
        Live rates from Google Hotels · Places and maps from OpenStreetMap
      </p>
    </div>
  );
}

export default function AuthDialog() {
  const {
    authOpen,
    closeAuth,
    authPrompt,
    signIn,
    signUp,
    googleSignIn,
    resetPassword,
    ready,
    mode,
    firebaseReady,
  } = useAuth();
  const toast = useToast();

  const fbMode = mode === "firebase" && firebaseReady;

  const [tab, setTab] = useState("signin"); // signin | signup
  const [view, setView] = useState("form"); // form | confirm | reset-sent | google-setup
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [domainBlocked, setDomainBlocked] = useState(false);

  // Fresh dialog each time it opens.
  useEffect(() => {
    if (!authOpen) return;
    setTab("signin");
    setView("form");
    setForm({ name: "", email: "", password: "" });
    setErrors({});
    setFormError("");
    setBusy(false);
    setShowPassword(false);
    setDomainBlocked(false);
  }, [authOpen]);

  const update = (key) => (event) => {
    const { value } = event.target;
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError("");
  };

  const validateEmail = () => {
    if (!form.email.trim()) {
      setErrors({ email: "Enter your email address." });
      return false;
    }
    if (!EMAIL_RE.test(form.email.trim())) {
      setErrors({ email: "That email address looks incomplete." });
      return false;
    }
    return true;
  };

  const validatePassword = () => {
    if (!form.password) {
      setErrors({ password: "Enter your password." });
      return false;
    }
    if (form.password.length < 6) {
      setErrors({ password: "Use at least 6 characters." });
      return false;
    }
    return true;
  };

  const validateName = () => {
    if (!form.name.trim() || form.name.trim().length < 2) {
      setErrors({ name: "Tell us what to call you." });
      return false;
    }
    return true;
  };

  const handleSignIn = async (event) => {
    event?.preventDefault?.();
    if (!validateEmail()) return;
    if (fbMode && !validatePassword()) return;
    setBusy(true);
    setFormError("");
    try {
      if (fbMode) {
        await signIn({ email: form.email.trim(), password: form.password });
        toast("Welcome back. Your trips are saved to your account.");
      } else {
        await signIn({ name: form.name.trim(), email: form.email.trim() });
        toast(`Welcome, ${form.name.trim().split(" ")[0] || "traveller"}.`);
      }
    } catch (err) {
      const message = friendlyError(err);
      if (message) setFormError(message);
    } finally {
      setBusy(false);
    }
  };

  const handleSignUp = async (event) => {
    event?.preventDefault?.();
    if (!validateName() || !validateEmail() || !validatePassword()) return;
    setBusy(true);
    setFormError("");
    try {
      const { session } = await signUp({
        email: form.email.trim(),
        password: form.password,
        name: form.name.trim(),
      });
      if (session) {
        toast("Account created. Welcome to Yathrao.");
        return;
      }
      setView("confirm");
    } catch (err) {
      const message = friendlyError(err);
      if (message) setFormError(message);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async (event) => {
    event?.preventDefault?.();
    if (!validateEmail()) return;
    setBusy(true);
    setFormError("");
    try {
      await resetPassword(form.email.trim());
      setView("reset-sent");
    } catch (err) {
      const message = friendlyError(err);
      if (message) setFormError(message);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setBusy(true);
    setFormError("");
    setDomainBlocked(false);
    try {
      await googleSignIn();
      toast("Signed in with Google.");
    } catch (err) {
      if (needsGoogleSetup(err)) setView("google-setup");
      else {
        const message = friendlyError(err);
        if (String(err?.code || "") === "auth/unauthorized-domain") setDomainBlocked(true);
        if (message) setFormError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  const title =
    authPrompt?.title ||
    (view === "confirm"
      ? "Confirm your email"
      : view === "reset-sent"
        ? "Check your inbox"
        : view === "google-setup"
          ? "Connect Google"
          : tab === "signup"
            ? "Create your account"
            : "Sign in to Yathrao");

  const description =
    authPrompt?.description ||
    (view === "confirm"
      ? "One tap in your inbox verifies your address."
      : view === "reset-sent"
        ? "A reset link is on its way."
        : view === "google-setup"
          ? "One setting in Firebase and Google sign-in goes live."
          : tab === "signup"
            ? "Save itineraries and shortlists to your own account."
            : "Keep your itineraries and shortlists together.");

  const splitPanel = fbMode && view === "form";

  return (
    <Modal
      open={authOpen}
      onClose={closeAuth}
      title={title}
      description={description}
      size={splitPanel ? "lg" : "sm"}
      panel={splitPanel ? <AuthPanel /> : undefined}
    >
      {/* ---------------- email confirmation ---------------- */}
      {view === "confirm" && (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sage-soft text-forest">
            <MailCheck size={22} />
          </div>
          <div className="space-y-1.5">
            <p className="text-[13.5px] leading-relaxed text-ink">
              We sent a confirmation link to{" "}
              <span className="font-semibold break-all">{form.email.trim()}</span>.
            </p>
            <p className="text-[12px] leading-relaxed text-muted">
              Your account is ready — confirming just verifies the address. You can keep planning
              right now.
            </p>
          </div>
          <Button className="w-full" onClick={closeAuth}>
            Start planning
          </Button>
        </div>
      )}

      {/* ---------------- password reset sent ---------------- */}
      {view === "reset-sent" && (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-sage-soft text-forest">
            <KeyRound size={21} />
          </div>
          <div className="space-y-1.5">
            <p className="text-[13.5px] leading-relaxed text-ink">
              Reset link sent to <span className="font-semibold break-all">{form.email.trim()}</span>.
            </p>
            <p className="text-[12px] leading-relaxed text-muted">
              Open it and choose a new password. The link expires in an hour.
            </p>
          </div>
          <div className="space-y-2">
            <Button className="w-full" disabled={busy} onClick={handleReset}>
              {busy && <Loader2 size={15} className="animate-spin" />}
              Send another link
            </Button>
            <button
              type="button"
              onClick={() => setView("form")}
              className="w-full rounded-[8px] py-2 text-[12.5px] font-semibold text-muted transition-colors hover:text-forest"
            >
              Back to sign in
            </button>
          </div>
        </div>
      )}

      {/* ---------------- Google setup explainer ---------------- */}
      {view === "google-setup" && (
        <div className="space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-shell">
            <GoogleMark size={22} />
          </div>
          <p className="text-center text-[13px] leading-relaxed text-ink">
            Google sign-in isn&apos;t switched on for this Firebase project yet.
          </p>
          <ol className="space-y-2.5 rounded-[10px] border border-line bg-cream/70 p-3.5 text-[12px] leading-relaxed text-muted">
            <li>
              <span className="font-semibold text-ink">1.</span> In the Firebase console open{" "}
              <span className="font-semibold text-ink">
                Authentication → Sign-in method → Google
              </span>{" "}
              and enable it.
            </li>
            <li>
              <span className="font-semibold text-ink">2.</span> Project settings → General → Your
              apps → Authorized domains: add this site&apos;s domain (localhost is already there).
            </li>
            <li>
              <span className="font-semibold text-ink">3.</span> Save, then press Continue with
              Google again — no redeploy needed.
            </li>
          </ol>
          <Button variant="secondary" className="w-full" onClick={() => setView("form")}>
            <ArrowLeft size={15} /> Back
          </Button>
        </div>
      )}

      {/* ---------------- main form ---------------- */}
      {view === "form" && (
        <form
          className="space-y-4"
          noValidate
          onSubmit={tab === "signup" ? handleSignUp : handleSignIn}
        >
          {!ready ? (
            <div className="flex items-center justify-center gap-2 py-10 text-[12.5px] font-medium text-muted">
              <Loader2 size={16} className="animate-spin" /> Connecting…
            </div>
          ) : (
            <>
              {fbMode && (
                <>
                  {/* Segmented mode switch */}
                  <div
                    role="tablist"
                    aria-label="Sign in or create an account"
                    className="grid grid-cols-2 gap-1 rounded-[10px] bg-shell p-1"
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
                          setFormError("");
                          setErrors({});
                        }}
                        className={cx(
                          "h-9 rounded-[8px] text-[12.5px] font-semibold transition-all duration-200",
                          tab === key
                            ? "bg-surface text-forest shadow-soft"
                            : "text-muted hover:text-ink",
                        )}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Google */}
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
                    <span className="text-[10px] font-bold tracking-[0.16em] text-muted uppercase">
                      or
                    </span>
                    <span className="h-px flex-1 bg-line" />
                  </div>
                </>
              )}

              {!fbMode && (
                <Field id="auth-local-name" label="Your name" icon={User} error={errors.name}>
                  <input
                    id="auth-local-name"
                    className="input pl-8"
                    placeholder="Ananya Menon"
                    value={form.name}
                    onChange={update("name")}
                    autoComplete="name"
                  />
                </Field>
              )}

              {tab === "signup" && fbMode && (
                <Field id="auth-name" label="Full name" icon={User} error={errors.name}>
                  <input
                    id="auth-name"
                    className="input pl-8"
                    placeholder="Ananya Menon"
                    value={form.name}
                    onChange={update("name")}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "auth-name-error" : undefined}
                    autoComplete="name"
                  />
                </Field>
              )}

              <Field id="auth-email" label="Email" icon={Mail} error={errors.email}>
                <input
                  id="auth-email"
                  type="email"
                  inputMode="email"
                  className="input pl-8"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={update("email")}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "auth-email-error" : undefined}
                  autoComplete="email"
                  data-autofocus
                />
              </Field>

              {fbMode && (
                <div>
                  <Field
                    id="auth-password"
                    label="Password"
                    icon={Lock}
                    error={errors.password}
                  >
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      className="input pr-10 pl-8"
                      placeholder={tab === "signup" ? "At least 6 characters" : "Your password"}
                      value={form.password}
                      onChange={update("password")}
                      aria-invalid={Boolean(errors.password)}
                      aria-describedby={errors.password ? "auth-password-error" : undefined}
                      autoComplete={tab === "signup" ? "new-password" : "current-password"}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1.5 text-muted transition-colors hover:text-ink"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </Field>
                  {tab === "signin" && (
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
                  )}
                </div>
              )}

              {/* Local mode keeps the demo form single-step. */}
              {!fbMode && (
                <div className="flex gap-2.5 rounded-[8px] border border-line bg-cream/70 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
                  <ShieldCheck size={15} className="mt-0.5 shrink-0 text-sage" />
                  <p>
                    Demo mode: your email starts a local session — no password, nothing shared with
                    third parties.
                  </p>
                </div>
              )}

              {fbMode && (
                <div className="flex gap-2.5 rounded-[8px] border border-line bg-cream/70 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
                  <ShieldCheck size={15} className="mt-0.5 shrink-0 text-sage" />
                  <p>
                    Secured by Firebase Authentication. Your trips are private to your account.
                  </p>
                </div>
              )}

              {formError && (
                <div
                  role="alert"
                  className="rounded-[8px] border border-[#e8c9b8] bg-terra-soft px-3 py-2.5 text-[12px] leading-relaxed font-medium text-[#8c3f1c]"
                >
                  <p>{formError}</p>
                  {domainBlocked && onLoopbackIp() && (
                    <a
                      href={`http://localhost:${window.location.port}${window.location.pathname}`}
                      className="mt-2 inline-flex items-center gap-1.5 font-bold text-[#6f3015] underline underline-offset-4"
                    >
                      Open on localhost
                      <ArrowRight size={13} />
                    </a>
                  )}
                </div>
              )}

              <Button type="submit" className="w-full" disabled={busy}>
                {busy && <Loader2 size={15} className="animate-spin" />}
                {busy
                  ? tab === "signup"
                    ? "Creating account…"
                    : "Signing in…"
                  : tab === "signup"
                    ? "Create account"
                    : "Sign in"}
              </Button>

              {authPrompt && (
                <button
                  type="button"
                  onClick={closeAuth}
                  className="w-full rounded-[8px] py-2 text-[12.5px] font-semibold text-muted transition-colors hover:text-forest"
                >
                  Continue exploring
                </button>
              )}

              {fbMode && (
                <p className="pt-1 text-center text-[12px] leading-relaxed text-muted">
                  {tab === "signin" ? (
                    <>
                      New to Yathrao?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setTab("signup");
                          setErrors({});
                          setFormError("");
                        }}
                        className="font-semibold text-forest underline decoration-line-strong decoration-1 underline-offset-4 hover:decoration-forest"
                      >
                        Create a new account
                      </button>
                    </>
                  ) : (
                    <>
                      Already have an account?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setTab("signin");
                          setErrors({});
                          setFormError("");
                        }}
                        className="font-semibold text-forest underline decoration-line-strong decoration-1 underline-offset-4 hover:decoration-forest"
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </p>
              )}
            </>
          )}
        </form>
      )}
    </Modal>
  );
}
