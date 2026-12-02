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
try {
    await page.goto('/admin/settings');
    await page.locator('input[name=handle]').fill('dubai-admin');
    await page
        .locator('input[name=token]')
        .fill(secrets['Admin token'])
        .catch(() => {
            throw new Error('Credential input unavailable');
        });
    await page.locator('form button').click();
    await page.waitForURL(`${base}/admin/settings`);
    const panel = page.getByRole('region', { name: 'Operations assistant settings' });
    async function save(form) {
        const refreshed = page.waitForResponse(
            (r) => r.url().endsWith('/api/assistant/settings') && r.request().method() === 'GET',
        );
        const saved = page.waitForResponse(
            (r) => r.url().endsWith('/api/assistant/settings') && r.request().method() === 'POST',
        );
        await form.getByRole('button', { name: 'Save configuration' }).click();
        assert.equal((await saved).ok(), true, 'Settings save must succeed');
        await (await refreshed).finished();
        await form.getByRole('button', { name: 'Save configuration' }).waitFor();
    }
    const fakeToken = 'synthetic-disabled-token-no-provider';
    for (const channel of ['telegram', 'slack']) {
        const form = panel
            .locator('form')
            .filter({ has: page.getByRole('heading', { name: new RegExp(channel, 'i') }) });
        await form.getByLabel('Bot token').fill(fakeToken);
        await form
            .getByLabel(/Private .* ID/)
            .fill(channel === 'telegram' ? '123456789' : 'C123456789');
        await form
            .getByLabel('Authorized user IDs (comma-separated)')
            .fill(channel === 'telegram' ? '123456789' : 'U123456789');
        if (channel === 'slack') await form.getByLabel('Workspace ID').fill('T123456789');
        await save(form);
        await form.getByText('Credential: configured', { exact: true }).waitFor();
        assert.equal(await form.getByLabel('Bot token').inputValue(), '');
        let response = await context.request.get('/api/assistant/settings');
        assert.equal(response.ok(), true);
        assert.equal((await response.text()).includes(fakeToken), false);
        await page.reload();
        await form.getByText('Credential: configured', { exact: true }).waitFor();
        assert.equal(await form.getByLabel('Enable this channel').isChecked(), false);
        await save(form);
        await panel.getByRole('status').filter({ hasText: 'configuration saved' }).waitFor();
        await form.getByRole('button', { name: 'Save configuration' }).waitFor();
        await form.getByText('Credential: configured', { exact: true }).waitFor();
        await form.getByLabel(/Remove stored token/).check();
        await form.getByLabel(/Private .* ID/).fill('');
        await form.getByLabel('Authorized user IDs (comma-separated)').fill('');
        if (channel === 'slack') await form.getByLabel('Workspace ID').fill('');
        await save(form);
        await form.getByText('Credential: not configured', { exact: true }).waitFor();
    }
    const final = await (await context.request.get('/api/assistant/settings')).json();
    assert.ok(final.every((c) => !c.enabled && !c.configured));
    const publicRuntime = await context.request.get('/api/assistant/runtime');
    assert.equal(publicRuntime.status(), 401);
    await page.screenshot({ path: `${artifacts}/assistant-settings.png`, fullPage: true });
    const operator = await browser.newContext({
        baseURL: base,
        httpCredentials: { username: 'rehearsal', password: secrets['Private gate password'] },
    });
    const op = await operator.newPage();
    await op.goto('/admin/settings');
    await op.locator('input[name=handle]').fill('dubai-producer');
    await op
        .locator('input[name=token]')
        .fill(secrets['Operator token'])
        .catch(() => {
            throw new Error('Credential input unavailable');
        });
    await op.locator('form button').click();
    await op.waitForURL(`${base}/admin/settings`);
    assert.equal((await operator.request.get('/api/assistant/settings')).status(), 403);
    const csrf = (await operator.cookies()).find((c) => c.name === 'broadcast-planner_csrf')?.value;
    const denied = await operator.request.post('/api/assistant/settings', {
        headers: { 'x-csrf-token': csrf ?? '' },
        data: { channel: 'telegram' },
    });
    assert.equal(denied.ok(), false);
    await writeFile(
        `${artifacts}/assistant-settings.json`,
        JSON.stringify(
            {
                adminSaveReloadRemove: 'passed for both channels',
                tokensReturned: false,
                operatorReadWrite: 'denied',
                publicRuntime: 'denied',
                finalChannels: final,
                externalMessagesSent: 0,
            },
            null,
            2,
        ),
    );
    console.log(
        'PASS: named admin saved/reloaded/removed both disabled configurations; tokens hidden; operator and public runtime denied. No external messages.',
    );
} finally {
    await browser.close();
}
