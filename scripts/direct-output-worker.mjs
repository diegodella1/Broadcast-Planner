import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, rm, access } from 'node:fs/promises';
import { chromium } from 'playwright';
import { retryDelay, shouldStart, ffmpegCaptureArgs } from './encoder-policy.mjs';

// This worker receives desired state from authenticated operator actions only.
// It never modifies desired state or the schedule, and never logs subprocess stderr/arguments.
const base = process.env.ENCODER_APP_URL ?? 'http://127.0.0.1:3496';
const token = process.env.ENCODER_CONTROL_TOKEN;
if (process.env.DIRECT_OUTPUT_ENABLED !== 'true') process.exit(0);
if (!token || !['127.0.0.1', 'localhost'].includes(new URL(base).hostname))
    throw new Error('Configure a loopback control endpoint and private control token');
const run = promisify(execFile);
let shutdown = false;
let current;
let session;
let attempt = 0;
let retryAt = 0;
let lastProgress = 0;
let errorCode = null;
process.on('SIGTERM', () => {
    shutdown = true;
});
process.on('SIGINT', () => {
    shutdown = true;
});
async function control(body) {
    const response = await fetch(`${base}/api/output/encoder`, {
        redirect: 'error',
        method: body ? 'POST' : 'GET',
        signal: AbortSignal.timeout(3000),
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new Error('Control unavailable');
    return response.json();
}
async function terminate(child) {
    if (!child || child.exitCode !== null) return;
    child.kill('SIGTERM');
    await Promise.race([
        new Promise((resolve) => child.once('exit', resolve)),
        new Promise((resolve) => setTimeout(resolve, 2000)),
    ]);
    if (child.exitCode === null) child.kill('SIGKILL');
}
async function cleanup(active) {
    if (!active) return;
    await terminate(active.encoder);
    await active.browser?.close().catch(() => {});
    await terminate(active.display);
    if (active.sinkModule) await run('pactl', ['unload-module', active.sinkModule]).catch(() => {});
    if (active.profile) await rm(active.profile, { recursive: true, force: true });
}
async function launch(config) {
    const active = {};
    try {
        const display = process.env.ENCODER_DISPLAY ?? ':96';
        if (!/^:[0-9]{2,3}$/.test(display)) throw new Error('Invalid display');
        const occupied = await access(`/tmp/.X${display.slice(1)}-lock`).then(
            () => true,
            () => false,
        );
        if (occupied) throw new Error('Display already in use');
        const sink = `broadcast_planner_encoder_${process.pid}`;
        active.display = spawn(
            'Xvfb',
            [display, '-screen', '0', '1280x720x24', '-nolisten', 'tcp'],
            { stdio: 'ignore' },
        );
        active.display.on('error', () => {
            active.failed = true;
        });
        await new Promise((resolve) => setTimeout(resolve, 500));
        if (active.failed || active.display.exitCode !== null)
            throw new Error('Display unavailable');
        await run('pulseaudio', ['--start', '--exit-idle-time=-1']);
        active.sinkModule = (
            await run('pactl', [
                'load-module',
                'module-null-sink',
                `sink_name=${sink}`,
                'rate=48000',
                'channels=2',
            ])
        ).stdout.trim();
        active.profile = await mkdtemp('/tmp/broadcast-planner-encoder-');
        active.browser = await chromium.launchPersistentContext(active.profile, {
            executablePath: process.env.ENCODER_CHROMIUM ?? '/usr/bin/chromium',
            headless: false,
            viewport: null,
            ignoreDefaultArgs: ['--enable-automation'],
            env: { ...process.env, DISPLAY: display, PULSE_SINK: sink },
            args: [
                '--window-position=0,0',
                '--window-size=1280,720',
                '--kiosk',
                '--start-fullscreen',
                '--autoplay-policy=no-user-gesture-required',
            ],
            ...(process.env.REHEARSAL_ACCESS_TOKEN
                ? {
                      httpCredentials: {
                          username: 'rehearsal',
                          password: process.env.REHEARSAL_ACCESS_TOKEN,
                      },
                  }
                : {}),
        });
        await active.browser.addCookies([
            {
                name: 'broadcast-planner_output_token',
                value: config.captureToken,
                url: base,
                httpOnly: true,
                sameSite: 'Lax',
            },
        ]);
        const page = active.browser.pages()[0];
        await page.goto(`${base}/output/live`, { timeout: 20000 });
        await page.getByRole('button', { name: /Start Output/ }).click();
        await page.waitForFunction(
            () => {
                const output = document.querySelector('[data-testid="output-root"]');
                return (
                    output &&
                    output.getAttribute('data-output-state') !== 'loading' &&
                    !['syncing', 'waiting', 'stalled', 'errored'].includes(
                        output.getAttribute('data-media-state'),
                    )
                );
            },
            undefined,
            { timeout: 30000 },
        );
        const captureSize = await page.evaluate(() => ({ width: innerWidth, height: innerHeight }));
        // Chromium without a window manager can reserve one edge pixel in kiosk mode.
        if (
            captureSize.width < 1279 ||
            captureSize.width > 1280 ||
            captureSize.height < 719 ||
            captureSize.height > 720
        )
            throw new Error('Capture viewport must fill the encoder screen');
        // Re-read after browser startup: a stop or destination change cancels launch.
        const fresh = await control();
        if (shutdown || fresh.version !== config.version || fresh.desired !== 'running') {
            await cleanup(active);
            return null;
        }
        active.encoder = spawn('ffmpeg', ffmpegCaptureArgs(config.destination, display, sink), {
            stdio: ['ignore', 'pipe', 'ignore'],
        });
        active.encoder.on('error', () => {
            active.failed = true;
        });
        active.encoder.on('exit', () => {
            active.failed = true;
        });
        active.encoder.stdout.on('data', (chunk) => {
            if (chunk.toString().includes('progress=continue')) lastProgress = Date.now();
        });
        active.version = config.version;
        active.startedAt = Date.now();
        return active;
    } catch {
        await cleanup(active);
        throw new Error('CAPTURE_FAILED');
    }
}
try {
    while (!shutdown) {
        try {
            current = await control();
            if (!current.enabled || current.desired !== 'running') {
                await cleanup(session);
                session = null;
                attempt = 0;
                retryAt = 0;
                errorCode = null;
                lastProgress = 0;
                if (current.enabled) await control({ version: current.version, state: 'stopped' });
            } else {
                if (
                    session &&
                    (session.failed ||
                        session.version !== current.version ||
                        Date.now() - (lastProgress || session.startedAt) > 20000)
                ) {
                    await cleanup(session);
                    session = null;
                    errorCode = 'ENCODER_EXIT';
                    retryAt = Date.now() + retryDelay(attempt++);
                    lastProgress = 0;
                }
                if (!session && shouldStart(current, Date.now(), retryAt)) {
                    try {
                        session = await launch(current);
                        errorCode = null;
                    } catch {
                        errorCode = 'CAPTURE_FAILED';
                        retryAt = Date.now() + retryDelay(attempt++);
                    }
                }
                const state = session ? (lastProgress ? 'streaming' : 'connecting') : 'retrying';
                await control({ version: current.version, state, error: errorCode });
            }
        } catch {
            await cleanup(session);
            session = null;
            errorCode = 'CONTROL_UNAVAILABLE';
            retryAt = Date.now() + retryDelay(attempt++);
            lastProgress = 0;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
} finally {
    await cleanup(session);
    if (current?.enabled)
        await control({ version: current.version, state: 'stopped' }).catch(() => {});
}
