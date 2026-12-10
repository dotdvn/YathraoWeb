import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile as updateAuthProfile,
} from "firebase/auth";
import { auth, isFirebaseConfigured } from "../lib/firebase";
import { ensureUserProfile, profileFromAuthUser, updateProfile } from "../lib/firestore";
import { readStore, removeStore, writeStore } from "../lib/storage";

const AuthContext = createContext(null);

const redirectTo = () => (typeof window !== "undefined" ? window.location.origin : undefined);

/** Prefer the Firebase display name, then the email local part. */
const nameFor = (email, name) =>
  (name || "").trim() || (email ? email.split("@")[0] : "") || "Traveller";

/** Give a Google/OAuth profile a human name on first sign-in. */
async function completeProfile(authUser) {
  if (!authUser.displayName && authUser.email) {
    const fallback = nameFor(authUser.email, "");
    try {
      await updateAuthProfile(authUser, { displayName: fallback });
    } catch {
      /* the profile document still gets the derived name */
    }
  }
  return ensureUserProfile(authUser);
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => readStore("user", null));
  const [mode, setMode] = useState(isFirebaseConfigured ? "firebase" : "local");
  const [ready, setReady] = useState(!isFirebaseConfigured ? false : true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [authPrompt, setAuthPrompt] = useState(null);
  const pendingActionRef = useRef(null);

  // ---- Firebase Auth: one listener owns the session -------------------------
  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return undefined;

    let alive = true;
    const unsubscribe = onAuthStateChanged(auth, (authUser) => {
      if (!alive) return;
      if (!authUser) {
        setUser(null);
        removeStore("user");
        setReady(true);
        return;
      }
      // The profile lives in Firestore; fall back to the token claims if the
      // read fails so a network hiccup never signs the traveller out.
      completeProfile(authUser)
        .catch(() => profileFromAuthUser(authUser))
        .then((profile) => {
          if (!alive) return;
          setUser(profile);
          writeStore("user", profile);
          setReady(true);
        });
    });

    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);

  // ---- Local demo session (only when Firebase is not configured) ------------
  useEffect(() => {
    if (isFirebaseConfigured) return undefined;
    let alive = true;
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!alive) return;
        setUser(data?.user ?? null);
        writeStore("user", data?.user ?? null);
      })
      .catch(() => {
        if (!alive) return;
        setUser(null);
        removeStore("user");
      })
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  const signIn = useCallback(async ({ name, email, password }) => {
    if (!email?.trim()) throw new Error("Enter your email address.");
    if (mode === "firebase") {
      if (!auth) throw new Error("Firebase is not configured. Add the VITE_FIREBASE_* variables.");
      if (!password) throw new Error("Enter your password.");
      try {
        const { user: authUser } = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        const profile = await ensureUserProfile(authUser).catch(() => profileFromAuthUser(authUser));
        setUser(profile);
        writeStore("user", profile);
        setDialogOpen(false);
        const pendingSignIn = pendingActionRef.current;
        pendingActionRef.current = null;
        setAuthPrompt(null);
        if (pendingSignIn) {
          try {
            await pendingSignIn();
          } catch {
            /* ignore */
          }
        }
        return profile;
      } catch (err) {
        // A legacy local draft could exist from before Firebase was configured.
        throw err;
      }
    }

    const resp = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: email.trim(), name: name?.trim() || undefined }),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) throw new Error(data.message || "Could not sign in.");
    writeStore("user", data.user);
    setUser(data.user);
    setDialogOpen(false);
    const pendingLocal = pendingActionRef.current;
    pendingActionRef.current = null;
    setAuthPrompt(null);
    if (pendingLocal) {
      try {
        await pendingLocal();
      } catch {
        /* ignore */
      }
    }
    return data.user;
  }, [mode]);

  const signUp = useCallback(async ({ email, password, name }) => {
    if (mode !== "firebase" || !auth) {
      throw new Error("Create an account with Firebase: add the VITE_FIREBASE_* variables.");
    }
    const { user: authUser } = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password,
    );
    const displayName = nameFor(email, name);
    await updateAuthProfile(authUser, { displayName }).catch(() => {});
    // Confirmation email is a link in the inbox, not a blocker: Firebase signs
    // the traveller in straight away and the profile is ready immediately.
    await sendEmailVerification(authUser).catch(() => {});
    const profile = await ensureUserProfile(authUser).catch(() => profileFromAuthUser(authUser));
    setUser(profile);
    writeStore("user", profile);
    setDialogOpen(false);
    const pendingSignUp = pendingActionRef.current;
    pendingActionRef.current = null;
    setAuthPrompt(null);
    if (pendingSignUp) {
      try {
        await pendingSignUp();
      } catch {
        /* ignore */
      }
    }
    return { user: profile, session: true };
  }, [mode]);

  const googleSignIn = useCallback(async () => {
    if (mode !== "firebase" || !auth) {
      throw new Error("Google sign-in needs Firebase. Add the VITE_FIREBASE_* variables.");
    }
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const { user: authUser } = await signInWithPopup(auth, provider);
    const profile = await completeProfile(authUser).catch(() => profileFromAuthUser(authUser));
    setUser(profile);
    writeStore("user", profile);
    setDialogOpen(false);
    const pendingGoogle = pendingActionRef.current;
    pendingActionRef.current = null;
    setAuthPrompt(null);
    if (pendingGoogle) {
      try {
        await pendingGoogle();
      } catch {
        /* ignore */
      }
    }
    return profile;
  }, [mode]);

  const resetPassword = useCallback(async (email) => {
    if (mode !== "firebase" || !auth) {
      throw new Error("Password reset needs Firebase. Add the VITE_FIREBASE_* variables.");
    }
    await sendPasswordResetEmail(auth, String(email || "").trim(), {
      url: redirectTo(),
    });
    return true;
  }, [mode]);

  const saveProfile = useCallback(
    async (changes) => {
      if (mode !== "firebase" || !user) throw new Error("Sign in to update your profile.");
      // Merge changes with existing user data, preserving existing fields
      const profileUpdates = {
        ...user.preferences,
        ...(changes.preferences || {}),
        instagram: changes.instagram || user.instagram,
        website: changes.website || user.website,
        supportEmail: changes.supportEmail || user.supportEmail,
      };
      await updateProfile(user.id, {
        displayName: changes.displayName,
        photoURL: changes.photoURL,
        preferences: profileUpdates,
      });
      const next = { ...user, ...changes, instagram: changes.instagram || user.instagram, website: changes.website || user.website, supportEmail: changes.supportEmail || user.supportEmail };
      setUser(next);
      writeStore("user", next);
      return next;
    },
    [mode, user],
  );

  const signOut = useCallback(async () => {
    if (mode === "firebase" && auth) {
      await firebaseSignOut(auth).catch(() => {});
      removeStore("user");
      setUser(null);
      return;
    }
    await fetch("/api/auth/session", { method: "DELETE" }).catch(() => {});
    removeStore("user");
    setUser(null);
  }, [mode]);

  const value = useMemo(
    () => ({
      user,
      ready,
      mode,
      firebaseReady: isFirebaseConfigured,
      signIn,
      signUp,
      googleSignIn,
      resetPassword,
      saveProfile,
      signOut,
      openAuth: () => {
        pendingActionRef.current = null;
        setAuthPrompt(null);
        setDialogOpen(true);
      },
      closeAuth: () => {
        pendingActionRef.current = null;
        setAuthPrompt(null);
        setDialogOpen(false);
      },
      requestAuth: (prompt, action) => {
        pendingActionRef.current = typeof action === "function" ? action : null;
        setAuthPrompt(prompt || null);
        setDialogOpen(true);
      },
      clearAuthPrompt: () => {
        pendingActionRef.current = null;
        setAuthPrompt(null);
      },
      authPrompt,
      authOpen: dialogOpen,
    }),
    [
      user,
      ready,
      mode,
      signIn,
      signUp,
      googleSignIn,
      resetPassword,
      saveProfile,
      signOut,
      dialogOpen,
      authPrompt,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
