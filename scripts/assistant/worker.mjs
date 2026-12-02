import { setTimeout as delay } from 'node:timers/promises';
import { telegramAdapter } from './telegram.mjs';
import { slackAdapter } from './slack.mjs';

const adapters = [telegramAdapter, slackAdapter].flatMap((create) => {
    try {
        const adapter = create(process.env);
        return adapter ? [adapter] : [];
    } catch {
        console.error('An assistant channel has incomplete configuration and remains disabled');
        return [];
    }
});
if (!adapters.length) process.exit(0);
const base = process.env.ASSISTANT_APP_URL ?? 'http://127.0.0.1:3496';
if (
    !['localhost', '127.0.0.1'].includes(new URL(base).hostname) ||
    (process.env.ASSISTANT_CONTROL_TOKEN ?? '').length < 32
)
    throw new Error('Configure private assistant control access');
let stopped = false;
const abort = new AbortController();
process.on('SIGTERM', () => {
    stopped = true;
    abort.abort();
});
process.on('SIGINT', () => {
    stopped = true;
    abort.abort();
});
async function app(adapter, body) {
    const response = await fetch(`${base}/api/assistant/operations`, {
        method: 'POST',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers: {
            Authorization: `Bearer ${process.env.ASSISTANT_CONTROL_TOKEN}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ channel: adapter.channel, chat: adapter.chat, ...body }),
    });
    if (!response.ok) throw new Error('Application unavailable');
    return response.json();
}
async function deliver(adapter, message) {
    if (!message) return;
    let success = false;
    try {
        await adapter.send(message.text);
        success = true;
    } finally {
        await app(adapter, { action: 'receipt', id: message.id, success });
    }
}
async function run(adapter) {
    while (!stopped) {
        try {
            await adapter.verify();
            for (const query of await adapter.poll())
                await deliver(adapter, await app(adapter, { action: 'query', ...query }));
            await deliver(adapter, await app(adapter, { action: 'notice' }));
        } catch {
            console.error(
                `${adapter.channel}: delivery or access unavailable; panel and playout unaffected`,
            );
        }
        await delay(60000, undefined, { signal: abort.signal }).catch(() => {});
    }
}
await Promise.all(adapters.map(run));
