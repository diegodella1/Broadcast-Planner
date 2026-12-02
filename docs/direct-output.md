# Optional direct RTMPS output

Disabled by default. The existing browser output remains available independently.

A separate Node worker opens the existing `/output/live` renderer in Chromium on its own Xvfb display and PulseAudio sink. FFmpeg captures the entire screen and sink, including video, audio, slides and advertisements. It does not implement another scheduler. See the official [FFmpeg capture devices](https://www.ffmpeg.org/ffmpeg-devices.html).

## Enable only on an approved rehearsal receiver

Apply `0004_direct_output.sql`. Set `DIRECT_OUTPUT_ENABLED=true` on the rehearsal web service and encoder, a new private `ENCODER_CONTROL_TOKEN` on both, and `DIRECT_OUTPUT_ALLOWED_HOST` on the web service. Configure the single RTMPS endpoint and stream key in Output as an operator. The destination is encrypted using the existing server encryption key; status and audit responses exclude it.

Install Node, Chromium, FFmpeg with x11grab/PulseAudio, Xvfb and PulseAudio on the encoder host. Copy the repository and install its pinned dependencies. Adapt `deploy/systemd/broadcast-planner-encoder.service` to the dedicated worker account/path. Store worker environment in a mode-0600 file, including `ENCODER_APP_URL` (loopback), the control token, and the private rehearsal gate token when applicable. Start the worker service; only an operator's Start command permits streaming. Never point this rehearsal at a real channel.

Use a dedicated OS account: FFmpeg's destination is necessarily present in its process arguments, although neither worker logs nor web responses include it. Grant no unrelated users access to that account's processes or environment.

## Verification

Policy tests cover complete-screen/audio capture arguments, bounded progressive retry, stopped/disabled behavior, approved-host enforcement and worker authentication. No RTMPS receiver is configured or authorized yet; receiver image/audio/slides, uninterrupted block transitions and recovery after a controlled outage remain unverified.

Before acceptance, use an approved private receiver and record its identity, video/audio and slide evidence, a normal block transition without session loss, then disconnect/reconnect the receiver and observe progressive retries. Stop from Output during an outage and verify no further attempts. Kill the encoder and verify the independent browser output continues.

## Stop or revert

Stop from Output, then stop `broadcast-planner-encoder.service`. Set `DIRECT_OUTPUT_ENABLED=false` on both services. No worker is installed or enabled by the default web deployment. The additive table may remain when rolling back the web release; browser output needs no encoder.
