# Optional read-only operations assistant

One server-side query service reads Broadcast Planner's schedule and existing playout state. Independent Telegram and Slack polling adapters use this service. Answers are deterministic app-data summaries, not a mock presented as AI. The optional AI ranker in Prepare Tomorrow remains separate and cannot execute actions.

Both channels default off. No bot credentials, destination chats or workspaces have been authorized or configured. No external messages were sent during implementation.

## Configure a private test

Apply migration `0005_operations_assistant.sql`. Create a new random `ASSISTANT_CONTROL_TOKEN` of at least 32 characters on the web service and worker. This credential grants only private runtime configuration, query, notification claim and delivery receipt endpoints; it is not an operator or encoder token. Set `ASSISTANT_APP_URL` to the loopback app address.

Open **Settings → Operations assistant** with an admin account. Configure each channel separately: bot token, private destination ID, authorized user IDs, and Slack workspace ID. Tokens are encrypted in D1 using the server's `APP_ENCRYPTION_KEY`; the panel only receives credential presence. Leave the token blank to keep it, or explicitly remove it while disabling the channel. Configuration changes are audited without tokens. Concurrent saves require a reload.

Both channels start disabled. Enabling requires explicit confirmation that the destination and listed users are authorized. Old `TELEGRAM_*` and `SLACK_*` environment settings no longer enable channels or supply credentials. The worker reads current configuration through a loopback-only endpoint protected by its control token. Changes take effect on its next poll (up to one minute); each send rechecks the configuration revision. An already in-flight delivery cannot be recalled.

Telegram requires a private chat and numeric user IDs. The adapter verifies `getChat` reports a private chat and filters incoming sender IDs. It uses [getUpdates](https://core.telegram.org/bots/api#getupdates); remove any previous webhook before using polling. No public webhook is exposed.

Slack requires a private unshared test channel, authorized user IDs and its workspace ID. Invite only authorized testers and the bot. Grant the bot `groups:read`, `groups:history` and `chat:write`. The adapter verifies workspace and channel privacy before delivery. It polls [conversations.history](https://docs.slack.dev/reference/methods/conversations.history/) once per minute, with pagination; replies may take a minute. New Slack conversations start from worker startup or configuration revision changes, avoiding replies to old history.

For this isolated host, run `bash scripts/install_rehearsal_assistant.sh` after deploying the web release. It installs a versioned, separate worker service with a mode-0600 environment file containing only its loopback URL and control token. For another host, run `node scripts/assistant/worker.mjs` under an equivalent supervised service. Each channel runs independently. A channel failure does not delay the other channel, panel or output. No credentials are sent to the browser or logged. The worker never holds operator or encoder credentials.

## Behavior and deduplication

Ask “what is on now?”, “what is missing tomorrow?” or “when are tomorrow's ads?” (Spanish equivalents supported). Now reports the app's actual playout state and explicitly does not assert receiver health. Missing data is reported as unverified. Actions require the authenticated panel.

Pending, unexpired proposals at the current schedule revision generate a summary of gaps, proposed additions, remaining gaps and unchanged ad commitments, with `/admin/program` as the authenticated review link. No session token is included. Proposal notices are deduplicated by channel/date/revision in D1, including repeated proposals at the same revision. Replies are deduplicated by channel/chat/event ID.

Delivery claims are persisted before sending. A failed or ambiguous send is not automatically repeated, preventing duplicate notices at the cost of possible missed delivery. `assistant_deliveries` records `claimed`, `sent` or `failed`; a crash after claim can leave `claimed`. Review these states during supervised operation. No automatic approval, day activation, schedule edits or output control exists in this interface.

## Verification and shutdown

Local tests cover bilingual intents, refusal of controls, missing data, fixed-ad summaries, disabled adapters, private destinations, authorized users and bot-loop filtering. A SQLite test covers durable duplicate suppression. Real Telegram/Slack delivery and replies remain pending until private test destinations and credentials are authorized.

Disable either channel in Settings and save. No worker restart is required. Stop the worker entirely with `sudo systemctl stop broadcast-planner-assistant.service` to disable both. To roll back the worker, stop it, repoint `assistant` to a previous directory under `assistant-releases`, then restart only after checking web compatibility. Web and browser output continue independently. The additive delivery table can remain on rollback.

## Private rehearsal access

Use `https://rehearsal-broadcast-planner.diegodella.ar/admin/settings` and the dedicated `dubai-admin` account. The private gate and named admin credentials are in the server's owner-only `/home/diego/.local/share/broadcast-planner-rehearsal/shared/access.txt`. The `dubai-producer` account remains an operator for the demo and cannot read or change assistant configuration. Never commit or attach the access file.

To remove the optional web features while retaining the public-login correction, deploy `feat/dubai-private-rehearsal` through `scripts/deploy_rehearsal.sh` with the existing isolated bindings; stop the assistant service first. The additive settings and delivery tables can remain. Do not use an unverified intermediate release as a rollback target.
