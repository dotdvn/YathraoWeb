import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

export default function RequireAuth({ children }) {
  const { user, mode, ready, openAuth } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // If Firebase is not configured (local mode), allow access - wandering is free
  if (!mode || mode === "local") {
    return children;
  }

  // If user is signed in, allow access
  if (user) {
    return children;
  }

  // Show loading while auth state is being determined
  if (!ready) {
    return (
      <div className="mx-auto flex min-h-[55vh] max-w-[1560px] items-center justify-center px-5">
        <div className="w-full max-w-sm space-y-3" aria-label="Loading" role="status">
          <div className="mx-auto h-9 w-9 animate-pulse rounded-full bg-line/70" />
        </div>
      </div>
    );
  }

  // User is not signed in and auth is ready - open the normal auth dialog
  // and redirect to home page where the normal sign-in flow is available
  useEffect(() => {
    if (!ready) return;
    // Only redirect if we're not already on home
    if (location.pathname !== "/") {
      openAuth();
      navigate("/", { replace: true });
    }
  }, [ready, openAuth, navigate, location.pathname]);

  // Return loading state while redirecting
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-[1560px] items-center justify-center px-5">
      <div className="w-full max-w-sm space-y-3" aria-label="Loading" role="status">
        <div className="mx-auto h-9 w-9 animate-pulse rounded-full bg-line/70" />
      </div>
    </div>
  );
}