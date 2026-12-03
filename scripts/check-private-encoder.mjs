import assert from 'node:assert/strict';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createServer } from 'node:net';
import { access, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

const base = process.env.ENCODER_APP_URL;
assert.equal(process.env.LINEAR_ISOLATED_E2E, 'true', 'Private fixture runner required');
assert.equal(new URL(base).hostname, '127.0.0.1');
const run = promisify(execFile);
const artifacts = join(process.cwd(), 'test-results');
await mkdir(artifacts, { recursive: true });
const reservation = createServer();
await new Promise((resolve) => reservation.listen(0, '127.0.0.1', resolve));
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const destination = `rtmp://127.0.0.1:${port}/live/private-test`;
const csrf = randomBytes(32).toString('hex');
const headers = {
    Cookie: `broadcast-planner_admin_token=${process.env.ADMIN_BOOTSTRAP_TOKEN}; broadcast-planner_csrf=${csrf}`,
    'x-csrf-token': csrf,
    Origin: base,
    'Content-Type': 'application/json',
};
async function control(body) {
    const response = await fetch(`${base}/api/output/direct`, {
        headers,
        ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(30000),
    });
    assert.equal(response.ok, true, `Direct API returned ${response.status}`);
    return response.json();
}
async function waitFor(predicate, timeout = 90000) {
    const deadline = Date.now() + timeout;
    while (Date.now() < deadline) {
        if (await predicate()) return;
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    throw new Error('Private encoder acceptance timed out');
}
async function stop(child) {
    if (!child || child.exitCode !== null) return;
    child.kill('SIGTERM');
    await Promise.race([
        new Promise((resolve) => child.once('exit', resolve)),
        new Promise((resolve) => setTimeout(resolve, 5000)),
    ]);
    if (child.exitCode === null) child.kill('SIGKILL');
}
let display = 180;
while (
    await access(`/tmp/.X${display}-lock`)
        .then(() => true)
        .catch(() => false)
)
    display++;
const file = join(artifacts, 'private-receiver.flv');
const receiver = spawn(
    'ffmpeg',
    [
        '-hide_banner',
        '-loglevel',
        'error',
        '-listen',
        '1',
        '-i',
        destination,
        '-t',
        '8',
        '-c',
        'copy',
        '-y',
        file,
    ],
    { stdio: 'ignore' },
);
let worker;
try {
    await control({ action: 'stop' });
    worker = spawn(process.execPath, ['scripts/direct-output-worker.mjs'], {
        env: { ...process.env, ENCODER_DISPLAY: `:${display}` },
        stdio: 'ignore',
    });
    await waitFor(async () => (await control()).state === 'stopped', 30000);
    await control({
        action: 'configure',
        endpoint: `rtmp://127.0.0.1:${port}/live`,
        key: 'private-test',
    });
    await control({ action: 'start' });
    await waitFor(() => Promise.resolve(receiver.exitCode !== null), 120000);
    assert.equal(receiver.exitCode, 0, 'Receiver must decode the transmitted stream');
    const { stdout } = await run('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file]);
    const streams = JSON.parse(stdout).streams;
    assert.ok(
        streams.some(
            (stream) =>
                stream.codec_type === 'video' && stream.width === 1280 && stream.height === 720,
        ),
    );
    assert.ok(streams.some((stream) => stream.codec_type === 'audio'));
    const { stderr: picture } = await run('ffmpeg', [
        '-hide_banner',
        '-i',
        file,
        '-vf',
        'signalstats,metadata=print:key=lavfi.signalstats.YMAX',
        '-frames:v',
        '1',
        '-an',
        '-f',
        'null',
        '-',
    ]);
    const peakLuma = Number(picture.match(/lavfi.signalstats.YMAX=([\d.]+)/)?.[1]);
    assert.ok(peakLuma > 32, 'The first received frame must contain the test plate, not black');
    const { stderr } = await run('ffmpeg', [
        '-hide_banner',
        '-i',
        file,
        '-af',
        'volumedetect',
        '-vn',
        '-f',
        'null',
        '-',
    ]);
    const volume = Number(stderr.match(/max_volume: ([-\d.]+) dB/)?.[1]);
    assert.ok(Number.isFinite(volume) && volume > -60, 'Received audio must be non-silent');
    await run('ffmpeg', [
        '-hide_banner',
        '-loglevel',
        'error',
        '-i',
        file,
        '-frames:v',
        '1',
        '-y',
        join(artifacts, 'private-receiver.png'),
    ]);
    await waitFor(async () => ['retrying', 'connecting'].includes((await control()).state), 45000);
    await control({ action: 'stop' });
    await waitFor(async () => (await control()).state === 'stopped', 30000);
    await new Promise((resolve) => setTimeout(resolve, 3000));
    assert.equal((await control()).desired, 'stopped');
    await writeFile(
        join(artifacts, 'private-encoder-evidence.json'),
        JSON.stringify(
            {
                protocol: 'rtmp',
                receiver: 'loopback only',
                video: '1280x720',
                firstFramePeakLuma: peakLuma,
                audioMaxDb: volume,
                retryObserved: true,
                operatorStopObserved: true,
                checkedAt: new Date().toISOString(),
            },
            null,
            2,
        ),
    );
    console.log('Private RTMP receiver: decoded video/audio and stop-during-retry passed');
} finally {
    await control({ action: 'stop' }).catch(() => {});
    if (worker) {
        await waitFor(async () => (await control()).state === 'stopped', 15000).catch(() => {});
    }
    await stop(worker);
    await stop(receiver);
}
