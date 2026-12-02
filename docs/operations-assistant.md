# Optional read-only operations assistant

One server-side query service reads Broadcast Planner's schedule and existing playout state. Independent Telegram and Slack polling adapters use this service. Answers are deterministic app-data summaries, not a mock presented as AI. The optional AI ranker in Prepare Tomorrow remains separate and cannot execute actions.

Both channels default off. No bot credentials, destination chats or workspaces have been authorized or configured. No external messages were sent during implementation.

## Configure a private test

Apply migration `0005_operations_assistant.sql`. Create a new random `ASSISTANT_CONTROL_TOKEN` of at least 32 characters on the web service and worker. This credential grants only query, notification claim and delivery receipt endpoints; it is not an operator or encoder token. Set `ASSISTANT_APP_URL` to the loopback app address.

Telegram: set `TELEGRAM_ENABLED=true`, `TELEGRAM_ALLOWED_CHAT` to one private chat ID and `TELEGRAM_ALLOWED_USERS` to a comma-separated user allowlist on both app and worker. Set `TELEGRAM_BOT_TOKEN` only on the worker. The adapter verifies `getChat` reports a private chat and filters incoming sender IDs. It uses [getUpdates](https://core.telegram.org/bots/api#getupdates); remove any previous webhook before using polling. No public webhook is exposed.

Slack: independently set `SLACK_ENABLED=true`, `SLACK_ALLOWED_CHAT`, and `SLACK_ALLOWED_USERS` on both services. Set `SLACK_TEAM_ID` and `SLACK_BOT_TOKEN` on the worker. Use a private unshared test channel; invite only authorized testers and the bot. Grant the bot `groups:read`, `groups:history` and `chat:write`. The adapter verifies workspace and channel privacy before delivery. It polls [conversations.history](https://docs.slack.dev/reference/methods/conversations.history/) once per minute, with pagination; replies may take a minute. New Slack conversations start from worker startup, avoiding replies to old history.

Run `node scripts/assistant/worker.mjs` under a separate supervised service using a mode-0600 environment file. Each channel runs independently. A channel failure does not delay the other channel, panel or output. No credentials are sent to the browser or logged. The worker never holds operator or encoder credentials.

## Behavior and deduplication

Ask “what is on now?”, “what is missing tomorrow?” or “when are tomorrow's ads?” (Spanish equivalents supported). Now reports the app's actual playout state and explicitly does not assert receiver health. Missing data is reported as unverified. Actions require the authenticated panel.

Pending, unexpired proposals at the current schedule revision generate a summary of gaps, proposed additions, remaining gaps and unchanged ad commitments, with `/admin/program` as the authenticated review link. No session token is included. Proposal notices are deduplicated by channel/date/revision in D1, including repeated proposals at the same revision. Replies are deduplicated by channel/chat/event ID.

Delivery claims are persisted before sending. A failed or ambiguous send is not automatically repeated, preventing duplicate notices at the cost of possible missed delivery. `assistant_deliveries` records `claimed`, `sent` or `failed`; a crash after claim can leave `claimed`. Review these states during supervised operation. No automatic approval, day activation, schedule edits or output control exists in this interface.

## Verification and shutdown

Local tests cover bilingual intents, refusal of controls, missing data, fixed-ad summaries, disabled adapters, private destinations, authorized users and bot-loop filtering. A SQLite test covers durable duplicate suppression. Real Telegram/Slack delivery and replies remain pending until private test destinations and credentials are authorized.

Disable either channel on both services with its `*_ENABLED=false`, then restart the assistant worker. Stop the worker entirely to disable both. Web and browser output continue independently. The additive delivery table can remain on rollback.
