/** Runs the API and Vite together for local development. */
import { spawn } from "node:child_process";

const procs = [
  spawn("node", ["--env-file-if-exists=.env", "server/index.js"], {
    stdio: "inherit",
    env: process.env,
  }),
  spawn("npx", ["vite", "--host", "127.0.0.1", "--port", "5173"], {
    stdio: "inherit",
    env: process.env,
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
