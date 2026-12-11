#!/usr/bin/env bash
# Deploy the current origin/master to the VPS.
#
# The server keeps its own .env with the API keys. That file is untracked and
# this script never copies a template over it. It also makes a backup before
# every deploy and stops if .env is missing, so keys cannot be lost silently.
set -euo pipefail

HOST="${YATHRAO_HOST:-dotdvn@hackclub.app}"
APP_DIR="${YATHRAO_DIR:-/opt/yathrao/app}"
# Use the ssh agent by default. Set YATHRAO_KEY to use a key file instead.
SSH_OPTS=(-o BatchMode=yes)
if [ -n "${YATHRAO_KEY:-}" ]; then
  SSH_OPTS+=(-o IdentityAgent=none -o IdentitiesOnly=yes -i "$YATHRAO_KEY")
fi

ssh "${SSH_OPTS[@]}" "$HOST" "bash -s" <<REMOTE
set -euo pipefail
cd "$APP_DIR"

if [ ! -f .env ]; then
  echo "ERROR: $APP_DIR/.env is missing. Copy it back from /opt/yathrao/env-backup before deploying." >&2
  exit 1
fi

# Keep one known-good copy of the live keys outside the repo.
mkdir -p /opt/yathrao/env-backups
cp -a .env "/opt/yathrao/env-backups/.env.\$(date +%Y%m%d-%H%M%S)"
cp -a .env /opt/yathrao/env-backup.env

runuser -u yathrao -- git fetch origin master
runuser -u yathrao -- git reset --hard origin/master

if [ ! -f .env ]; then
  echo "ERROR: .env disappeared during deploy. Restoring the backup." >&2
  cp -a /opt/yathrao/env-backup.env .env
  chown yathrao:yathrao .env
  exit 1
fi

runuser -u yathrao -- npm ci --no-audit --no-fund
runuser -u yathrao -- npm run build
# Start from the ecosystem file so a mode change (fork) takes effect.
runuser -u yathrao -- pm2 delete yathrao >/dev/null 2>&1 || true
runuser -u yathrao -- pm2 start ecosystem.config.cjs
runuser -u yathrao -- pm2 save >/dev/null
sleep 3
curl -fsS http://127.0.0.1:8787/api/health >/dev/null
echo "Deployed \$(runuser -u yathrao -- git log -1 --oneline) and the API answers."
REMOTE
