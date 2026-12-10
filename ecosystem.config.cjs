module.exports = {
  apps: [
    {
      name: "yathrao",
      script: "server/index.js",
      node_args: "--env-file-if-exists=.env",
      env: { NODE_ENV: "production" },
      instances: 1,
      autorestart: true,
      max_memory_restart: "512M",
    },
  ],
};