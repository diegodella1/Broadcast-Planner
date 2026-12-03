<div align="center">

<img src="docs/images/readme-banner.svg" alt="Broadcast Planner — One channel. A clearer control room." width="100%" />

# Broadcast Planner

**Plan the broadcast day. Know what plays next. Keep control of the signal.**

A web control room for small teams running a single linear channel.<br />
Recorded programs, live windows, ad breaks, slides and music — one daily rundown.

[![CI](https://github.com/diegodella1/Broadcast-Planner/actions/workflows/ci.yml/badge.svg)](https://github.com/diegodella1/Broadcast-Planner/actions/workflows/ci.yml)
![Next.js](https://img.shields.io/badge/Next.js-15-161b22?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-161b22?logo=react&logoColor=61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-161b22?logo=typescript&logoColor=38bdf8)
![OBS and vMix](https://img.shields.io/badge/Browser_output-OBS_%2F_vMix-161b22?logo=obsstudio&logoColor=white)

[**Open the application ↗**](https://broadcast-planner.diegodella.ar) · [Operator manual](https://broadcast-planner.diegodella.ar/manual) · [Local setup](#run-locally) · [Documentation](#documentation)

</div>

---

## Your broadcast day, in one place

Stop juggling a media folder, a separate rundown and a browser output with no shared context. Broadcast Planner connects the library, schedule and playout so an operator can answer three questions: **what is playing, what comes next, and what needs attention?**

Built for independent newsrooms, thematic channels, event coverage and institutional teams with their own content.

| Prepare                                             | Program                                           | Broadcast                                                  |
| --------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------- |
| Upload media, inspect metadata and preview content. | Arrange timed blocks, ad breaks and live windows. | Open browser output, verify reception and monitor the day. |
| Build slides, guest plates and music beds.          | Review gaps, overlaps and tomorrow's coverage.    | Use fallback, manual interventions and a daily runbook.    |

> **Operating model:** one channel, supervised by an operator. Plan around the clock, prepare both sides of midnight and verify picture **and** sound at the receiver. Scheduling tools and player recovery do not guarantee unattended 24/7 operation.

## A simpler control room

The deployed interface organizes daily work into four destinations:

| Workspace       | What you do there                                                                          |
| --------------- | ------------------------------------------------------------------------------------------ |
| **Home**        | Follow readiness checks: content, schedule, fallback and receiver confirmation.            |
| **Content**     | Work with videos, plates, guests and music; send content into the selected day.            |
| **Programming** | Move between the calendar and daily rundown, resolve issues and prepare tomorrow.          |
| **Broadcast**   | Choose OBS/vMix or optional direct output, check the signal and access live interventions. |

Diagnostics, runbooks, audit history and settings remain under **Administration**. Core navigation and workflows support English and Spanish; some technical controls still use English.

<details>
<summary><strong>See a real scheduling rehearsal</strong></summary>

![Prepare Tomorrow preview showing existing commitments and proposed gap fillers](docs/evidence/dubai-2026-12-02/run-1-proposal.png)

_Isolated demonstration with synthetic content. This historical capture shows the earlier navigation; the deployed workspace names are listed above._

</details>

> **Source and deployment:** `main` includes the simplified workspaces, player recovery checks and administrator-managed direct destination. Fresh installations keep direct output disabled until the separate encoder and its private configuration are installed.

## What you can build

### 🎬 A library ready for airtime

Upload files or register compatible public URLs. Inspect duration and playback readiness, preview assets, and reuse them across programs, ads, promos and reruns.

MP4 and HLS playback sit alongside images, slide loops, guest plates and background music. Data-driven weather and market slides depend on configured providers. Library controls protect referenced assets from deletion.

### 📅 A schedule with editorial control

Build the day from timed blocks. Check gaps and conflicts before activation, preview individual blocks and keep fixed commitments visible.

**Prepare Tomorrow** proposes eligible media for uncovered time while preserving existing blocks. The operator reviews additions; the server rechecks availability, overlaps and concurrent edits before applying them with an audit record.

Optional AI can rank eligible candidates and explain proposals. It defaults to **off** and cannot edit schedules, activate a day or control output.

### 📺 One renderer, two output paths

```mermaid
flowchart LR
    Library["Content library"] --> Schedule["Daily rundown"]
    Schedule --> Player["Browser playout"]
    Backup["Fallback and continuity"] --> Player
    Player --> Capture["OBS / vMix"]
    Player --> Worker["Optional encoder worker"]
    Capture --> Destination["Your broadcast destination"]
    Worker --> Direct["One approved RTMP / RTMPS destination"]
```

|                  | Browser capture                               | Optional direct output                                              |
| ---------------- | --------------------------------------------- | ------------------------------------------------------------------- |
| **Signal**       | Capture `/output/live` in OBS/vMix.           | Capture the same full browser picture and audio.                    |
| **Setup**        | Open output, enable audio and verify capture. | Dedicated Chromium, Xvfb, PulseAudio and FFmpeg worker.             |
| **Control**      | Your capture and streaming setup.             | Admin-saved destination; operator start/stop; encrypted stream key. |
| **Availability** | Independent of the encoder worker.            | Disabled by default; install and accept privately before use.       |

The deployed direct encoder supports one RTMP or RTMPS destination, with a 720p25 H.264/AAC profile. SRT, multiple channels and simultaneous destinations are outside this version.

**Hosted setup — December 3, 2026:** direct output is enabled with its encoder service running in standby. An administrator can open **Broadcast → RTMP / RTMPS**, enter one server URL and stream key, and save the destination. Saving does not start transmission. Use **Start direct output** or **Stop direct output** to control it; stop before changing the destination. No destination is preconfigured, so reception must be verified after your setup. See the [administrator-managed setup](docs/direct-output.md#administrator-managed-single-destination).

### 🛟 Continuity with visible responsibility

The deployed player handles failed or stalled video with configured fallback, skips failed backups and can show an emergency slate. It attempts to return to valid scheduled playback. Monitor current/next content, intervene manually when needed and record incidents for the next shift.

A per-day receiver confirmation records an operator's picture-and-sound check. An active schedule or connected encoder alone is not proof of a received signal.

### 💬 Optional operations assistant

Independent Telegram and Slack adapters answer read-only questions about current output, tomorrow's gaps and ad commitments. Configure private destinations and user allowlists in Settings.

Approvals, schedule edits and broadcast controls stay in the authenticated panel. Messaging defaults to **off**; provider credentials and a separately configured worker are required.

## Run locally

Use **Node.js 22.22.1+ on the 22.x line**, npm and FFmpeg with `ffprobe` available in `PATH`. Browser playback also depends on supported media codecs.

```bash
git clone https://github.com/diegodella1/Broadcast-Planner.git broadcastplanner
cd broadcastplanner
npm ci
cp .env.example .env
```

Set your own secrets and local origins in `.env`:

| Variable                   | Local configuration                                        |
| -------------------------- | ---------------------------------------------------------- |
| `APP_ENCRYPTION_KEY`       | A base64-encoded 32-byte key for stored credentials.       |
| `ADMIN_BOOTSTRAP_TOKEN`    | A separate random token for initial/recovery admin access. |
| `OUTPUT_CAPTURE_TOKEN`     | Another random token to protect browser output.            |
| `APP_BASE_URL`             | `http://localhost:3450`                                    |
| `NEXT_PUBLIC_APP_BASE_URL` | `http://localhost:3450`; set before building.              |

Generate a fresh value **separately for each secret**:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Initialize local storage and start the app:

```bash
npx wrangler d1 migrations apply broadcast-planner-db --local
npm run dev
```

Open **[localhost:3450/admin/login](http://localhost:3450/admin/login)**. A fresh database needs your media, a broadcast day and fallback content.

Local mode uses D1/R2/KV bindings from [`wrangler.jsonc`](wrangler.jsonc); migrations live in [`drizzle/`](drizzle/). Provision your own resources and replace account/resource identifiers before using remote Cloudflare bindings. Historical Supabase files are migration material, not the required backend.

**Time zone matters:** the base playout zone is `America/Los_Angeles` in [`lib/helpers/time.ts`](lib/helpers/time.ts). Review it for your channel and test midnight and daylight-saving transitions.

## Before your first broadcast

1. Upload and preview playable media; configure a tested fallback.
2. Prepare the correct date, resolve conflicts and cover the next day.
3. Open browser output and enable audio when prompted.
4. Verify picture and sound in OBS/vMix or an approved private receiver.
5. Complete preflight checks, activate the intended day and keep an operator available.

**Verification snapshot — December 2, 2026:** application checks and production smoke checks passed. An isolated eight-second RTMP recording decoded a visible 1280×720 plate and non-silent audio; retry after disconnection and operator stop were also checked. **RTMPS/TLS reception, successful reconnection, sustained receiver transitions and a full 24-hour soak remain pending.** No public transmission was started during those checks.

## Under the hood

| Layer                          | Technology                                                    |
| ------------------------------ | ------------------------------------------------------------- |
| App and API                    | Next.js 15 · React 19 · TypeScript                            |
| Interface                      | Tailwind CSS · operator workspaces · English/Spanish catalogs |
| Schedule and operational state | Drizzle ORM · Cloudflare D1                                   |
| Media and cache                | Cloudflare R2 · KV                                            |
| Playback and inspection        | hls.js · FFmpeg / ffprobe                                     |
| Verification                   | Vitest · Playwright · HTTP and operational smoke checks       |
| Active hosting                 | Standalone Next.js · systemd · Cloudflare Tunnel              |

The active installation uses persistent local D1/R2/KV bindings through Wrangler. The admin console and broadcast surface are separate: menus and operator dialogs stay out of the output.

<details>
<summary><strong>Developer checks</strong></summary>

```bash
npm run typecheck
npm run lint
npm run format:check
npm run i18n:check
npm test -- --coverage --run
npm run build
npm audit --omit=dev --audit-level=high
```

`npm run e2e` runs Playwright. `npm run smoke:http` exercises HTTP checks; `npm run smoke:prod` requires the appropriate deployment configuration. Use an isolated installation for tests that write data.

</details>

<details>
<summary><strong>Deploy, restore and maintain</strong></summary>

The standalone deployment builds a release, checks its packaged runtime, switches the `current` symlink and runs local/public health checks. Failed activation attempts restore a valid previous release when available.

The scripts contain installation-specific paths. Adapt the host, service user, environment and bindings before using them elsewhere.

```bash
bash scripts/install_release_units.sh
bash scripts/deploy_local_tunnel.sh deploy

# Restore the previous application release
bash scripts/deploy_local_tunnel.sh rollback
```

Releases live under `~/.local/share/broadcast-planner/releases`; persistent bindings live under `~/.local/share/broadcast-planner/wrangler-state`. Back up data, media and configuration separately. Application rollback does not reverse database changes.

OpenNext/Workers commands also exist, but require separately provisioned resources and preview validation. Node.js media inspection and `ffprobe` mean feature parity must be checked.

</details>

## Documentation

| Guide                                                             | Start here when…                                        |
| ----------------------------------------------------------------- | ------------------------------------------------------- |
| [Operator manual](https://broadcast-planner.diegodella.ar/manual) | You are learning the daily workflow.                    |
| [Library actions](docs/library-actions.md)                        | You need to edit, classify or safely remove media.      |
| [Direct output](docs/direct-output.md)                            | You are preparing an encoder and private receiver.      |
| [Operations assistant](docs/operations-assistant.md)              | You are configuring Telegram or Slack.                  |
| [Private rehearsal](docs/dubai-rehearsal.md)                      | You need an isolated demonstration and reset procedure. |
| [Recorded verification](docs/optional-verification.md)            | You want historical test evidence and acceptance notes. |
| [Backup and restore](docs/backup-restore.md)                      | You are planning recovery for data and media.           |

Source guides follow the checked-in implementation; historical rehearsal reports retain their original dates and deployment context.

---

<div align="center">

**Build the day. Check the signal. Own the broadcast.**

[Open Broadcast Planner](https://broadcast-planner.diegodella.ar) · [Read the manual](https://broadcast-planner.diegodella.ar/manual) · [Report a bug](https://github.com/diegodella1/Broadcast-Planner/issues)

</div>

When reporting a bug, include the route, broadcast date/time zone, expected behavior and reproduction steps. Keep credentials, stream keys and private media out of public issues.
