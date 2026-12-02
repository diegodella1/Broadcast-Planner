// Fault injection only: a local endpoint that never responds, not an AI model.
import http from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const envFile = '/home/diego/.local/share/broadcast-planner-rehearsal/shared/.env';
const original = await readFile(envFile, 'utf8');
assert.match(original, /^REHEARSAL_MODE=true$/m);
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
const server = http.createServer(() => {});
await new Promise((resolve) => server.listen(11435, '127.0.0.1', resolve));
let browser;
async function restart() {
    await promisify(execFile)('sudo', [
        'systemctl',
        'restart',
        'broadcast-planner-rehearsal.service',
    ]);
    for (let i = 0; i < 40; i++) {
        try {
            if ((await fetch('http://127.0.0.1:3496/admin/login')).ok) return;
        } catch {}
        await new Promise((resolve) => setTimeout(resolve, 500));
    }
    throw new Error('Rehearsal did not become ready');
}
try {
    await writeFile(
        envFile,
        original.replace(/^PLANNER_AI_MODE=.*$/m, 'PLANNER_AI_MODE=local') +
            '\nPLANNER_AI_MODEL=timeout-fixture\nPLANNER_AI_URL=http://127.0.0.1:11435/v1/chat/completions\nPLANNER_AI_TIMEOUT_MS=100\n',
    );
    await restart();
    browser = await chromium.launch({
        executablePath: '/usr/bin/chromium',
        args: ['--no-sandbox'],
    });
    const context = await browser.newContext({
        baseURL: 'https://rehearsal-broadcast-planner.diegodella.ar',
        httpCredentials: { username: 'rehearsal', password: access['Private gate password'] },
    });
    const page = await context.newPage();
    await page.goto('/admin/login');
    await page.locator('input[name=handle]').fill('dubai-producer');
    await page.locator('input[name=token]').fill(access['Operator token']);
    await page.locator('form button').click();
    await page.waitForURL(/admin\/(calendar|program)/);
    await page.goto('/admin/program');
    await page.getByRole('button', { name: 'Detect gaps and propose' }).click();
    await page
        .getByText('AI unavailable. Validated rules still generated this proposal.')
        .waitFor();
    assert.equal(
        await page.getByRole('button', { name: 'Approve additions atomically' }).isEnabled(),
        true,
    );
    assert.equal(
        await page.getByRole('link', { name: 'Edit tomorrow manually' }).isVisible(),
        true,
    );
    await page.screenshot({
        path: '/tmp/broadcast-planner-rehearsal-evidence/provider-timeout.png',
    });
    console.log(
        'PASS: browser proposal remains available after local provider timeout; manual editing remains accessible. No real AI provider used.',
    );
} finally {
    await browser?.close();
    server.closeAllConnections();
    server.close();
    await writeFile(envFile, original);
    await restart();
}
