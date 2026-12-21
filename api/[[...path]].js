import { createApp } from "../server/app.js";

let app = null;
let bootError = null;
try {
  app = createApp();
} catch (err) {
  bootError = err;
  console.error("[api] boot failed", err);
}

export default function handler(req, res) {
  if (bootError) {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        error: "boot_failed",
        message: String((bootError && bootError.message) || bootError),
        stack: String((bootError && bootError.stack) || "").split("\n").slice(0, 6),
      }),
    );
    return;
  }
  try {
    app(req, res);
  } catch (err) {
    console.error("[api] handler failed", err);
    res.statusCode = 500;
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        error: "handler_failed",
        message: String((err && err.message) || err),
        stack: String((err && err.stack) || "").split("\n").slice(0, 6),
      }),
    );
  }
}
