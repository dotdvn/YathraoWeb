/** Thin localStorage wrapper for the signed-out draft; signed-in data lives in Firestore. */

const PREFIX = "yatrao:";

export function readStore(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeStore(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeStore(key) {
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    /* storage unavailable — state stays in memory for this session */
  }
}
