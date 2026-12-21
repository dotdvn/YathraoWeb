export default async function handler(req, res) {
  try {
    const { createApp } = await import("../server/app.js");
    const app = createApp();
    return app(req, res);
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json");
    res.end(
      JSON.stringify({
        error: "boot_failed",
        message: String((err && err.message) || err),
        code: err && err.code,
        node: process.version,
        stack: String((err && err.stack) || "")
          .split("\n")
          .slice(0, 4),
      }),
    );
  }
}
