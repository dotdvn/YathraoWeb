import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Layout from "./components/layout/Layout";
import RequireAuth from "./components/layout/RequireAuth";
import Home from "./pages/Home";

/**
 * Route-level splitting keeps the first paint light. Home is loaded eagerly
 * because it is the landing page; everything else arrives as its own chunk.
 */
const Explore = lazy(() => import("./pages/Explore"));
const DestinationPage = lazy(() => import("./pages/DestinationPage"));
const Stays = lazy(() => import("./pages/Stays"));
const Planner = lazy(() => import("./pages/Planner"));
const Trips = lazy(() => import("./pages/Trips"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));
const Legal = lazy(() => import("./pages/Legal"));
const NewTrip = lazy(() => import("./pages/NewTrip"));
const Eat = lazy(() => import("./pages/Eat"));
const Transport = lazy(() => import("./pages/Transport"));
const Budget = lazy(() => import("./pages/Budget"));
const Profile = lazy(() => import("./pages/Profile"));
const Vault = lazy(() => import("./pages/Vault"));
const Companion = lazy(() => import("./pages/Companion"));
const CommandCentre = lazy(() => import("./pages/CommandCentre"));
const Variants = lazy(() => import("./pages/Variants"));
const Playback = lazy(() => import("./pages/Playback"));
const Alerts = lazy(() => import("./pages/Alerts"));
const Calendar = lazy(() => import("./pages/Calendar"));
const Checklist = lazy(() => import("./pages/Checklist"));
const Nearby = lazy(() => import("./pages/Nearby"));
const Share = lazy(() => import("./pages/Share"));
const Cover = lazy(() => import("./pages/Cover"));
const Offline = lazy(() => import("./pages/Offline"));
const SharedTrip = lazy(() => import("./pages/SharedTrip"));
const Journal = lazy(() => import("./pages/Journal"));
const ItineraryPrint = lazy(() => import("./pages/ItineraryPrint"));
const NotFound = lazy(() => import("./pages/NotFound"));

function RouteFallback() {
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-[1560px] items-center justify-center px-5">
      <div className="w-full max-w-sm space-y-3" aria-label="Loading page" role="status">
        <div className="mx-auto h-9 w-9 animate-pulse rounded-full bg-line/70" />
        <div className="mx-auto h-3 w-40 animate-pulse rounded-full bg-line/70" />
        <div className="mx-auto h-2.5 w-56 animate-pulse rounded-full bg-line/50" />
      </div>
    </div>
  );
}

const page = (Component) => (
  <Suspense fallback={<RouteFallback />}>
    <Component />
  </Suspense>
);

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={page(Explore)} />
        <Route path="explore/:slug" element={page(DestinationPage)} />
        <Route path="stays" element={page(Stays)} />
        {/* Making/planning anything requires sign-in */}
        <Route path="start" element={<RequireAuth>{page(NewTrip)}</RequireAuth>} />
        <Route path="eat" element={<RequireAuth>{page(Eat)}</RequireAuth>} />
        <Route path="transport" element={<RequireAuth>{page(Transport)}</RequireAuth>} />
        <Route path="budget" element={<RequireAuth>{page(Budget)}</RequireAuth>} />
        <Route path="profile" element={<RequireAuth>{page(Profile)}</RequireAuth>} />
        <Route path="vault" element={<RequireAuth>{page(Vault)}</RequireAuth>} />
        <Route path="companion" element={<RequireAuth>{page(Companion)}</RequireAuth>} />
        <Route path="plan" element={<RequireAuth>{page(Planner)}</RequireAuth>} />
        <Route path="command" element={<RequireAuth>{page(CommandCentre)}</RequireAuth>} />
        <Route path="variants" element={<RequireAuth>{page(Variants)}</RequireAuth>} />
        <Route path="playback" element={<RequireAuth>{page(Playback)}</RequireAuth>} />
        <Route path="alerts" element={<RequireAuth>{page(Alerts)}</RequireAuth>} />
        <Route path="calendar" element={<RequireAuth>{page(Calendar)}</RequireAuth>} />
        <Route path="checklist" element={<RequireAuth>{page(Checklist)}</RequireAuth>} />
        <Route path="nearby" element={<RequireAuth>{page(Nearby)}</RequireAuth>} />
        <Route path="share" element={<RequireAuth>{page(Share)}</RequireAuth>} />
        <Route path="cover" element={<RequireAuth>{page(Cover)}</RequireAuth>} />
        <Route path="offline" element={<RequireAuth>{page(Offline)}</RequireAuth>} />
        <Route path="trips" element={<RequireAuth>{page(Trips)}</RequireAuth>} />
        <Route path="journal" element={<RequireAuth>{page(Journal)}</RequireAuth>} />
        {/* Browsing is free */}
        <Route path="about" element={page(About)} />
        <Route path="contact" element={page(Contact)} />
        <Route path="legal" element={page(Legal)} />
        <Route path="*" element={page(NotFound)} />
      </Route>
      <Route path="s/:token" element={page(SharedTrip)} />
      <Route path="plan/print" element={page(ItineraryPrint)} />
    </Routes>
  );
}
