import { expect, test } from '@playwright/test';

test.setTimeout(180_000);

const e2eOperator = {
    handle: process.env.E2E_OPERATOR_HANDLE ?? '',
    token: process.env.E2E_OPERATOR_TOKEN ?? '',
};

test('named operator can log in and reach the dashboard', async ({ page }) => {
    test.skip(!e2eOperator.handle || !e2eOperator.token, 'requires isolated D1 operator fixture');
    await page.goto('/admin/login', { waitUntil: 'domcontentloaded' });
    await page.getByRole('textbox', { name: /operator handle/i }).fill(e2eOperator.handle);
    await page.getByRole('textbox', { name: 'Token', exact: true }).fill(e2eOperator.token);
    await page.getByRole('button', { name: /sign in|login|ingresar/i }).click();
    await expect(page).toHaveURL(/\/admin\/calendar/, { timeout: 60_000 });
    await page.goto('/admin', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('main')).toBeVisible();
});

test.describe('authenticated admin flows', () => {
    test.beforeEach(async ({ page, baseURL }) => {
        test.skip(!process.env.ADMIN_BOOTSTRAP_TOKEN, 'requires ADMIN_BOOTSTRAP_TOKEN');
        await page.context().addCookies([
            {
                name: 'broadcast-planner_admin_token',
                value: process.env.ADMIN_BOOTSTRAP_TOKEN!,
                url: baseURL ?? 'http://127.0.0.1:3451',
                httpOnly: true,
                sameSite: 'Lax',
            },
        ]);
    });

    test('operator can open core production pages', async ({ page }) => {
        for (const path of [
            '/admin/assets',
            '/admin/settings',
            '/admin/calendar',
            '/admin/runbook',
            '/admin/output',
            '/admin/health',
        ]) {
            await page.goto(path, { waitUntil: 'domcontentloaded' });
            await expect(page.getByRole('main')).toBeVisible();
        }
    });

    test('admin workspace remains usable at tablet width', async ({ page }) => {
        await page.setViewportSize({ width: 1024, height: 900 });
        await page.goto('/admin/assets', { waitUntil: 'domcontentloaded' });

        await expect(page.getByRole('navigation', { name: 'Admin sections' })).toBeVisible();
        await expect(page.getByText('Asset inspector')).toBeVisible();
        const overflow = await page.evaluate(
            () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow).toBeLessThanOrEqual(1);
    });

    test('output page exposes control and health surfaces', async ({ page }) => {
        await page.goto('/admin/output');
        await expect(
            page.getByText(/Browser Output|Live Browser Output|OBS|vMix/i).first(),
        ).toBeVisible();
        await page
            .getByText(/Advanced interventions|Intervenciones avanzadas/, { exact: true })
            .click();
        await expect(page.getByText(/Stop broadcast|Detener broadcast/i).first()).toBeVisible();
    });

    test('admin health reports integration readiness', async ({ page }) => {
        await page.goto('/admin/health');
        await expect(page.getByRole('main')).toBeVisible();
        await expect(page.getByText(/Storage/i).first()).toBeVisible();
        await expect(page.getByText(/Media metadata/i).first()).toBeVisible();
        // Provider availability is configuration-dependent; storage and output remain mandatory.
        await expect(page.getByText(/Output/i).first()).toBeVisible();
    });

    test('operator path covers library, schedule, runbook, Reuters override and stop controls', async ({
        page,
    }) => {
        const today = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'America/Los_Angeles',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
        }).format(new Date());

        for (const path of [
            '/admin/assets',
            '/admin/settings',
            `/admin/schedule/${today}`,
            `/admin/runbook/${today}`,
            '/admin/output',
            '/admin/health',
        ]) {
            await page.goto(path, { waitUntil: 'domcontentloaded' });
            await expect(page.getByRole('main')).toBeVisible();
        }
        await page.goto('/admin/output', { waitUntil: 'domcontentloaded' });
        await page
            .getByText(/Advanced interventions|Intervenciones avanzadas/, { exact: true })
            .click();
        await expect(page.getByPlaceholder(/HLS/i)).toBeVisible();
        await expect(page.getByRole('button', { name: /Set Reuters live/i })).toBeVisible();
        await expect(
            page.getByRole('button', { name: /Stop broadcast|Detener broadcast/i }),
        ).toBeVisible();
    });
});

test('linear navigation preserves date and exposes both output paths', async ({
    page,
    baseURL,
}) => {
    test.skip(!process.env.ADMIN_BOOTSTRAP_TOKEN, 'requires isolated authentication');
    await page.context().addCookies([
        {
            name: 'broadcast-planner_admin_token',
            value: process.env.ADMIN_BOOTSTRAP_TOKEN!,
            url: baseURL!,
            httpOnly: true,
        },
    ]);
    await page.goto('/admin/prepare?date=2026-12-15');
    await expect(page).toHaveURL(/admin\/assets\?date=2026-12-15/);
    await page.getByRole('link', { name: 'Graphics & Plates', exact: true }).click();
    await expect(page).toHaveURL(/admin\/slides\?date=2026-12-15/, { timeout: 60_000 });
    await page.goto('/admin/output?tab=direct');
    await expect(page.getByRole('heading', { name: 'Direct RTMP / RTMPS output' })).toBeVisible();
    await page.getByRole('link', { name: 'OBS / vMix', exact: true }).click();
    await expect(page).toHaveURL(/tab=browser/, { timeout: 60_000 });
    await page.context().addCookies([{ name: 'NEXT_LOCALE', value: 'es', url: baseURL! }]);
    await page.reload();
    await expect(page.getByRole('link', { name: 'Contenido', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Emisión', exact: true })).toBeVisible();
    await page.screenshot({ path: 'test-results/linear-output-es.png', fullPage: true });
    await page.goto('/admin/assets');
    await expect(page.getByRole('heading', { name: 'Biblioteca de contenido' })).toBeVisible();
    await page.screenshot({ path: 'test-results/linear-content-es.png', fullPage: true });
});
