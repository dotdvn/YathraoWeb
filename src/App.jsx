import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Layout from "./components/layout/Layout";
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
        <Route path="start" element={page(NewTrip)} />
        <Route path="eat" element={page(Eat)} />
        <Route path="transport" element={page(Transport)} />
        <Route path="budget" element={page(Budget)} />
        <Route path="profile" element={page(Profile)} />
        <Route path="vault" element={page(Vault)} />
        <Route path="companion" element={page(Companion)} />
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
        <Route path="about" element={page(About)} />
        <Route path="contact" element={page(Contact)} />
        <Route path="legal" element={page(Legal)} />
        <Route path="*" element={page(NotFound)} />
      </Route>
      <Route path="s/:token" element={page(SharedTrip)} />
    </Routes>
  );
}
