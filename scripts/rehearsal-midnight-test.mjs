import { chromium } from 'playwright';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const secrets = Object.fromEntries(
    (
        await readFile(
            '/home/diego/.local/share/broadcast-planner-rehearsal/shared/access.txt',
            'utf8',
        )
    )
        .trim()
        .split('\n')
        .map((line) => {
            const split = line.indexOf(': ');
            return [line.slice(0, split), line.slice(split + 2)];
        }),
);
const base = process.env.REHEARSAL_TEST_URL ?? 'https://rehearsal-broadcast-planner.diegodella.ar';
const artifacts = process.env.REHEARSAL_ARTIFACTS ?? '/tmp/broadcast-planner-rehearsal-evidence';
await mkdir(artifacts, { recursive: true });
const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    headless: true,
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const context = await browser.newContext({
    baseURL: base,
    httpCredentials: { username: 'rehearsal', password: secrets['Private gate password'] },
    viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const evidence = [];
async function rehearsalSql(sql) {
    const { stdout } = await promisify(execFile)(
        './node_modules/.bin/wrangler',
        ['d1', 'execute', 'broadcast-planner-rehearsal-db', '--local', '--json', '--command', sql],
        { cwd: process.cwd(), maxBuffer: 1024 * 1024 },
    );
    return JSON.parse(stdout)[0].results;
}
async function api(path, body) {
    const csrf = (await context.cookies()).find((c) => c.name === 'broadcast-planner_csrf')?.value;
    const result = await context.request.post(path, {
        data: body,
        headers: { 'x-csrf-token': csrf ?? '' },
    });
    const data = await result.json();
    assert.equal(result.ok(), true, JSON.stringify(data));
    return data;
}
async function verifyPlayback(output, title, filename) {
    await output.waitForFunction(
        () => {
            const v = document.querySelector('video');
            return (
                v &&
                v.readyState >= 3 &&
                !v.paused &&
                v.getVideoPlaybackQuality().totalVideoFrames > 0
            );
        },
        { timeout: 30000 },
    );
    const state = await (await context.request.get('/api/output/channel/state')).json();
    assert.equal(state.kind, 'mp4');
    assert.ok(state.title.includes(title), state.title);
    const audio = await output.evaluate(async () => {
        const video = document.querySelector('video');
        const audioContext = new AudioContext();
        await audioContext.resume();
        const source = audioContext.createMediaElementSource(video);
        const analyser = audioContext.createAnalyser();
        source.connect(analyser);
        analyser.connect(audioContext.destination);
        const data = new Float32Array(analyser.fftSize);
        let peak = 0;
        for (let i = 0; i < 15; i++) {
            await new Promise((resolve) => setTimeout(resolve, 100));
            analyser.getFloatTimeDomainData(data);
            peak = Math.max(peak, ...data.map(Math.abs));
        }
        return {
            peak,
            frames: video.getVideoPlaybackQuality().totalVideoFrames,
            currentTime: video.currentTime,
            muted: video.muted,
        };
    });
    assert.ok(audio.peak > 0.001, 'No decoded audio signal');
    assert.equal(audio.muted, false);
    await output.screenshot({ path: `${artifacts}/${filename}.png` });
    evidence.push({
        checkpoint: filename,
        title: state.title,
        blockId: state.blockId,
        kind: state.kind,
        audio,
    });
}
try {
    await page.goto('/admin/login');
    await page.locator('input[name=handle]').fill('dubai-producer');
    await page.locator('input[name=token]').fill(secrets['Operator token']);
    await page.locator('form button').click();
    await page.waitForURL(/admin\/(calendar|program)/);
    await api('/api/rehearsal', { action: 'reset' });
    const proposal = await api('/api/planner/tomorrow', { action: 'propose' });
    await api('/api/planner/tomorrow', { action: 'approve', id: proposal.id });
    await api('/api/rehearsal', { action: 'clock', iso: '2026-12-11T07:55:00.000Z' });
    const output = await context.newPage();
    await output.goto('/api/output/session?return_to=/output/live');
    await output.getByRole('button', { name: /Start Output/ }).click();
    await output.waitForFunction(() => {
        const v = document.querySelector('video');
        return v && !v.paused && v.readyState >= 3;
    });
    const before = await (await context.request.get('/api/output/channel/state')).json();
    assert.equal(before.title, 'Rehearsal NIGHT');
    await api('/api/rehearsal', { action: 'clock', iso: '2026-12-11T07:59:55.000Z' });
    await output.waitForFunction(
        () => {
            const v = document.querySelector('video');
            return (
                v &&
                v.currentSrc.includes('10000000-0000-4000-8000-000000000004') &&
                !v.paused &&
                v.readyState >= 3
            );
        },
        null,
        { timeout: 45000 },
    );
    await verifyPlayback(output, 'FILL', 'continuous-midnight');
    await output.close();
    await api('/api/rehearsal', { action: 'reset' });
    await writeFile(`${artifacts}/continuous-results.json`, JSON.stringify(evidence, null, 2));
    console.log(
        'PASS: existing output tab crossed LA midnight from NIGHT to approved FILL, with decoded video and audio; no page reload.',
    );
} finally {
    await browser.close();
}
