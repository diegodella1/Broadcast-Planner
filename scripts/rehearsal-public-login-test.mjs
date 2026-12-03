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
    const response = await context.request.get('/admin/program', { maxRedirects: 0 });
    assert.equal(response.status(), 307);
    assert.equal(response.headers().location, `${base}/admin/login?return_to=%2Fadmin%2Fprogram`);
    await page.goto('/admin/program');
    assert.equal(new URL(page.url()).origin, base);
    assert.equal(new URL(page.url()).pathname, '/admin/login');
    await page.locator('input[name=handle]').fill('dubai-producer');
    await page
        .locator('input[name=token]')
        .fill(secrets['Operator token'])
        .catch(() => {
            throw new Error('Credential input unavailable');
        });
    await page.locator('form button').click();
    await page.waitForURL(`${base}/admin/program`);
    await page.getByRole('region', { name: 'Prepare Tomorrow', exact: true }).waitFor();
    await writeFile(
        `${artifacts}/public-login.json`,
        JSON.stringify(
            {
                entry: `${base}/admin/program`,
                redirect: response.headers().location,
                operatorLogin: 'passed',
                publicOriginPreserved: true,
            },
            null,
            2,
        ),
    );
    console.log(
        'PASS: public Program entry redirects to public login; operator login returns to Program.',
    );
} finally {
    await browser.close();
}
