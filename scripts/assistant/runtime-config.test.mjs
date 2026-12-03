import { test } from 'node:test';
import assert from 'node:assert/strict';
import { adapterEnvironment, canDeliver } from './runtime-config.mjs';
test('database configuration feeds only its independent adapter', () => {
    const env = adapterEnvironment({
        channel: 'slack',
        enabled: true,
        chat: 'C1',
        users: ['U1'],
        team: 'T1',
        token: 'test-token',
    });
    assert.equal(env.SLACK_BOT_TOKEN, 'test-token');
    assert.equal(env.TELEGRAM_BOT_TOKEN, undefined);
});
test('disablement, rotation or destination changes invalidate pending delivery', () => {
    const current = { enabled: true, revision: 'v1', chat: 'C1' };
    assert.equal(canDeliver(current, current), true);
    assert.equal(canDeliver({ ...current, enabled: false }, current), false);
    assert.equal(canDeliver({ ...current, revision: 'v2' }, current), false);
    assert.equal(canDeliver({ ...current, chat: 'C2' }, current), false);
});
