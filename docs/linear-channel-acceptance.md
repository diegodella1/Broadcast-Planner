# Linear channel acceptance

The administration groups daily work into Home, Content, Programming and Broadcast.
Legacy prepare/program/operate URLs redirect while retaining query parameters.
Diagnostics, runbooks and audit remain accessible under Administration. Manual live
interventions remain available in Broadcast's advanced controls.

## Promise-to-evidence matrix

| Capability                   | Operator path                                                | Required evidence                                                                              |
| ---------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| Ingest and review            | Content → upload/URL → preview → schedule                    | Media metadata tests; isolated browser upload and preview                                      |
| Daily linear schedule        | Programming → template/blocks → resolve conflicts → activate | Scheduling unit tests; browser schedule flow                                                   |
| Graphics, weather and guests | Content tabs → create → preview → schedule                   | Slide/guest tests; configured provider freshness checked separately                            |
| Music bed                    | Content → Music → ready tracks in order                      | Renderer track rotation, pause/resume and failed-track tests                                   |
| Continuity                   | Content → Plates → fallback set                              | Error, stalled-video, failed-backup and next-block recovery tests                              |
| OBS/vMix                     | Broadcast → OBS/vMix → open/copy output                      | Receiver picture and sound confirmed by an operator                                            |
| Direct RTMP/RTMPS            | Broadcast → RTMP/RTMPS → configure → start                   | Worker capture policy, auth and destination tests; private receiver decode and outage recovery |
| ES/EN                        | Header language switch                                       | Navigation and core workspace labels/forms switch without changing the current route           |
| Accountability               | Administration → runbook/audit                               | Audited destination controls and per-day receiver confirmation                                 |
| 24-hour continuity           | Today's schedule plus next day and valid fallback            | Full 24-hour soak crossing midnight, decoded video/audio and fault recovery                    |

## Isolated checks

`node scripts/run-linear-e2e.mjs` creates a fresh application snapshot and local
D1/R2/KV store under `/tmp`. It generates separate authentication values and a named
operator. It never imports deployment environment files or uses production bindings.
It preserves traces in the printed temporary artifact directory.

Use `npm run typecheck`, `npm run lint`, `npm test`, `npm run i18n:check`, and
`node --test scripts/encoder-policy.test.mjs` for the application checks.

## Receiver and endurance acceptance

### Evidence collected on 2026-12-02

- Optimized production build and type checking passed. Repository lint passed with existing unused-variable warnings in API tests. Translation parity: 818 keys.
- The full unit suite passed; the final focused renderer, monitor, channel-state and direct-output run passed 20 tests. Encoder policy passed 3 tests.
- Eight browser scenarios passed across the isolated runs: operator login, core pages, tablet layout, output controls, health, operational navigation, date/language/output tabs, and decoded-video recovery. Slow server navigation required 60-second assertions for login and tab changes; this is not a performance benchmark.
- The final recovery scenario checked that the backup heading was not hidden behind another painted layer, then verified resumed video playback.
- The private RTMP receiver decoded a visible 1280×720 plate from the first frame (peak luma 239), with audio peak −22.1 dB. The received frame was visually inspected. Retry after disconnection and stop during retry passed.

The receiver test is an eight-second local recording. It does not prove successful reconnection, provider reliability, RTMPS/TLS reception, or 24-hour continuity. Those checks remain pending. No public deployment or transmission was performed.

### Remaining acceptance procedure

1. Use a private receiver; verify a scheduled file, a plate and a transition with
   decoded video and audible audio. Encoder `streaming` alone is not acceptance.
2. Disconnect the receiver. Confirm reconnection backs off up to 60 seconds.
3. Stop during retry. Confirm no new connection attempts. Browser output remains usable.
4. Replace a scheduled source with a failing test source in the isolated installation.
   Confirm backup within 10 seconds, immediate recovery on an explicit error, and return
   to the next valid block. Fail every backup and confirm the local emergency slate.
5. Prepare both dates, run continuously for 24 hours across midnight and record
   output/receiver errors, video progress, audio and the date transition.
6. Repeat receiver checks after changing the destination or capture setup. Save the
   operator confirmation in Broadcast; it is stored in the daily runbook, not inferred
   from the schedule or encoder connection.

The full receiver and 24-hour checks are release gates, not claims established by
unit tests. External data availability, platform admission and encoder capacity remain
installation-specific. No multi-channel or simultaneous multi-destination distribution
is included. Preserve independent browser capture when rolling back the encoder.

Run the browser endurance recorder against an isolated prepared installation:

```bash
LINEAR_SOAK_URL=http://127.0.0.1:3496 LINEAR_SOAK_HOURS=24 node scripts/soak-linear-output.mjs
```

Supply its capture token through `OUTPUT_CAPTURE_TOKEN` when required. The recorder
checks decoded frame progress, emergency slates and the date transition. Its JSON
summary explicitly leaves receiver audio acceptance separate; combine it with a
receiver recording/audio measurement before signing off 24-hour operation.
