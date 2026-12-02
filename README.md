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

## Prepare tomorrow. Protect today's commitments.

A producer should be able to prepare tomorrow's 24/7 rundown without accidentally moving a live program or a fixed-time ad break. **Prepare Tomorrow** turns that workflow into a reviewable proposal:

1. Open tomorrow in **Program** and inspect uncovered time and scheduling conflicts.
2. Find approved, available recordings, reruns or eligible loops that fit each gap. Existing blocks stay in place.
3. Preview the original schedule and proposed additions. Gaps without a valid candidate remain pending, with an explanation.
4. Have an operator approve. The server rechecks media availability, timing and overlaps, then applies the additions and audit record atomically.
5. If the schedule changed after the proposal, recalculate before approving.
6. Rehearse the day transition using the same playout calculation used by the browser output.

The rules determine eligibility and validation. An optional server-side AI provider may rank valid candidates and explain a proposal; it cannot invent media, edit the schedule, activate a day or control output. AI defaults to **off**. Local or explicitly authorized cloud configuration is separate; a missing or timed-out provider does not block rule-based checks or manual editing.

### Delivery status

The following status describes the **private rehearsal**, not an automatic rollout to the main channel. The implementation is tracked in [phase 1 — Prepare Tomorrow and private rehearsal](https://github.com/diegodella1/Broadcast-Planner/pull/1) and [phases 2–3 — optional output and assistant](https://github.com/diegodella1/Broadcast-Planner/pull/2). Until those changes are merged, cloning `main` does not include every feature below; the linked guides point to their implementation branches.

| Phase                      | Implemented                                                                                                                                         | Verified                                                                                                                                                                     | Remaining acceptance                                                                                                                      |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **1 · Prepare Tomorrow**   | Gap/conflict review, eligible candidates, preview, operator approval, atomic revalidation and audit; isolated private rehearsal.                    | Two browser runs with reset; fixed ad preserved; no-candidate, concurrent-edit and provider-timeout cases; midnight transition with decoded video and nonzero browser audio. | Confirm image and audio on the user's OBS/vMix capture machine.                                                                           |
| **2 · Direct RTMPS**       | Separate full-output capture/encoding worker; encrypted single destination; operator controls, connection state and progressive retry.              | Local destination/auth checks and capture/retry policy tests. Web controls deployed in rehearsal, disabled.                                                                  | Install and accept the encoder on its host; verify image, audio, slides, transitions and outage recovery at an approved private receiver. |
| **3 · Telegram and Slack** | One read-only query service with independent adapters, backend configuration, private destination/user allowlists and durable notice deduplication. | Admin save/reload/keep/remove flow for both disabled channels; credential redaction and role checks; adapter tests; separate worker installed.                               | Authorized bot credentials and private chats/workspace; real notification delivery and replies.                                           |

**No RTMPS stream or real Telegram/Slack message was sent during these checks.** No receiver or chat is configured. Both messaging channels and direct RTMPS remain disabled. The existing browser output remains available independently.

### Private Dubai rehearsal

The demonstration is a separate installation with its own persistent D1, R2 and KV state, synthetic playable media and independent operator/capture access. A day named “Demo” inside the main database would not provide that isolation. It does not copy real channel data or use `ALLOW_DEMO_DATA`.

Its exclusive rehearsal clock exercises **23:55 and 00:05 on consecutive Los Angeles dates**, including a continuous midnight transition, without changing the server clock or global time zone. Reset affects only the rehearsal.

**90-second walkthrough:** open tomorrow → inspect two gaps and the fixed ad → propose eligible additions → preview → approve as the named operator → verify the day transition and audit record.

The public-entry login issue is fixed in the rehearsal: opening Program keeps navigation on the configured public origin instead of redirecting to localhost. Named operator login and independent capture access were verified in Chromium.

[Private rehearsal guide: access, 90-second script, reset and rollback](https://github.com/diegodella1/Broadcast-Planner/blob/feat/dubai-private-rehearsal/docs/dubai-rehearsal.md) · [Recorded evidence](https://github.com/diegodella1/Broadcast-Planner/blob/feat/optional-output-assistant/docs/evidence/dubai-2026-12-02)

### Configure Telegram and Slack in the backend

Use **Settings → Operations assistant** with an administrator account:

- Configure each channel independently: bot token, private destination ID and authorized user IDs; Slack also requires a workspace ID.
- Tokens are encrypted on the server and are never returned by the settings API. A blank token field keeps the saved credential; explicit removal clears it.
- Confirm authorization for the private destination before enabling that channel. Concurrent configuration changes require a reload.
- The separate worker picks up configuration changes without a restart. Each send rechecks the current revision; an already in-flight delivery cannot be recalled.
- Operators cannot read or change these settings. The worker uses a separate control credential and has no schedule-editing or output-control capability.

The assistant answers read-only questions such as **“What is on now?”**, **“What is missing tomorrow?”** and **“When are tomorrow's ads?”**, using application data. Proposal notices summarize gaps and unchanged ad commitments and link to the authenticated panel. Approvals, edits and broadcast controls stay in the panel. Channel failures do not block the panel or playout.

These answers are deterministic application-data summaries, not a simulated AI service. The optional Prepare Tomorrow AI ranker is a separate capability.

[Assistant setup, behavior and shutdown](https://github.com/diegodella1/Broadcast-Planner/blob/feat/optional-output-assistant/docs/operations-assistant.md)

### Optional direct RTMPS output

The separate encoder captures the **complete existing browser playout** through Chromium, Xvfb and PulseAudio, then encodes it with FFmpeg. It transports the rendered video, audio, slides and ad breaks; it does not forward only the active media file or create a second schedule engine.

An authorized operator configures one approved RTMPS destination and starts or stops it from **Output**. The destination secret is stored encrypted server-side. Reconnection uses progressive waits and stops retrying after an operator stop. The assistant cannot start, stop or redirect a broadcast.

Browser capture through OBS/vMix remains supported. Receiver acceptance is still required before claiming a working direct broadcast. SRT and multiple destinations are outside this version.

[Direct output setup and receiver acceptance](https://github.com/diegodella1/Broadcast-Planner/blob/feat/optional-output-assistant/docs/direct-output.md)

### Verification, release and shutdown

Private web release verified on **December 2, 2026**: `20261202T201015Z-ba1547f-dirty-980401`. Separate assistant worker revision: `b60a57f`. The release identifier's dirty suffix reflects the isolated, uncommitted rehearsal binding configuration; secrets and local bindings are not published. Production was not redeployed as part of this delivery.

Evidence includes the phase-1 test suite and browser exercises, plus 15 focused backend/auth/redirect tests, 9 Node adapter/encoder-policy tests, TypeScript, production build, SQLite duplicate suppression and authentication/audit/schema guards. Browser acceptance covered public login, backend credential lifecycle, operator access denial and capture-only playback. Library controls passed 94 focused tests and a public browser edit/reload/cancel/delete flow as an operator; existing fallback and scheduled media were preserved. HTTP health responses were checked separately and are not treated as proof of receiver video or audio.

Disable Telegram or Slack independently in Settings. Stop `broadcast-planner-assistant.service` to stop the worker. Direct output remains gated by `DIRECT_OUTPUT_ENABLED=false`; an enabled installation must be stopped by an operator before stopping its encoder service. To remove optional web features, stop the assistant worker and deploy the phase-1 branch through the existing rehearsal release process with isolated bindings. Select only a verified release for rollback; application rollback does not undo data changes.

[Full implementation, test results, pending acceptance and rollback notes](https://github.com/diegodella1/Broadcast-Planner/blob/feat/optional-output-assistant/docs/optional-verification.md)

---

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

**The established output path is browser playout captured by OBS/vMix.** The optional direct RTMPS worker reuses that same renderer; it remains disabled pending private receiver acceptance, as detailed above.

## Tools to keep the schedule running

### 📅 Time-based scheduling

- **Daily rundown:** blocks with a start time, duration, and assigned content.
- **Programs, ad breaks, and promos:** organize the day around different types of content.
- **Reruns:** reuse library assets across multiple scheduled blocks.
- **Schedule validation:** identify gaps, overlaps, and readiness issues before going on air.
- **Loop Builder:** create slide sequences for scheduled blocks, a continuity carousel, or both.
- **Block preview:** review individual content before it reaches the broadcast.

### 🎬 Media library and presentation

The private rehearsal also includes operator controls to **edit asset details and type**, **select or remove a fallback video**, and **delete unreferenced assets with confirmation**. Open Library, select an asset, then use **Edit asset** in the inspector. Video, Ad, Promo and Fallback classifications reuse the existing media file; technical metadata remains server-detected. See the [Library operator guide](https://github.com/diegodella1/Broadcast-Planner/blob/feat/optional-output-assistant/docs/library-actions.md) for eligibility, protected deletions and rollback.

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

| Route                       | Purpose                                                              |
| --------------------------- | -------------------------------------------------------------------- |
| `/admin/prepare`            | Content and visual asset preparation.                                |
| `/admin/program`            | Scheduling, loops, and continuity.                                   |
| `/admin/operate`            | Live operations and monitoring.                                      |
| `/admin/calendar`           | Broadcast day calendar.                                              |
| `/admin/schedule/[date]`    | Detailed daily rundown.                                              |
| `/admin/assets`             | Media library.                                                       |
| `/admin/guests`             | Guests and associated slides.                                        |
| `/admin/slides`             | Slide library.                                                       |
| `/admin/music`              | Background music.                                                    |
| `/admin/output`             | Output control and monitoring.                                       |
| `/admin/settings`           | Operator administration; assistant settings in the optional release. |
| `/admin/health`             | Operational diagnostics and Go Live Drill.                           |
| `/admin/runbook/[date]`     | Daily checklist and notes.                                           |
| `/admin/audit`              | Action history.                                                      |
| `/output/live`              | Playout output for capture.                                          |
| `/output/preview/[blockId]` | Individual block preview.                                            |
| `/api/health`               | Health summary for monitoring.                                       |
| `/manual`                   | Operator manual.                                                     |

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
