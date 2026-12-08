import { StrictMode } from "react";
import "leaflet/dist/leaflet.css";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import { CompareProvider } from "./context/CompareContext";
import { TripProvider } from "./context/TripContext";
import { ToastProvider } from "./context/ToastContext";
import { applyTheme, getThemePreference, watchSystemTheme } from "./lib/theme";
import "./index.css";

applyTheme(getThemePreference());
watchSystemTheme();

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <TripProvider>
            <CompareProvider>
              <App />
            </CompareProvider>
          </TripProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  </StrictMode>,
);
