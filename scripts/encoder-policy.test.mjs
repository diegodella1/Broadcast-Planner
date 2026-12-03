import test from 'node:test';
import assert from 'node:assert/strict';
import { retryDelay, shouldStart, ffmpegCaptureArgs } from './encoder-policy.mjs';
test('retry waits grow and cap; stopped/disabled output never restarts', () => {
    assert.deepEqual([0, 1, 2, 3, 8].map(retryDelay), [1000, 2000, 4000, 8000, 60000]);
    assert.equal(
        shouldStart({ enabled: true, desired: 'stopped', destination: 'rtmps://test' }, 99999, 0),
        false,
    );
    assert.equal(
        shouldStart({ enabled: false, desired: 'running', destination: 'rtmps://test' }, 99999, 0),
        false,
    );
    assert.equal(
        shouldStart({ enabled: true, desired: 'running', destination: 'rtmps://test' }, 1000, 2000),
        false,
    );
});
test('encoder captures complete screen and audio, not active media URLs', () => {
    const args = ffmpegCaptureArgs('rtmps://approved/live/key', ':96', 'planner_test');
    assert.ok(args.includes('x11grab'));
    assert.ok(args.includes('pulse'));
    assert.ok(args.includes('planner_test.monitor'));
    assert.equal(args.at(-1), 'rtmps://approved/live/key');
    assert.ok(args.includes('-tls_verify'));
    assert.equal(args.filter((x) => x === '-i').length, 2);
});

test('plain RTMP does not receive TLS-only options', () => {
    const args = ffmpegCaptureArgs('rtmp://receiver/live/key', ':96', 'planner_test');
    assert.equal(args.includes('-tls_verify'), false);
    assert.equal(args.at(-1), 'rtmp://receiver/live/key');
});
