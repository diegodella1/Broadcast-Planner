import { setTimeout as delay } from 'node:timers/promises';
import { telegramAdapter } from './telegram.mjs';
import { slackAdapter } from './slack.mjs';
import { adapterEnvironment, canDeliver } from './runtime-config.mjs';
const base = process.env.ASSISTANT_APP_URL ?? 'http://127.0.0.1:3496';
if (
    !['localhost', '127.0.0.1'].includes(new URL(base).hostname) ||
    (process.env.ASSISTANT_CONTROL_TOKEN ?? '').length < 32
)
    throw new Error('Configure private assistant control access');
let stopped = false;
const abort = new AbortController();
for (const signal of ['SIGTERM', 'SIGINT'])
    process.on(signal, () => {
        stopped = true;
        abort.abort();
    });
const headers = {
    Authorization: `Bearer ${process.env.ASSISTANT_CONTROL_TOKEN}`,
    'Content-Type': 'application/json',
};
async function request(path, body) {
    const response = await fetch(`${base}${path}`, {
        method: body ? 'POST' : 'GET',
        redirect: 'error',
        signal: AbortSignal.timeout(10000),
        headers,
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new Error('Application unavailable');
    return response.json();
}
async function configuration(channel) {
    return (await request('/api/assistant/runtime')).find((config) => config.channel === channel);
}
async function app(config, body) {
    return request('/api/assistant/operations', {
        channel: config.channel,
        chat: config.chat,
        revision: config.revision,
        ...body,
    });
}
async function deliver(adapter, config, message) {
    if (!message) return;
    let success = false;
    try {
        if (!canDeliver(await configuration(config.channel), config))
            throw new Error('Configuration revoked');
        await adapter.send(message.text);
        success = true;
    } finally {
        await app(config, { action: 'receipt', id: message.id, success });
    }
}
async function run(channel, create) {
    let adapter = null;
    let revision = null;
    while (!stopped) {
        let interval = 5000;
        try {
            const config = await configuration(channel);
            if (!config?.enabled) {
                adapter = null;
                revision = null;
            } else {
                interval = 60000;
                if (revision !== config.revision) {
                    adapter = create(adapterEnvironment(config));
                    revision = config.revision;
                }
                if (!adapter) throw new Error('Channel unavailable');
                await adapter.verify();
                for (const query of await adapter.poll())
                    await deliver(
                        adapter,
                        config,
                        await app(config, { action: 'query', ...query }),
                    );
                await deliver(adapter, config, await app(config, { action: 'notice' }));
            }
        } catch {
            console.error(
                `${channel}: configuration or delivery unavailable; panel and playout unaffected`,
            );
        }
        await delay(interval, undefined, { signal: abort.signal }).catch(() => {});
    }
}
await Promise.all([run('telegram', telegramAdapter), run('slack', slackAdapter)]);
