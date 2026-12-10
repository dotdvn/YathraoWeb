/** Runs the API and Vite together for local development. */
import { spawn } from "node:child_process";

// The Vite proxy always talks to this port, so the API must use it too. A stray
// PORT value in the shell (for example PORT=0) must not move the API away from it.
const API_PORT = process.env.API_PORT || "8787";
const API_TARGET = `http://127.0.0.1:${API_PORT}`;

const procs = [
  spawn("node", ["--env-file-if-exists=.env", "server/index.js"], {
    stdio: "inherit",
    env: { ...process.env, PORT: API_PORT },
  }),
  spawn("npx", ["vite", "--host", "127.0.0.1", "--port", "5173"], {
    stdio: "inherit",
    env: { ...process.env, API_PROXY_TARGET: API_TARGET },
  }),
];

const stop = (signal) => {
  for (const p of procs) p.kill(signal);
};
process.on("SIGINT", () => stop("SIGINT"));
process.on("SIGTERM", () => stop("SIGTERM"));
for (const p of procs) {
  p.on("exit", (code) => {
    if (code && code !== 0) {
      stop("SIGTERM");
      process.exitCode = code;
    }
  });
}
