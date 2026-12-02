import { test } from 'node:test';
import assert from 'node:assert/strict';
import { telegramAdapter } from './telegram.mjs';
test('disabled adapter never touches network', () => {
    assert.equal(
        telegramAdapter({}, () => {
            throw new Error('network');
        }),
        null,
    );
});
test('Telegram accepts only private allowlisted chat/user; sends only to fixed destination', async () => {
    const calls = [];
    const env = {
        TELEGRAM_ENABLED: 'true',
        TELEGRAM_BOT_TOKEN: 'test-only',
        TELEGRAM_ALLOWED_CHAT: '12',
        TELEGRAM_ALLOWED_USERS: '34',
    };
    const adapter = telegramAdapter(env, async (url, init) => {
        calls.push(JSON.parse(init.body));
        const message = {
            chat: { id: 12, type: 'private' },
            from: { id: 34 },
            text: 'what is on now?',
        };
        return {
            ok: true,
            json: async () => ({
                ok: true,
                result: url.endsWith('getUpdates')
                    ? [
                          { update_id: 1, message },
                          { update_id: 2, message: { ...message, from: { id: 99 } } },
                          {
                              update_id: 3,
                              message: { ...message, chat: { id: 12, type: 'group' } },
                          },
                      ]
                    : { id: 12, type: 'private' },
            }),
        };
    });
    await adapter.verify();
    assert.deepEqual(await adapter.poll(), [{ eventId: '1', user: '34', text: 'what is on now?' }]);
    await adapter.send('Verified reply');
    assert.equal(calls.at(-1).chat_id, '12');
});
