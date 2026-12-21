/**
 * Vercel serverless entry. Every /api/* request reaches this function; the
 * Express app (shared with the Node server) handles routing, validation and
 * provider calls. Static files and SPA routes are served by Vercel itself.
 */
import { createApp } from "../server/app.js";

const app = createApp();

export default function handler(req, res) {
  return app(req, res);
}
