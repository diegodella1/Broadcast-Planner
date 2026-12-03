#!/usr/bin/env bash
set -euo pipefail

# Installs a user service without starting a transmission. Environment stays private.
encoder_root="${BROADCAST_ENCODER_ROOT:?Set BROADCAST_ENCODER_ROOT to the installed application checkout}"
encoder_env="${BROADCAST_ENCODER_ENV:?Set BROADCAST_ENCODER_ENV to a private encoder environment file}"
[[ "$encoder_root" = /* && "$encoder_env" = /* ]] || { echo 'Use absolute paths'; exit 1; }
[[ -f "$encoder_root/scripts/direct-output-worker.mjs" && -f "$encoder_env" ]] || { echo 'Worker or environment file missing'; exit 1; }
for dependency in node chromium ffmpeg Xvfb pulseaudio pactl; do
    command -v "$dependency" >/dev/null || { echo "Missing dependency: $dependency"; exit 1; }
done
chmod 600 "$encoder_env"
unit_dir="${XDG_CONFIG_HOME:-$HOME/.config}/systemd/user"
mkdir -p "$unit_dir"
cat > "$unit_dir/broadcast-planner-encoder.service" <<EOF
[Unit]
Description=Broadcast Planner full-browser RTMP/RTMPS encoder
After=network-online.target

[Service]
Type=simple
WorkingDirectory=$encoder_root
EnvironmentFile=$encoder_env
ExecStart=$(command -v node) scripts/direct-output-worker.mjs
Restart=on-failure
RestartSec=5
KillMode=control-group
TimeoutStopSec=30
UMask=0077
NoNewPrivileges=true

[Install]
WantedBy=default.target
EOF
XDG_RUNTIME_DIR="${XDG_RUNTIME_DIR:-/run/user/$(id -u)}" \
    systemd-analyze --user verify "$unit_dir/broadcast-planner-encoder.service"
systemctl --user daemon-reload
echo 'Encoder service installed, not started. Configure the private receiver before enabling it.'
