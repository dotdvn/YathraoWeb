/**
 * Traveller preferences.
 *
 * Saved in this browser immediately, and to the signed-in traveller's Firestore
 * profile under `preferences` (allowed by firestore.rules). Preferences only
 * nudge ranking and defaults — they never hide places or lock a decision.
 */
import { readStore, writeStore } from "./storage";

export const CUISINE_CHOICES = [
  "Kerala",
  "South Indian",
  "North Indian",
  "Chinese",
  "Italian",
  "Arabic",
  "Continental",
  "Café",
];

export const DIET_CHOICES = ["vegetarian", "vegan", "non-vegetarian", "jain-friendly"];
export const BUDGET_CHOICES = ["cheap", "moderate", "premium"];
export const STAY_TYPE_CHOICES = ["Hotel", "Homestay", "Guest house", "Hostel", "Resort"];
export const PACE_CHOICES = ["relaxed", "balanced", "packed"];
export const INTEREST_CHOICES = [
  "Architecture",
  "Photography",
  "Historical",
  "Museums",
  "Nature",
  "Beaches",
  "Local culture",
  "Shopping",
  "Cafes",
  "Religious heritage",
  "Family activities",
];
export const ACCESSIBILITY_CHOICES = [
  "Step-free access",
  "Lift access",
  "Ground-floor room",
  "Quiet room",
  "Vegetarian kitchen",
  "Avoid long walks",
];
export const TRANSPORT_CHOICES = ["Train", "Bus", "Flight", "Metro", "Ferry", "Taxi"];

export const DEFAULT_PREFERENCES = {
  cuisines: [],
  diet: [],
  budget: [],
  pace: "balanced",
  interests: [],
  stayTypes: [],
  maxNightly: 3000,
  requireAc: false,
  requireBathroom: false,
  familyFriendly: false,
  accessibility: [],
  transport: [],
  notes: "",
};

const KEY = "travelPreferences";

export function loadPreferences() {
  const stored = readStore(KEY, null);
  if (!stored || typeof stored !== "object") return { ...DEFAULT_PREFERENCES };
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    cuisines: Array.isArray(stored.cuisines) ? stored.cuisines : [],
    diet: Array.isArray(stored.diet) ? stored.diet : [],
    budget: Array.isArray(stored.budget) ? stored.budget : [],
    interests: Array.isArray(stored.interests) ? stored.interests : [],
    stayTypes: Array.isArray(stored.stayTypes) ? stored.stayTypes : [],
    accessibility: Array.isArray(stored.accessibility) ? stored.accessibility : [],
    transport: Array.isArray(stored.transport) ? stored.transport : [],
  };
}

export function savePreferencesLocal(preferences) {
  writeStore(KEY, { ...preferences, updatedAt: new Date().toISOString() });
}

export function preferencesFromUser(user) {
  const stored = user?.preferences;
  if (!stored || typeof stored !== "object") return loadPreferences();
  return {
    ...DEFAULT_PREFERENCES,
    ...stored,
    cuisines: Array.isArray(stored.cuisines) ? stored.cuisines : [],
    diet: Array.isArray(stored.diet) ? stored.diet : [],
    budget: Array.isArray(stored.budget) ? stored.budget : [],
    interests: Array.isArray(stored.interests) ? stored.interests : [],
    stayTypes: Array.isArray(stored.stayTypes) ? stored.stayTypes : [],
    accessibility: Array.isArray(stored.accessibility) ? stored.accessibility : [],
    transport: Array.isArray(stored.transport) ? stored.transport : [],
  };
}

/** Shape used by the itinerary engine / Food & Cafés filter chips. */
export function toFoodPreferences(preferences) {
  return {
    cuisine: preferences?.cuisines || [],
    diet: preferences?.diet || [],
    budget: preferences?.budget || [],
    atmosphere: [],
    foodType: [],
  };
}

export function preferenceCount(preferences) {
  if (!preferences) return 0;
  return (
    (preferences.cuisines?.length || 0) +
    (preferences.diet?.length || 0) +
    (preferences.budget?.length || 0) +
    (preferences.interests?.length || 0) +
    (preferences.stayTypes?.length || 0) +
    (preferences.accessibility?.length || 0) +
    (preferences.transport?.length || 0)
  );
}

export function toggleInList(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}
