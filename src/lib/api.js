/**
 * Thin client for /api.
 *
 * The SPA signs in with Firebase Auth; the current ID token is sent as
 * `Authorization: Bearer <token>` so the server can verify it. Cookie
 * credentials stay for the local demo session used when Firebase is absent.
 */
import { currentIdToken } from "./firebase";

const BASE = "/api";

export class ApiError extends Error {
  constructor(message, info = {}) {
    super(message);
    this.name = "ApiError";
    this.status = info.status || 0;
    this.code = info.code || "error";
    this.provider = info.provider || null;
    this.retryable = Boolean(info.retryable);
    this.details = info.details || [];
    this.setup = info.setup || null;
  }
}

function qs(params) {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, Array.isArray(value) ? value.join(",") : String(value));
  }
  const out = search.toString();
  return out ? `?${out}` : "";
}

async function authHeaders() {
  const token = await currentIdToken();
  if (token) return { authorization: `Bearer ${token}` };
  return {};
}

export async function api(path, { method = "GET", body, params, signal } = {}) {
  let headers = await authHeaders();
  if (body) headers["content-type"] = "application/json";

  let res;
  try {
    res = await fetch(`${BASE}${path}${qs(params)}`, {
      method,
      credentials: "include",
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw new ApiError(
      "The Yathrao server is not reachable. Is `npm run api` running?",
      { code: "offline" },
    );
  }

  const text = await res.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }

  if (!res.ok) {
    throw new ApiError(data?.message || `Request failed (${res.status})`, {
      status: res.status,
      code: data?.error || "error",
      provider: data?.provider,
      retryable: data?.retryable,
      details: data?.details,
      setup: data?.setup,
    });
  }
  return data;
}

export const apiGet = (path, params, signal) => api(path, { params, signal });
export const apiPost = (path, body) => api(path, { method: "POST", body });
export const apiPut = (path, body) => api(path, { method: "PUT", body });
export const apiPatch = (path, body) => api(path, { method: "PATCH", body });
export const apiDelete = (path) => api(path, { method: "DELETE" });

/** Rupees from a minor-unit integer, keeping paise when present. */
export const fromMinor = (minor) =>
  minor === null || minor === undefined ? null : Math.round(minor) / 100;

export const toMinor = (rupees) => Math.round(Number(rupees || 0) * 100);

export const rupees = (value) =>
  value === null || value === undefined
    ? "—"
    : `₹${Math.round(Number(value)).toLocaleString("en-IN")}`;
