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
const Legal = lazy(() => import("./pages/Legal"));
const NewTrip = lazy(() => import("./pages/NewTrip"));
const Eat = lazy(() => import("./pages/Eat"));
const Budget = lazy(() => import("./pages/Budget"));
const Profile = lazy(() => import("./pages/Profile"));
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
const AuthPage = lazy(() => import("./pages/AuthPage"));
const NotFound = lazy(() => import("./pages/NotFound"));

function RouteFallback() {
  return (
    <div className="mx-auto flex min-h-[55vh] max-w-[1560px] flex-col items-center justify-center px-5">
      <div role="status" aria-label="Loading page" className="flex flex-col items-center">
        <span aria-hidden="true" className="block h-px w-16 bg-line-strong" />
        <p className="mt-4 font-display text-[19px] leading-none text-sage-strong italic">
          Unfolding the map…
        </p>
        <span aria-hidden="true" className="mt-4 block h-1.5 w-1.5 animate-pulse rounded-full bg-terra" />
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
        {/* Planning is fully available to guests; data stays on this device. */}
        <Route path="start" element={page(NewTrip)} />
        <Route path="eat" element={page(Eat)} />
        <Route path="budget" element={page(Budget)} />
        <Route path="profile" element={<RequireAuth>{page(Profile)}</RequireAuth>} />
        <Route path="plan" element={page(Planner)} />
        <Route path="command" element={page(CommandCentre)} />
        <Route path="variants" element={page(Variants)} />
        <Route path="playback" element={page(Playback)} />
        <Route path="alerts" element={page(Alerts)} />
        <Route path="calendar" element={page(Calendar)} />
        <Route path="checklist" element={page(Checklist)} />
        <Route path="nearby" element={page(Nearby)} />
        <Route path="share" element={page(Share)} />
        <Route path="cover" element={page(Cover)} />
        <Route path="offline" element={page(Offline)} />
        <Route path="trips" element={page(Trips)} />
        <Route path="journal" element={page(Journal)} />
        <Route path="login" element={page(AuthPage)} />
        <Route path="signup" element={page(AuthPage)} />
        {/* Browsing is free */}
        <Route path="about" element={page(About)} />
        <Route path="legal" element={page(Legal)} />
        <Route path="*" element={page(NotFound)} />
      </Route>
      <Route path="s/:token" element={page(SharedTrip)} />
      <Route path="plan/print" element={page(ItineraryPrint)} />
      <Route path="plan/print/:tripId" element={page(ItineraryPrint)} />

    </Routes>
  );
}
