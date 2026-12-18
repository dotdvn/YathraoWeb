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
const TravelPlanner = lazy(() => import("./pages/TravelPlanner"));
const TravelItineraryPlanner = lazy(() => import("./pages/TravelItineraryPlanner"));
const KeralaTripPlanner = lazy(() => import("./pages/KeralaTripPlanner"));
const IndiaTripPlanner = lazy(() => import("./pages/IndiaTripPlanner"));
const TravelPlanningGuide = lazy(() => import("./pages/TravelPlanningGuide"));
const NewTrip = lazy(() => import("./pages/NewTrip"));
const Eat = lazy(() => import("./pages/Eat"));
const Budget = lazy(() => import("./pages/Budget"));
const Profile = lazy(() => import("./pages/Profile"));
const CommandCentre = lazy(() => import("./pages/CommandCentre"));
const VpsDashboard = lazy(() => import("./pages/VpsDashboard"));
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

// Every planning view needs an account. Browsing stays open to everyone.
const guarded = (Component) => <RequireAuth>{page(Component)}</RequireAuth>;

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="explore" element={page(Explore)} />
        <Route path="explore/:slug" element={page(DestinationPage)} />
        <Route path="stays" element={page(Stays)} />
        <Route path="start" element={guarded(NewTrip)} />
        <Route path="eat" element={guarded(Eat)} />
        <Route path="budget" element={guarded(Budget)} />
        <Route path="profile" element={guarded(Profile)} />
        <Route path="plan" element={guarded(Planner)} />
        <Route path="command" element={guarded(CommandCentre)} />
        <Route path="dashboard" element={guarded(VpsDashboard)} />
        <Route path="variants" element={guarded(Variants)} />
        <Route path="playback" element={guarded(Playback)} />
        <Route path="alerts" element={guarded(Alerts)} />
        <Route path="calendar" element={guarded(Calendar)} />
        <Route path="checklist" element={guarded(Checklist)} />
        <Route path="nearby" element={guarded(Nearby)} />
        <Route path="share" element={guarded(Share)} />
        <Route path="cover" element={guarded(Cover)} />
        <Route path="offline" element={page(Offline)} />
        <Route path="trips" element={guarded(Trips)} />
        <Route path="journal" element={guarded(Journal)} />
        <Route path="login" element={page(AuthPage)} />
        <Route path="signup" element={page(AuthPage)} />
        {/* Browsing is free */}
        <Route path="about" element={page(About)} />
        <Route path="legal" element={page(Legal)} />
        <Route path="travel-planner" element={page(TravelPlanner)} />
        <Route path="travel-itinerary-planner" element={page(TravelItineraryPlanner)} />
        <Route path="kerala-trip-planner" element={page(KeralaTripPlanner)} />
        <Route path="india-trip-planner" element={page(IndiaTripPlanner)} />
        <Route path="travel-planning-guide" element={page(TravelPlanningGuide)} />
        <Route path="*" element={page(NotFound)} />
      </Route>
      <Route path="s/:token" element={page(SharedTrip)} />
      <Route path="plan/print" element={page(ItineraryPrint)} />
      <Route path="plan/print/:tripId" element={page(ItineraryPrint)} />

    </Routes>
  );
}
