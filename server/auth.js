/**
 * Sessions.
 *
 * Primary mode is Firebase Authentication: the SPA sends the current ID token
 * as `Authorization: Bearer <token>` and the server verifies it with the Admin
 * SDK. No session secret is involved, and the browser holds the session.
 *
 * A signed, HttpOnly cookie remains only for the offline demo (AUTH_MODE=local)
 * so the app still runs with no Firebase project.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "./env.js";
import { firebaseStatus, verifyIdToken } from "./lib/firebase.js";

const COOKIE = "yatrao_session";
const MAX_AGE = 60 * 60 * 24 * 30;

const b64 = (s) => Buffer.from(s).toString("base64url");
const unb64 = (s) => Buffer.from(s, "base64url").toString("utf8");

function sign(payload) {
  const body = b64(JSON.stringify(payload));
  const mac = createHmac("sha256", env.sessionSecret).update(body).digest("base64url");
  return `${body}.${mac}`;
}

function verify(token) {
  if (!token || !token.includes(".")) return null;
  const [body, mac] = token.split(".");
  const expected = createHmac("sha256", env.sessionSecret).update(body).digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(unb64(body));
    if (payload.exp && payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function setSessionCookie(res, userId) {
  const token = sign({ sub: userId, exp: Date.now() + MAX_AGE * 1000 });
  res.setHeader(
    "set-cookie",
    `${COOKIE}=${token}; Max-Age=${MAX_AGE}; Path=/; HttpOnly; SameSite=Lax${
      env.nodeEnv === "production" ? "; Secure" : ""
    }`,
  );
}

export function clearSessionCookie(res) {
  res.setHeader("set-cookie", `${COOKIE}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax`);
}

const displayNameFor = (email, name) =>
  (name || "").trim() ||
  (email ? email.split("@")[0] : "") ||
  "Traveller";

/**
 * Resolve the caller. Firebase ID tokens win; the demo cookie is only consulted
 * when no bearer token is present.
 */
export async function currentUser(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    const decoded = await verifyIdToken(header.slice(7));
    if (!decoded) return null;
    return {
      id: decoded.uid,
      email: decoded.email || null,
      display_name: displayNameFor(decoded.email, decoded.name),
      email_verified: Boolean(decoded.email_verified),
      since: decoded.auth_time ? new Date(decoded.auth_time * 1000).toISOString() : null,
    };
  }

  if (env.authMode !== "local") return null;
  const payload = verify(parseCookies(req)[COOKIE]);
  if (!payload?.sub) return null;
  return {
    id: payload.sub,
    email: payload.email || null,
    display_name: payload.name || displayNameFor(payload.email),
    since: null,
  };
}

export async function createLocalSession({ email, name }) {
  const clean = String(email || "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(clean)) {
    const err = new Error("A valid email address is required");
    err.status = 400;
    err.code = "invalid_email";
    throw err;
  }
  const user = {
    id: `local:${clean}`,
    email: clean,
    name: displayNameFor(clean, name),
    since: new Date().toISOString(),
  };
  return { user };
}

export const sessionCookieName = COOKIE;
export const authConfig = () => ({
  mode: env.authMode,
  projectId: env.firebaseProjectId || null,
  adminConfigured: firebaseStatus().configured,
  storageBucket: env.firebaseStorageBucket || null,
});

export { sign };
