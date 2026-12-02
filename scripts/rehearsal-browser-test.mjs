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
    for (let run = 1; run <= 2; run++) {
        await api('/api/rehearsal', { action: 'reset' });
        await page.goto('/admin/program');
        await page.getByText('Night program', { exact: true }).first().waitFor();
        await page.getByRole('button', { name: 'Detect gaps and propose' }).click();
        await page.getByText('Rules-only proposal. AI is disabled.').waitFor();
        await page.getByRole('button', { name: 'Preview candidate' }).first().click();
        await page.locator('video').evaluate((video) => video.play());
        await page.waitForFunction(() => document.querySelector('video')?.readyState >= 3);
        await page.getByRole('button', { name: 'Close preview' }).click();
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({ fullPage: true, path: `${artifacts}/run-${run}-proposal.png` });
        page.once('dialog', (dialog) => dialog.accept());
        await page.getByRole('button', { name: 'Approve additions atomically' }).click();
        await page.getByRole('status').filter({ hasText: 'Approved 2 blocks' }).waitFor();
        await page.waitForFunction(() =>
            [...document.querySelectorAll('li')].some(
                (li) =>
                    li.textContent.includes('FIXED AD') &&
                    li.textContent.includes('08:00:00') &&
                    li.textContent.includes('08:01:00'),
            ),
        );
        evidence.push({ run, fixedAd: '08:00:00–08:01:00 unchanged' });
        for (const [iso, title, checkpoint] of [
            ['2026-12-11T07:55:00.000Z', 'NIGHT', '2355'],
            ['2026-12-11T08:05:00.000Z', 'MORNING', '0005'],
        ]) {
            await page
                .getByRole('button', {
                    name: checkpoint === '2355' ? 'Dec 10 · 23:55 LA' : 'Dec 11 · 00:05 LA',
                })
                .click();
            await page
                .getByRole('status')
                .filter({ hasText: `Rehearsal clock: ${iso}` })
                .waitFor();
            const output = await context.newPage();
            await output.goto('/api/output/session?return_to=/output/live');
            await output.getByRole('button', { name: /Start Output/ }).click();
            await verifyPlayback(output, title, `run-${run}-${checkpoint}`);
            await output.close();
        }
        evidence.push({ run, operator: 'dubai-producer', role: 'operator', approved: 2 });
    }
    const audit = await context.newPage();
    await audit.goto('/admin/audit?action=program_day.tomorrow_approved');
    await audit.getByText('dubai-producer:operator', { exact: true }).first().waitFor();
    await audit.locator('pre').filter({ hasText: 'fixed_blocks_unchanged' }).first().waitFor();
    await audit.screenshot({ path: `${artifacts}/operator-audit.png`, fullPage: true });
    await audit.close();
    evidence.push({ audit: 'operator identity and added-block metadata visible in panel' });
    await api('/api/rehearsal', { action: 'reset' });
    await page.goto('/admin/program');
    const proposal = await api('/api/planner/tomorrow', { action: 'propose' });
    await rehearsalSql(
        "UPDATE program_blocks SET title='FIXED AD edited concurrently' WHERE block_type='ad'",
    );
    const csrf = (await context.cookies()).find((c) => c.name === 'broadcast-planner_csrf')?.value;
    const rejected = await context.request.post('/api/planner/tomorrow', {
        data: { action: 'approve', id: proposal.id },
        headers: { 'x-csrf-token': csrf },
    });
    assert.equal(rejected.status(), 409);
    assert.match((await rejected.json()).error, /Recalculate/);
    evidence.push({
        concurrentEdit: 'rejected without partial approval',
        blocks: await rehearsalSql('SELECT count(*) AS count FROM program_blocks'),
    });
    await rehearsalSql(
        "UPDATE media_assets SET lifecycle_state='rejected' WHERE asset_type='video'",
    );
    await page.getByRole('button', { name: 'Detect gaps and propose' }).click();
    await page
        .getByText(/No verified candidate fits/)
        .first()
        .waitFor();
    assert.equal(
        await page.getByRole('button', { name: 'Approve additions atomically' }).isDisabled(),
        true,
    );
    await page.screenshot({ fullPage: true, path: `${artifacts}/no-candidate.png` });
    evidence.push({ noCandidate: 'gaps remain pending; approval disabled' });
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Reset rehearsal' }).click();
    await page.getByText('Run the check to create a reviewable proposal.').waitFor();
    evidence.push({ pendingProposalReset: 'operator reset from panel succeeded' });
    await writeFile(`${artifacts}/results.json`, JSON.stringify(evidence, null, 2));
    console.log(
        'PASS: two browser runs, reset, preview, operator approval, expected blocks with decoded video and audio at 23:55/00:05. OBS receiver verification still manual.',
    );
} finally {
    await browser.close();
}
