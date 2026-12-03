import { test, expect } from '@playwright/test';

test('decoded video recovers from a failed source and resumes the next block', async ({
    page,
    baseURL,
}) => {
    test.skip(process.env.LINEAR_ISOLATED_E2E !== 'true', 'requires disposable media fixtures');
    test.setTimeout(120000);
    await page.context().addCookies([
        {
            name: 'broadcast-planner_output_token',
            value: process.env.OUTPUT_CAPTURE_TOKEN!,
            url: baseURL!,
            httpOnly: true,
        },
    ]);
    const video = (id: string, url = '/linear-fixture.mp4') => ({
        kind: 'mp4',
        signature: `mp4:${id}`,
        blockId: id,
        assetId: id,
        title: id,
        url,
        startOffsetSeconds: 2,
        durationSeconds: 12,
        serverSeconds: 2,
        generatedAt: new Date().toISOString(),
        backgroundMusic: null,
        recovery: [
            {
                kind: 'slide',
                signature: 'backup',
                slideId: 'backup',
                blockId: null,
                title: 'Continuity backup',
                content: 'Private test',
                durationSeconds: 30,
                startOffsetSeconds: 0,
                generatedAt: new Date().toISOString(),
                serverSeconds: 0,
                backgroundMusic: null,
            },
        ],
    });
    let state = video('first');
    await page.route('**/api/output/channel/state*', (route) =>
        route.fulfill({ json: { ...state, generatedAt: new Date().toISOString() } }),
    );
    await page.goto('/output/live');
    await page.getByRole('button', { name: /Start Output/ }).click();
    await expect
        .poll(() =>
            page
                .locator('video')
                .first()
                .evaluate((el) => (el as HTMLVideoElement).readyState),
        )
        .toBeGreaterThanOrEqual(2);
    await expect
        .poll(() =>
            page
                .locator('video')
                .first()
                .evaluate((el) => (el as HTMLVideoElement).currentTime),
        )
        .toBeGreaterThan(2);
    await page.reload();
    await page.getByRole('button', { name: /Start Output/ }).click();
    await expect
        .poll(() =>
            page
                .locator('video')
                .first()
                .evaluate((el) => (el as HTMLVideoElement).currentTime),
        )
        .toBeGreaterThanOrEqual(2);
    state = video('broken', '/missing-linear-file.mp4');
    await expect(page.getByRole('heading', { name: 'Continuity backup' })).toBeVisible({
        timeout: 20000,
    });
    await expect
        .poll(() =>
            page.getByRole('heading', { name: 'Continuity backup' }).evaluate((heading) => {
                const bounds = heading.getBoundingClientRect();
                const visible = document
                    .elementsFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2)
                    .find((element) => getComputedStyle(element).opacity !== '0');

                return visible === heading || Boolean(visible && heading.contains(visible));
            }),
        )
        .toBe(true);
    await expect(page.getByTestId('output-root')).toHaveAttribute('data-output-state', 'fallback');
    state = video('next');
    await expect(page.getByTestId('output-root')).toHaveAttribute('data-media-state', 'playing', {
        timeout: 20000,
    });
    await expect(page.getByTestId('output-root')).toHaveAttribute('data-output-state', 'program');
    await page.screenshot({ path: 'test-results/linear-recovered-video.png' });
});
