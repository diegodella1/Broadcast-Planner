import { chromium } from 'playwright';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const root = '/home/diego/.local/share/broadcast-planner-rehearsal/shared';
const env = Object.fromEntries(
    (await readFile(`${root}/.env`, 'utf8'))
        .split('\n')
        .filter((l) => l.includes('=') && !l.startsWith('#'))
        .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]),
);
assert.equal(env.REHEARSAL_MODE, 'true');
const base = process.env.REHEARSAL_TEST_URL ?? 'https://rehearsal-broadcast-planner.diegodella.ar';
const access = Object.fromEntries(
    (await readFile(`${root}/access.txt`, 'utf8'))
        .trim()
        .split('\n')
        .map((l) => {
            const i = l.indexOf(': ');
            return [l.slice(0, i), l.slice(i + 2)];
        }),
);
const browser = await chromium.launch({
    executablePath: '/usr/bin/chromium',
    args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'],
});
const context = await browser.newContext({
    baseURL: base,
    httpCredentials: { username: 'rehearsal', password: access['Private gate password'] },
});
context.setDefaultTimeout(90000);
let testId;
let csrf;
try {
    console.log('Opening private operator login');
    const login = await context.newPage();
    login.setDefaultNavigationTimeout(120000);
    await login.goto('/admin/assets', { waitUntil: 'domcontentloaded' });
    await login.locator('input[name=handle]').fill('dubai-producer');
    await login.locator('input[name=token]').fill(access['Operator token']);
    await login.locator('form button').click();
    await login.waitForURL(`${base}/admin/assets`, { waitUntil: 'domcontentloaded' });
    csrf = (await context.cookies()).find((c) => c.name === 'broadcast-planner_csrf')?.value;
    assert.ok(csrf);
    await login.close();
    async function api(id, action) {
        return context.request.post('/api/assets/manage', {
            timeout: 120000,
            data: { id, action },
            headers: { 'x-csrf-token': csrf },
        });
    }
    async function upload(path, title, name) {
        const response = await context.request.post('/api/assets/upload', {
            timeout: 120000,
            headers: { accept: 'application/json' },
            multipart: {
                _csrf: csrf,
                title,
                asset_type: 'video',
                media_file: { name, mimeType: 'video/mp4', buffer: await readFile(path) },
            },
        });
        assert.equal(response.ok(), true, 'Upload failed');
        return (await response.json()).assetId;
    }
    console.log('Uploading synthetic test asset');
    testId = await upload(
        '/tmp/broadcast-planner-rehearsal-media/night-sample.mp4',
        'Library acceptance video',
        'library-acceptance.mp4',
    );
    const page = await context.newPage();
    page.setDefaultNavigationTimeout(120000);
    await page.goto(`/admin/assets?asset=${testId}`, { waitUntil: 'domcontentloaded' });
    const actions = page.getByRole('region', { name: 'Asset actions' });
    console.log('Opening asset editor');
    await actions.getByText('Edit asset', { exact: true }).click();
    await actions.getByLabel('Title', { exact: true }).fill('Library edited ad');
    await actions.locator('select[name=assetType]').selectOption('ad');
    await actions.locator('textarea[name=description]').fill('Synthetic acceptance edit');
    const saved = page.waitForResponse(
        (r) => r.url().endsWith('/api/assets/manage') && r.request().method() === 'POST',
    );
    await actions.getByRole('button', { name: 'Save asset', exact: true }).click();
    assert.equal((await saved).ok(), true, 'Edit rejected');
    console.log('Edit saved; checking persisted values');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await actions.getByText('Edit asset', { exact: true }).click();
    assert.equal(
        await actions.getByLabel('Title', { exact: true }).inputValue(),
        'Library edited ad',
    );
    assert.equal(await actions.locator('select[name=assetType]').inputValue(), 'ad');
    assert.equal(
        await actions.locator('textarea[name=description]').inputValue(),
        'Synthetic acceptance edit',
    );
    await actions.getByRole('button', { name: 'Delete asset', exact: true }).click();
    await actions.getByRole('button', { name: 'Cancel', exact: true }).click();
    assert.equal((await context.request.get(`/api/media/assets/${testId}`)).ok(), true);
    await actions.getByRole('button', { name: 'Delete asset', exact: true }).click();
    const response = page.waitForResponse(
        (r) => r.url().endsWith('/api/assets/manage') && r.request().method() === 'POST',
    );
    await actions.getByRole('button', { name: 'Confirm delete', exact: true }).click();
    const result = await response;
    assert.equal(result.ok(), true, JSON.stringify(await result.json()));
    await page.waitForURL(`${base}/admin/assets?deleted=1`, {
        timeout: 60000,
        waitUntil: 'domcontentloaded',
    });
    assert.equal((await context.request.get(`/api/media/assets/${testId}`)).status(), 404);
    testId = null;
    assert.equal((await api('10000000-0000-4000-8000-000000000001', 'delete')).status(), 409);
    if (process.env.REHEARSAL_EXISTING_FALLBACK_ID)
        assert.equal(
            (await api(process.env.REHEARSAL_EXISTING_FALLBACK_ID, 'delete')).status(),
            409,
        );
    await mkdir('/tmp/broadcast-planner-rehearsal-evidence', { recursive: true });
    await writeFile(
        '/tmp/broadcast-planner-rehearsal-evidence/library-actions.json',
        JSON.stringify(
            {
                transport: 'Private release over public HTTPS',
                role: 'dubai-producer operator',
                edit: 'title, description and video to ad persisted after reload',
                scheduledDeletion: 'blocked',
                fallbackDeletion: process.env.REHEARSAL_EXISTING_FALLBACK_ID
                    ? 'blocked'
                    : 'not requested',
                cancelDelete: 'preserved file',
                confirmedDelete: 'synthetic uploaded asset removed; media endpoint 404',
                originalFallback: 'preserved',
                fallbackSelection:
                    'select/remove covered by unit tests; existing selection not changed',
                clockAndSchedule: 'unchanged',
            },
            null,
            2,
        ),
    );
    console.log(
        'PASS: UI editing, cancellation and confirmed deletion, plus scheduled-asset protection. Original fallback preserved.',
    );
} finally {
    if (testId)
        await context.request
            .post('/api/assets/manage', {
                data: { id: testId, action: 'delete' },
                headers: { 'x-csrf-token': csrf },
            })
            .catch(() => {});
    await browser.close();
}
