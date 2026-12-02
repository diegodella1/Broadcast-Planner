import { test } from 'node:test';
import assert from 'node:assert/strict';
import { slackAdapter } from './slack.mjs';
const env = {
    SLACK_ENABLED: 'true',
    SLACK_BOT_TOKEN: 'test-only',
    SLACK_TEAM_ID: 'T1',
    SLACK_ALLOWED_CHAT: 'C1',
    SLACK_ALLOWED_USERS: 'U1',
};
test('Slack remains off without explicit enablement', () => assert.equal(slackAdapter({}), null));
test('Slack requires authorized workspace and private unshared channel', async () => {
    const adapter = slackAdapter(env, async (url) => ({
        ok: true,
        json: async () =>
            url.includes('auth.test')
                ? { ok: true, team_id: 'T1' }
                : { ok: true, channel: { id: 'C1', is_private: true, is_ext_shared: true } },
    }));
    await assert.rejects(adapter.verify(), /Private unshared/);
});
test('Slack filters unauthorized users and bot events; outbound destination fixed', async () => {
    const sent = [];
    const adapter = slackAdapter(env, async (url, init) => {
        if (init.body) sent.push(JSON.parse(init.body));
        return {
            ok: true,
            json: async () => ({
                ok: true,
                messages: [
                    { user: 'U1', text: 'what is missing tomorrow?', ts: '2' },
                    { user: 'U2', text: 'now?', ts: '3' },
                    { user: 'U1', text: 'loop', ts: '4', bot_id: 'B1' },
                ],
            }),
        };
    });
    assert.deepEqual(await adapter.poll(), [
        { user: 'U1', text: 'what is missing tomorrow?', eventId: '2' },
    ]);
    await adapter.send('reply');
    assert.equal(sent[0].channel, 'C1');
    assert.equal(sent[0].mrkdwn, false);
});
