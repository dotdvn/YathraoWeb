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

export const onLoopbackIp = () =>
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

export function friendlyError(err) {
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

export const needsGoogleSetup = (err) => {
  const code = String(err?.code || "");
  return (
    code === "auth/operation-not-allowed" ||
    /provider is not enabled|operation-not-allowed/i.test(String(err?.message || ""))
  );
};
