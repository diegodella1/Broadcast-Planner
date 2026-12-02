<div align="center">

# Broadcast Planner

### One schedule. One signal. All day.

**Plan, verify, and operate a linear channel from a web-based broadcast control room.**

![24/7 scheduling](https://img.shields.io/badge/Scheduling-24%2F7-16a34a?style=for-the-badge)
![Browser playout](https://img.shields.io/badge/Playout-Browser-2563eb?style=for-the-badge)
![OBS / vMix](https://img.shields.io/badge/Capture-OBS%20%2F%20vMix-7c3aed?style=for-the-badge)

[Open application](https://broadcast-planner.diegodella.ar) · [Operator manual](https://broadcast-planner.diegodella.ar/manual) · [Report an issue](https://github.com/diegodella1/Broadcast-Planner/issues)

</div>

---

## What is it for?

A linear channel needs a clear answer at every moment of the day: **what is on air, when it ends, what comes next, and what to show if something goes wrong**.

Broadcast Planner brings that work into one place. Prepare content, build a schedule by date and time, combine recorded programs with live segments, insert ad breaks and promos, check for problems before airtime, and operate a browser-based video output.

The core use case is **maintaining a 24/7 channel schedule**: covering the broadcast day with editorial content, reruns, information slides, and continuity assets, with an operation that can be monitored and handed over between shifts.

> **Current status:** available for supervised operation. Scheduling and continuity tools help sustain a signal throughout the day; the current version requires preparing broadcast days, validating capture, and having an operator available to respond to incidents. It does not guarantee unattended broadcasting or automatic high availability.

## Built for

| Scenario                                    | How it helps                                                                                              |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **Digital news or current affairs channel** | Combines programs, live windows, reruns, information slides, and promos.                                  |
| **Thematic channel with its own catalog**   | Distributes recorded content across the day and covers quieter production hours with reruns and loops.    |
| **Small production team**                   | Centralizes the library, schedule, and output controls to reduce manual switching and uncertainty on air. |
| **Institutional or event channel**          | Schedules videos, announcements, and slides, with manual intervention when live coverage begins.          |
| **Multi-shift operation**                   | Keeps checklists, incident notes, and an action history so the next operator has context.                 |

## From content to broadcast

```mermaid
flowchart LR
    A["Prepare<br/>Videos · live feeds · slides · music"] --> B["Schedule<br/>Day · times · blocks · ad breaks"]
    B --> C["Verify<br/>Gaps · conflicts · media · fallback"]
    C --> D["Operate<br/>Output · monitor · live intervention"]
    D --> E["Browser playout"]
    E --> F["OBS / vMix"]
    F --> G["Encoder and broadcast destination"]
    H["Continuity assets"] --> E
```

**Broadcast Planner handles scheduling and browser playout.** OBS/vMix receives the video and audio; final encoding and distribution are configured in that broadcast chain.

## Tools to keep the schedule running

### 📅 Time-based scheduling

- **Daily rundown:** blocks with a start time, duration, and assigned content.
- **Programs, ad breaks, and promos:** organize the day around different types of content.
- **Reruns:** reuse library assets across multiple scheduled blocks.
- **Schedule validation:** identify gaps, overlaps, and readiness issues before going on air.
- **Loop Builder:** create slide sequences for scheduled blocks, a continuity carousel, or both.
- **Block preview:** review individual content before it reaches the broadcast.

### 🎬 Media library and presentation

- File uploads and media registration from compatible public URLs.
- Media duration, format, and metadata inspection, plus playback readiness checks.
- MP4 and HLS video playback, images, and slides.
- Guest, weather, market, and other data slides, depending on configured providers.
- Background music for visual sequences and continuity carousels.
- Scheduled graphic layers with per-block visibility controls.
- Optional **PREVIOUSLY RECORDED** on-screen indicator for recorded programs, positioned in any of the four corners.

### 🎛️ On-air control

- Monitoring of the current block, next block, and output state.
- Manual overrides to take the output with selected content or a live feed.
- Fallback assets for missing content and playback conditions handled by the player.
- Reload recovery: the output resolves the current block and attempts to resume video near the position dictated by the schedule.
- A runbook covering preflight checks, operational notes, incidents, and shutdown.
- Named operators, administrator and operator roles, sessions, and action auditing.

## Example: a full broadcast day

An illustrative day for a current affairs channel. Each time slot may contain several blocks; this is not an automatically installed template.

| Time        | Content                                     | Purpose                                                   |
| ----------- | ------------------------------------------- | --------------------------------------------------------- |
| 00:00–06:00 | Reruns, promos, and slides                  | Cover overnight hours with prepared content.              |
| 06:00–09:00 | News roundup, weather, and daily agenda     | Start the day with useful information.                    |
| 09:00–12:00 | Live program and ad breaks                  | Support the main editorial window.                        |
| 12:00–14:00 | Interviews and recorded content             | Alternate original productions and library assets.        |
| 14:00–18:00 | Thematic programs and updates               | Maintain variety within a defined schedule.               |
| 18:00–22:00 | Flagship program, specials, and promos      | Organize the main production window.                      |
| 22:00–24:00 | Daily recap, reruns, and transition content | Complete the day and prepare for the next broadcast date. |

**Continuity needs planning too.** Prepare the next day before midnight, check the time zone, keep backup assets ready, and test the day transition on the capture machine.

## Daily operations in three stages

### 1. Prepare

Use **Prepare** (`/admin/prepare`) to add videos, music, images, and slides. Check media duration, availability, and status. Choose fallback content that has already been tested through the output.

### 2. Schedule

Use **Program** (`/admin/program`) to create or open a broadcast day, add blocks, and fill the schedule. Use Loop Builder for visual sequences. Resolve schedule issues, configure fallback, and complete the preflight checklist.

### 3. Operate

Activate the day and open **Operate** (`/admin/operate`). From Output, launch **Live Browser Output**, click **Start Output** to enable audio, and verify video and sound in OBS/vMix. During the broadcast, watch the monitor and record interventions and incidents.

For a continuous channel, shift handoff includes reviewing the current block, upcoming content, next-day readiness, and outstanding issues. Completing a shift checklist does not mean shutting down a signal that must remain on air.

## Planning for 24/7 operation

| Situation                               | Behavior / operator action                                                                                                                 |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **No active block**                     | The scheduler looks for fallback content. Configure and test it; do not assume a gap will be filled with editorially appropriate material. |
| **Browser reload**                      | The output resolves the current block and its playback position again. You may need to click **Start Output** to restore audio.            |
| **A live segment runs long**            | An open live block can retain priority until marked as ended. The operator must manage the return to scheduled programming.                |
| **A remote URL expires or fails**       | Check the source, refresh it, or override the output. Remote media availability depends on its provider.                                   |
| **The broadcast date changes**          | Prepare and validate the next day; rehearse the date transition and continuity coverage.                                                   |
| **The capture machine or server fails** | Infrastructure recovery or an external redundant broadcast chain is required. Player fallback does not replace that redundancy.            |

The current base playout time zone is **`America/Los_Angeles`**, defined in [`lib/helpers/time.ts`](lib/helpers/time.ts). Review it when adapting the project to another channel, and test daylight saving time transitions as well.

## Architecture

```mermaid
flowchart TB
    Operator["Operator"] --> App["Next.js · Dashboard and API"]
    App --> DB["D1 · Schedule and operational state"]
    App --> Media["R2 · Media files"]
    App --> Cache["KV · Data cache"]
    App --> Providers["Data providers and video sources"]
    Player["Playout browser"] --> App
    Player --> Capture["OBS / vMix · Video and audio capture"]
```

| Layer             | Technology                                          |
| ----------------- | --------------------------------------------------- |
| Application       | Next.js 15, React 19, TypeScript                    |
| Interface         | Tailwind CSS, scheduling and operational components |
| Data              | Drizzle ORM + D1                                    |
| Media and cache   | R2 + KV                                             |
| HLS playback      | `hls.js`                                            |
| Media inspection  | `ffprobe` from FFmpeg                               |
| Verification      | Vitest, Playwright, and smoke test scripts          |
| Active deployment | Standalone Next.js + systemd + Cloudflare Tunnel    |

The active deployment uses persistent local D1/R2/KV bindings through Wrangler. Historical Supabase files remain as migration material; **they are not the required backend for a new installation of the current code**.

## Local setup

You need Node.js compatible with the installed versions of Next.js and Wrangler, npm, and `ffprobe` available in your `PATH`. Use a browser that supports your media formats to play the output.

```bash
git clone https://github.com/diegodella1/Broadcast-Planner.git broadcastplanner
cd broadcastplanner
npm ci
cp .env.example .env
```

Edit `.env` before starting. For local development, set both application origin variables to `http://localhost:3450`.

| Variable                                          | Purpose                                                       |
| ------------------------------------------------- | ------------------------------------------------------------- |
| `APP_ENCRYPTION_KEY`                              | Base64-encoded 32-byte key for encrypting stored credentials. |
| `ADMIN_BOOTSTRAP_TOKEN`                           | Initial or recovery administrator access. Set your own value. |
| `OUTPUT_CAPTURE_TOKEN`                            | Output protection; configure it for production.               |
| `APP_BASE_URL`                                    | Application origin used by the server.                        |
| `NEXT_PUBLIC_APP_BASE_URL`                        | Public origin; must be set before building.                   |
| `ALERT_WEBHOOK_URL`                               | Optional destination for operational alerts.                  |
| `DATA_PROVIDER_API_URL` / `DATA_PROVIDER_API_KEY` | Optional provider for data slides.                            |

Generate separate random values for the encryption key and each token:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Initialize the local D1 schema and start the application:

```bash
npx wrangler d1 migrations apply broadcast-planner-db --local
npm run dev
```

Open **[localhost:3450/admin/login](http://localhost:3450/admin/login)**. Local mode uses the bindings in [`wrangler.jsonc`](wrangler.jsonc). For remote resources, configure your own account, D1 database, R2 bucket, and KV namespace. Review the environment configuration before deploying against any included resource identifiers.

Current migrations live in [`drizzle/`](drizzle/). A fresh database needs media, a schedule, and fallback configuration before you can broadcast.

## Control room map

<details>
<summary><strong>View main routes</strong></summary>

| Route                       | Purpose                                    |
| --------------------------- | ------------------------------------------ |
| `/admin/prepare`            | Content and visual asset preparation.      |
| `/admin/program`            | Scheduling, loops, and continuity.         |
| `/admin/operate`            | Live operations and monitoring.            |
| `/admin/calendar`           | Broadcast day calendar.                    |
| `/admin/schedule/[date]`    | Detailed daily rundown.                    |
| `/admin/assets`             | Media library.                             |
| `/admin/guests`             | Guests and associated slides.              |
| `/admin/slides`             | Slide library.                             |
| `/admin/music`              | Background music.                          |
| `/admin/output`             | Output control and monitoring.             |
| `/admin/health`             | Operational diagnostics and Go Live Drill. |
| `/admin/runbook/[date]`     | Daily checklist and notes.                 |
| `/admin/audit`              | Action history.                            |
| `/output/live`              | Playout output for capture.                |
| `/output/preview/[blockId]` | Individual block preview.                  |
| `/api/health`               | Health summary for monitoring.             |
| `/manual`                   | Operator manual.                           |

</details>

## Deployment and maintenance

The current production installation runs **standalone releases independently of the development directory**, using systemd and Cloudflare Tunnel. The included scripts contain paths specific to the current installation. Review paths, user, host architecture, environment variables, and bindings before using them on another machine.

```bash
# Install or update service units on the prepared host
bash scripts/install_release_units.sh

# Build, activate, and verify a release
bash scripts/deploy_local_tunnel.sh deploy

# Restore the previous release
bash scripts/deploy_local_tunnel.sh rollback
```

Deployment stores releases under `~/.local/share/broadcast-planner/releases`, switches the `current` symlink, and runs local and public checks. If activation fails and a valid previous release exists, the script attempts to restore it.

Persistent local binding state lives in `~/.local/share/broadcast-planner/wrangler-state`. Include data, media, and configuration in your backup strategy, and test restoration outside production. Application rollback does not reverse data changes.

<details>
<summary><strong>Alternative deployment: OpenNext / Cloudflare Workers</strong></summary>

The repository includes OpenNext/Workers configuration and commands:

```bash
npm run cf:build
npm run cf:preview
```

This alternative requires provisioning your own resources and validating a preview. Media upload and inspection routes depend on the Node.js runtime and `ffprobe`; do not assume feature parity with the standalone deployment.

</details>

## Before going on air

- [ ] Correct broadcast day selected, time zone checked, and next-day schedule prepared.
- [ ] Blocks have ready content and no unresolved conflicts.
- [ ] Fallback played and verified on the capture machine.
- [ ] Go Live Drill and operational checklist completed.
- [ ] Output open, audio enabled, and signal received correctly in OBS/vMix.
- [ ] Reload recovery tested for both video and audio.
- [ ] Responsible operator and intervention procedure identified.
- [ ] Data and media backups available outside the active release.

Project verification commands:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run smoke:http
```

`npm run e2e` runs Playwright. `npm run smoke:prod` checks the deployed installation using the appropriate configuration. Keep secrets and tokens out of the repository, shared URLs, and public files.

## Product roadmap

- Improve alerts for timing drift, stalled playback, silence, and media errors.
- Refine the visual design of on-air slides and output surfaces.
- Expand day-copying and recurring scheduling tools.
- Extend long-running continuity and operational recovery testing.

See the [operator manual](https://broadcast-planner.diegodella.ar/manual) and [application backlog](https://broadcast-planner.diegodella.ar/pending). When reporting an issue, include the route, time and time zone, affected block, expected behavior, and reproduction steps, without credentials.

## Prepare Tomorrow and private rehearsal

Prepare Tomorrow proposes approved recordings for schedule gaps without moving existing commitments. An operator previews and approves; the server revalidates availability and applies additions with an audit record in one transaction. AI ranking is optional and disabled by default.

See the [private Dubai rehearsal guide](docs/dubai-rehearsal.md) for isolation, a 90-second walkthrough, reset, rollback and actual test evidence. Browser playback has been verified; OBS receiver capture remains a separate manual acceptance check. This is supervised operation, without claims of unattended broadcasting or high availability.

Optional, separately disabled extensions: [direct RTMPS output](docs/direct-output.md) and a [read-only Telegram/Slack operations assistant](docs/operations-assistant.md). See [verification and pending acceptance](docs/optional-verification.md). Both remain disabled by default. Admins configure Telegram and Slack independently in **Settings → Operations assistant**; tokens stay encrypted on the server. Real receiver and chat acceptance requires approved private test destinations.
