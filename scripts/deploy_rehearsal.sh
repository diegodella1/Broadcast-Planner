#!/usr/bin/env bash
set -euo pipefail
export BROADCAST_PLANNER_DEPLOY_ROOT=/home/diego/.local/share/broadcast-planner-rehearsal
export BROADCAST_PLANNER_SERVICE_NAME=broadcast-planner-rehearsal.service
export BROADCAST_PLANNER_LOCAL_BASE_URL=http://127.0.0.1:3496
exec bash "$(dirname "$0")/deploy_local_tunnel.sh" "${@:-deploy}"
