# Direct RTMP / RTMPS output

Disabled by default. The existing browser output remains available independently.

## Administrator-managed single destination

Set `DIRECT_OUTPUT_ENABLED=true` and `DIRECT_OUTPUT_ADMIN_MANAGED=true` on the web
service to let an administrator save one RTMP/RTMPS destination directly in
Broadcast → RTMP / RTMPS. This explicitly delegates destination approval to the
administrator instead of requiring `DIRECT_OUTPUT_ALLOWED_HOST` changes on the host.
Only administrators may configure the URL and stream key; operators may still
start and stop the saved destination. Keys remain encrypted and excluded from status
responses. Saving does not start a stream, and the encoder must be stopped before
changing destinations.

Without `DIRECT_OUTPUT_ADMIN_MANAGED=true`, the existing exact-host allowlist still
applies. The worker requires `DIRECT_OUTPUT_ENABLED=true`, a matching private
`ENCODER_CONTROL_TOKEN`, and its loopback `ENCODER_APP_URL`. Enabling its service
keeps it waiting until an operator explicitly starts the configured output.

A separate Node worker opens the existing `/output/live` renderer in Chromium on its own Xvfb display and PulseAudio sink. FFmpeg captures the entire screen and sink, including video, audio, slides and advertisements. It does not implement another scheduler. See the official [FFmpeg capture devices](https://www.ffmpeg.org/ffmpeg-devices.html).

## Configure and accept on a private receiver

Apply pending D1 migrations, including `0003_tomorrow_rehearsal.sql` (the atomic assertion table) and `0004_direct_output.sql`. Set `DIRECT_OUTPUT_ENABLED=true` on the web service and encoder and a new private `ENCODER_CONTROL_TOKEN` on both. Choose administrator-managed destinations as described above, or set `DIRECT_OUTPUT_ALLOWED_HOST` on the web service for exact-host restriction. Configure the single RTMP or RTMPS endpoint and stream key in Output as an administrator. The destination is encrypted using the existing server encryption key; status and audit responses exclude it.

Install Node, Chromium, FFmpeg with x11grab/PulseAudio, Xvfb and PulseAudio on the encoder host. Copy the repository and install its pinned dependencies. Adapt `deploy/systemd/broadcast-planner-encoder.service` to the dedicated worker account/path. Store worker environment in a mode-0600 file, including `ENCODER_APP_URL` (loopback), the control token, and the private rehearsal gate token when applicable. Start the worker service; only an operator's Start command permits streaming. Never point this rehearsal at a real channel.

Use a dedicated OS account: FFmpeg's destination is necessarily present in its process arguments, although neither worker logs nor web responses include it. Grant no unrelated users access to that account's processes or environment.

## Verification

Policy tests cover complete-screen/audio capture arguments, bounded progressive retry, stopped/disabled behavior, approved-host enforcement and worker authentication. On 2026-12-02, an isolated loopback RTMP receiver decoded a complete 1280×720 text plate and non-silent audio (peak −22.1 dB). The first frame was inspected: no browser chrome or loading screen. The test observed retry after receiver shutdown and an operator stop during retry. A regression check rejects a black first frame. Kiosk startup now waits for resolved output and validates its viewport; text/image layers sit above the video background.

RTMPS reception with TLS, sustained block transitions at the receiver, successful reconnection to a returning receiver, and a full 24-hour run remain acceptance gates. Browser video failure/recovery and next-block playback were checked separately in Chromium; that does not certify the receiver for 24-hour operation.

Before acceptance, use an approved private receiver and record its identity, video/audio and slide evidence, a normal block transition without session loss, then disconnect/reconnect the receiver and observe progressive retries. Stop from Output during an outage and verify no further attempts. Kill the encoder and verify the independent browser output continues.

## Stop or revert

Stop from Output, then stop `broadcast-planner-encoder.service`. Set `DIRECT_OUTPUT_ENABLED=false` on both services. No worker is installed or enabled by the default web deployment. The additive table may remain when rolling back the web release; browser output needs no encoder.

## Current operator workflow

Open Broadcast → RTMP / RTMPS. As an administrator, save a server URL and stream key, then start or stop
with explicit confirmation. RTMPS is preferred; RTMP is supported for destinations
that require it. `DIRECT_OUTPUT_ALLOWED_HOST` limits the destination hostname when
administrator-managed mode is disabled.
The existing single-row table and API actions remain compatible; no migration is
required for RTMP support. The encoder profile is 720p25, H.264 2.5 Mbps, two-second
keyframes and AAC stereo 128 kbps. TLS verification applies only to RTMPS.

For a user-service installation, set `BROADCAST_ENCODER_ROOT` to the application
checkout and `BROADCAST_ENCODER_ENV` to a private environment file, then run
`bash scripts/install_encoder.sh`. It installs but does not start the service.
Use `systemctl --user start broadcast-planner-encoder` only on the prepared host.
The worker requires a loopback application URL; use a local application or an
authenticated local tunnel when the encoder host is separate.

See [linear channel acceptance](linear-channel-acceptance.md) for receiver and
24-hour release gates. No public stream is started by the installer or test suite.
