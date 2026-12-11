module.exports = {
  apps: [
    {
      name: "yathrao",
      script: "server/index.js",
      // Fork mode is needed: pm2 cluster mode drops node_args and the API then
      // never reads .env. Keep this at one instance.
      exec_mode: "fork",
      node_args: "--env-file-if-exists=.env",
      env: { NODE_ENV: "production" },
      instances: 1,
      autorestart: true,
      max_memory_restart: "512M",
    },
  ],
};
