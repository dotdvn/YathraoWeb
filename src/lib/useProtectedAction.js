import { useCallback } from "react";
import { useAuth } from "../context/AuthContext";

/**
 * Central guard for a single productive action. Components should call this
 * instead of checking auth themselves, so the message and the post-login
 * continuation stay consistent.
 */
export function useProtectedAction() {
  const { user, requestAuth } = useAuth();
  return useCallback(
    (prompt, action) => {
      if (user) {
        if (typeof action === "function") action();
        return true;
      }
      requestAuth(prompt, action);
      return false;
    },
    [user, requestAuth],
  );
}