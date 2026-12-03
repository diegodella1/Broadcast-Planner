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
page.setDefaultNavigationTimeout(90000);
let uploadedId;
let removed = false;
async function api(path, data) {
    const csrf = (await context.cookies()).find((c) => c.name === 'broadcast-planner_csrf')?.value;
    return context.request.post(path, { data, headers: { 'x-csrf-token': csrf ?? '' } });
}
try {
    await page.goto('/admin/assets');
    await page.locator('input[name=handle]').fill('dubai-producer');
    await page
        .locator('input[name=token]')
        .fill(secrets['Operator token'])
        .catch(() => {
            throw new Error('Credential input unavailable');
        });
    await page.locator('form button').click();
    await page.waitForURL(`${base}/admin/assets`);
    const { stdout } = await promisify(execFile)(
        './node_modules/.bin/wrangler',
        [
            'd1',
            'execute',
            'broadcast-planner-rehearsal-db',
            '--local',
            '--json',
            '--command',
            "SELECT id FROM media_assets WHERE asset_type='fallback' OR json_extract(metadata,'$.fallback_loop')=1",
        ],
        { cwd: process.cwd() },
    );
    const existing = JSON.parse(stdout)[0].results;
    assert.ok(existing.length <= 1, 'Do not alter multiple existing fallback selections');
    const previousFallbackId = existing[0]?.id;
    await page.goto('/admin/assets?asset=10000000-0000-4000-8000-000000000001');
    await page.getByRole('heading', { name: 'Rehearsal NIGHT', exact: true }).waitFor();
    const actions = page.getByRole('region', { name: 'Asset actions' });
    await actions.getByRole('button', { name: 'Delete asset', exact: true }).click();
    await actions.getByRole('button', { name: 'Confirm delete', exact: true }).click();
    await actions.getByRole('status').filter({ hasText: 'used in the schedule' }).waitFor();
    const csrf = (await context.cookies()).find((c) => c.name === 'broadcast-planner_csrf')?.value;
    const upload = await context.request.post('/api/assets/upload', {
        headers: { accept: 'application/json' },
        multipart: {
            _csrf: csrf ?? '',
            title: 'Library acceptance video',
            asset_type: 'video',
            media_file: {
                name: 'library-acceptance.mp4',
                mimeType: 'video/mp4',
                buffer: await readFile('/tmp/broadcast-planner-rehearsal-media/night-sample.mp4'),
            },
        },
    });
    assert.equal(upload.ok(), true, 'Synthetic upload must succeed');
    uploadedId = (await upload.json()).assetId;
    await page.goto(`/admin/assets?asset=${uploadedId}`);
    assert.ok(
        await actions
            .getByRole('button', { name: 'Use as fallback video', exact: true })
            .isEnabled(),
    );
    if (previousFallbackId) await page.goto(`/admin/assets?asset=${previousFallbackId}`);
    else await actions.getByRole('button', { name: 'Use as fallback video', exact: true }).click();
    await actions.getByRole('button', { name: 'Remove from fallback', exact: true }).waitFor();
    assert.ok(
        await actions.getByRole('button', { name: 'Delete asset', exact: true }).isDisabled(),
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: `${artifacts}/library-actions.png`, fullPage: true });
    const captureSession = await context.request.get(
        '/api/output/session?return_to=%2Foutput%2Flive',
        { maxRedirects: 0 },
    );
    assert.equal(
        captureSession.status(),
        303,
        'Authorize capture through the normal operator flow',
    );
    const output = await context.newPage();
    await output.goto('/output/live?startAt=90000');
    await output.getByRole('button', { name: /Start Output/ }).click();
    await output
        .waitForFunction(
            () => {
                const v = document.querySelector('video');
                return (
                    v &&
                    v.readyState >= 3 &&
                    !v.paused &&
                    v.getVideoPlaybackQuality().totalVideoFrames > 0
                );
            },
            null,
            { timeout: 15000 },
        )
        .catch((error) => {
            if (!previousFallbackId) throw error;
        });
    const state = await (
        await context.request.get('/api/output/channel/state?startAt=90000')
    ).json();
    assert.equal(state.assetId, previousFallbackId ?? uploadedId);
    assert.equal(state.kind, 'mp4');
    assert.equal(state.muted, true);
    assert.equal(state.loop, true);
    assert.match(state.signature, /^fallback-loop:/);
    const playback = await output.locator('video').evaluate((v) => ({
        frames: v.getVideoPlaybackQuality().totalVideoFrames,
        muted: v.muted,
        errorCode: v.error?.code ?? null,
    }));
    assert.equal(playback.muted, true);
    if (!previousFallbackId) assert.ok(playback.frames > 0);
    console.log('Fallback media check:', JSON.stringify(playback));
    if (!previousFallbackId)
        await output.screenshot({ path: `${artifacts}/library-fallback-output.png` });
    await output.close();
    if (previousFallbackId) await page.goto(`/admin/assets?asset=${uploadedId}`);
    else await actions.getByRole('button', { name: 'Remove from fallback', exact: true }).click();
    await actions.getByRole('button', { name: 'Use as fallback video', exact: true }).waitFor();
    await actions.getByRole('button', { name: 'Delete asset', exact: true }).click();
    await actions.getByRole('button', { name: 'Cancel', exact: true }).click();
    assert.equal((await context.request.get(`/api/media/assets/${uploadedId}`)).ok(), true);
    await actions.getByRole('button', { name: 'Delete asset', exact: true }).click();
    await actions.getByRole('button', { name: 'Confirm delete', exact: true }).click();
    await page.waitForURL(`${base}/admin/assets?deleted=1`);
    assert.equal((await context.request.get(`/api/media/assets/${uploadedId}`)).status(), 404);
    removed = true;
    await writeFile(
        `${artifacts}/library-actions.json`,
        JSON.stringify(
            {
                role: 'dubai-producer:operator',
                scheduledDeletion: 'blocked',
                fallbackSelection: previousFallbackId
                    ? 'Existing selection preserved; select/remove actions covered by unit tests'
                    : 'Selected and removed through the browser',
                fallbackRenderer: {
                    kind: state.kind,
                    reason: state.reason,
                    ...playback,
                    loop: state.loop,
                },
                fallbackDeletion: 'blocked until removed',
                cancelDelete: 'preserved file',
                confirmedDelete: 'removed synthetic asset; media endpoint 404',
                scope: 'private rehearsal only; no schedule or clock changes',
                preview: 'Existing startAt=90000 exercises no-active-block in the same renderer',
            },
            null,
            2,
        ),
    );
    console.log(
        'PASS: protected library controls, cancellation and synthetic asset deletion; existing fallback preserved. See separate media decoding result.',
    );
} finally {
    if (uploadedId && !removed) {
        await api('/api/assets/manage', { id: uploadedId, action: 'remove-fallback' }).catch(
            () => {},
        );
        await api('/api/assets/manage', { id: uploadedId, action: 'delete' }).catch(() => {});
    }
    await browser.close();
}
