# Dubai rehearsal — phase 1

This is a supervised linear-channel demonstration. It does not promise unattended broadcasting or infrastructure failover.

## Isolation and access

- Private URL: `https://rehearsal-broadcast-planner.diegodella.ar/admin/program`.
- The outer private gate uses the `rehearsal` username and a separately generated password.
- The application operator is `dubai-producer`, with the `operator` role. Its token is independent of production.
- Credentials are stored only on the host in `~/.local/share/broadcast-planner-rehearsal/shared/access.txt` (mode 600). Do not commit or screen-share this file.
- The rehearsal has a separate database identifier, R2 bucket, KV namespace, binding-state directory, service, port, encryption key, and capture token.
- No production media or operational data is copied. The fixtures are generated color cards and audio tones.
- AI is off. Rules produce and validate the proposal. A provider can only rank known valid candidate IDs; it cannot modify the database or control output.

## 90-second demonstration

| Time    | Action                                                                    | Narration                                                                                                                                           |
| ------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0–15 s  | Open Program after reset.                                                 | “I am preparing tomorrow's linear channel schedule. These programs and the fixed 08:00 ad break are commitments.”                                   |
| 15–30 s | Click **Detect gaps and propose**.                                        | “The rules find two gaps and select only reviewed, available recordings that fit. Nothing already scheduled moves.”                                 |
| 30–45 s | Compare Before and After; preview a candidate.                            | “This is a proposal, not an autonomous edit. If nothing valid fits, the gap remains pending with a reason.”                                         |
| 45–60 s | Click **Approve additions atomically** and confirm.                       | “The operator approves. Availability and the schedule version are checked again; the audit records who approved and every added block.”             |
| 60–75 s | Set **Dec 10 · 23:55 LA**, open rehearsal output, click **Start Output**. | “This is the existing playout engine using an isolated rehearsal clock. The night program has a blue picture and a 440 Hz test tone.”               |
| 75–90 s | Set **Dec 11 · 00:05 LA**; observe the same output/capture.               | “After midnight, the morning program has a green picture and a 660 Hz tone. I verify actual content and sound, not merely a healthy HTTP response.” |

Use **Cross midnight in 5 seconds** for a continuous transition test. The server clock and channel time-zone constant remain unchanged.

## OBS receiver checklist

1. Sign into the private gate and the application using the rehearsal credentials.
2. Use **Open rehearsal output**, then **Start Output**. Capture this browser's picture and audio in OBS using your existing window/audio capture setup.
3. At 23:55 LA, confirm the NIGHT card, audible tone, and moving playback time.
4. At 00:05 LA, confirm the MORNING card and the distinct higher tone. A fallback card does not pass.
5. Test the continuous midnight crossing and record a short OBS clip with audio.
6. Repeat after a reset with the same operator role. Record the OBS version, operating system, capture method, clip location, and any interruption.

Browser decode checks are automated separately. They do not establish that an external OBS receiver has captured the audio and picture successfully.

## Reset and rollback

**Reset rehearsal** in Program removes only the isolated rehearsal schedule and media records, rebuilds the two synthetic days and returns its clock to noon on December 10. It retains the independently provisioned operator and uploaded synthetic media. A database identity marker must match the rehearsal environment before reset or clock changes are allowed.

The base release process is reused via `bash scripts/deploy_rehearsal.sh deploy`. Use `bash scripts/deploy_rehearsal.sh rollback` only when `previous` points to a verified release. To remove optional features while keeping the public-login correction, stop the assistant worker and deploy `feat/dubai-private-rehearsal` with the isolated bindings. Reset is separate from application rollback.

To turn off the instance, stop `broadcast-planner-rehearsal.service`. Remove its dedicated ingress rule and DNS record if the private URL should also disappear. Do not stop the shared tunnel or the production service. Set `PLANNER_TOMORROW_ENABLED=false` and restart the rehearsal to disable proposals while retaining manual scheduling.

## Verification commands

```bash
npm test -- lib/scheduling/tomorrow.test.ts lib/assistant/provider.test.ts lib/rehearsal/clock.test.ts lib/output/channel-state.test.ts
python3 scripts/test-planner-atomicity.py
node scripts/rehearsal-browser-test.mjs
```

The browser test uses the private credentials file, executes two reset → propose → preview → approve flows as `dubai-producer`, and checks the expected block plus decoded video frames and audio at both clock checkpoints. Evidence is written to `/tmp/broadcast-planner-rehearsal-evidence` by default. It does not print tokens.

Cloud AI requires explicit configuration of `PLANNER_AI_MODE=cloud`, `PLANNER_AI_CLOUD_AUTHORIZED=true`, an authorized key, HTTPS endpoint and model. Local AI requires an available local OpenAI-compatible endpoint and model. Neither mode is provisioned or represented as a real model in this rehearsal. Provider failure falls back to deterministic rules, never to another provider.

## Verified delivery — December 2, 2026

Phase-1 acceptance release (historical): `20261202T170244Z-26baf91-dirty-544152` (phase 1 only). Check the private deployment root’s `current` link for the active release. The release uses the isolated rehearsal binding configuration; documentation and test-script updates are tracked separately from the runtime build. The main channel was not redeployed.

The rehearsal uses local Wrangler D1/R2/KV bindings on the existing host, persisted in its own state directory. These are isolated local bindings, not newly provisioned managed Cloudflare resources; this instance has no infrastructure redundancy.

Passed: the complete 439-test suite plus a dedicated pending-proposal UI regression test; SQLite atomic rollback and stale-version tests; two complete browser runs as `dubai-producer` with reset, proposal, preview and approval; NIGHT and MORNING at 23:55/00:05 with decoded frames and nonzero audio; unchanged 08:00–08:01 fixed ad commitment; operator identity and added-block audit metadata visible in the panel; concurrent edit rejection; no-candidate pending gap; reset from a pending proposal; a local timeout fault fixture with rules and manual editing still available; continuous midnight transition from NIGHT to the approved FILL in the same output tab, without reload. Independent capture-only access also played scheduled video while Program and planner mutations were denied. AI returned to **off** after fault injection. The private public URL returns 401 without gate credentials.

Structured browser results, release/feature state, capture-access results and proposal/audit/output screenshots are in [the evidence directory](evidence/dubai-2026-12-02/). The full local evidence set is `/tmp/broadcast-planner-rehearsal-evidence`.

Pending: OBS capture on the user's computer, including actual picture/audio and two reset runs. OBS is available there, but no remote OBS access or receiver recording was supplied. This cannot be marked passed from browser tests.

Additional commands:

```bash
node scripts/rehearsal-midnight-test.mjs
node scripts/rehearsal-provider-timeout.mjs
node scripts/rehearsal-capture-access-test.mjs
```

The timeout script temporarily restarts only the rehearsal service, restores its original environment in `finally`, and never uses a real AI provider. Do not run it during a demonstration.

## Releasing again on this host

Use a dedicated checkout, never the checkout whose Wrangler configuration points at production. The generated rehearsal `wrangler.jsonc`, `.env` and `.wrangler` links are intentionally not committed. For an existing rehearsal, prepare a new release checkout as follows:

```bash
# Run in /home/diego/Documents/broadcastplanner
# Choose a new checkout path if this one already exists.
git worktree add /home/diego/Documents/broadcastplanner-rehearsal-release feat/dubai-private-rehearsal
cd /home/diego/Documents/broadcastplanner-rehearsal-release
npm ci
cp /home/diego/.local/share/broadcast-planner-rehearsal/current/wrangler.jsonc wrangler.jsonc
ln -s /home/diego/.local/share/broadcast-planner-rehearsal/shared/.env .env
ln -s /home/diego/.local/share/broadcast-planner-rehearsal/wrangler-state .wrangler
python3 scripts/prepare-rehearsal.py --resume
bash scripts/deploy_rehearsal.sh
```

Do not commit the generated binding configuration or environment links. `--resume` preserves credentials and existing schedules, and requires the rehearsal database configuration. For a completely fresh host, run `prepare-rehearsal.py` without `--resume` in a dedicated checkout, generate/upload the synthetic media, install the rehearsal service template and provision its private DNS/ingress before releasing. No managed Cloudflare resources or production state are copied by these scripts.

Public login regression: entering `/admin/program` without an operator session now redirects to the configured public origin, then returns to Program after named operator login. Verified in Chromium; see `public-login.json` in the evidence directory.
