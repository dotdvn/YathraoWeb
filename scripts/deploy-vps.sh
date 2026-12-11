#!/usr/bin/env bash
# Trigger a deploy on the VPS. The real deploy logic lives on the server in
# /opt/yathrao/deploy.sh so manual deploys and the GitHub Actions runner use
# the same code path.
set -euo pipefail

HOST="${YATHRAO_HOST:-dotdvn@hackclub.app}"
SSH_OPTS=(-o BatchMode=yes)
if [ -n "${YATHRAO_KEY:-}" ]; then
  SSH_OPTS+=(-o IdentityAgent=none -o IdentitiesOnly=yes -i "$YATHRAO_KEY")
fi

ssh "${SSH_OPTS[@]}" "$HOST" "bash /opt/yathrao/deploy.sh"
