import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const access = Object.fromEntries(
    (
        await readFile(
            '/home/diego/.local/share/broadcast-planner-rehearsal/shared/access.txt',
            'utf8',
        )
    )
        .trim()
        .split('\n')
        .map((line) => {
            const i = line.indexOf(': ');
            return [line.slice(0, i), line.slice(i + 2)];
        }),
);
const base = 'https://rehearsal-broadcast-planner.diegodella.ar';
const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
try {
    const context = await browser.newContext({
        baseURL: base,
        httpCredentials: { username: 'rehearsal', password: access['Private gate password'] },
    });
    await context.addCookies([
        {
            name: 'broadcast-planner_output_token',
            value: access['Capture token'],
            url: base,
            httpOnly: true,
            secure: true,
            sameSite: 'Lax',
        },
    ]);
    const page = await context.newPage();
    await page.goto('/output/live');
    await page.getByRole('button', { name: /Start Output/ }).click();
    await page.waitForFunction(() => {
        const v = document.querySelector('video');
        return (
            v && v.readyState >= 3 && !v.paused && v.getVideoPlaybackQuality().totalVideoFrames > 0
        );
    });
    const state = await (await context.request.get('/api/output/channel/state')).json();
    assert.equal(state.kind, 'mp4');
    assert.ok(state.blockId);
    const admin = await context.request.get('/admin/program', { maxRedirects: 0 });
    assert.equal(admin.status(), 307);
    assert.ok(admin.headers().location.includes('/admin/login'));
    const csrf = (await context.cookies()).find((c) => c.name === 'broadcast-planner_csrf')?.value;
    const mutation = await context.request.post('/api/planner/tomorrow', {
        data: { action: 'propose' },
        headers: { 'x-csrf-token': csrf ?? '' },
    });
    assert.equal(mutation.ok(), false);
    assert.match((await mutation.json()).error, /Unauthorized|Forbidden/);
    await writeFile(
        '/tmp/broadcast-planner-rehearsal-evidence/capture-access.json',
        JSON.stringify(
            {
                capturePlayback: 'passed without operator login',
                adminAccess: 'redirected to login',
                plannerMutation: 'denied',
                kind: state.kind,
                title: state.title,
            },
            null,
            2,
        ),
    );
    console.log(
        'PASS: independent capture access plays scheduled video; Program and planner mutations denied. No operator credentials used.',
    );
} finally {
    await browser.close();
}
