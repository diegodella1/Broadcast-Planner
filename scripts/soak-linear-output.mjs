import { chromium } from 'playwright';
import { mkdir, appendFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const base = process.env.LINEAR_SOAK_URL;
if (!base || !['127.0.0.1', 'localhost'].includes(new URL(base).hostname)) {
    throw new Error('Set LINEAR_SOAK_URL to the isolated loopback installation');
}
const hours = Number(process.env.LINEAR_SOAK_HOURS ?? 24);
if (!Number.isFinite(hours) || hours <= 0) throw new Error('Invalid soak duration');
const artifacts = resolve(process.env.LINEAR_SOAK_ARTIFACTS ?? `/tmp/linear-soak-${Date.now()}`);
await mkdir(artifacts, { recursive: true });
const browser = await chromium.launch({
    executablePath: process.env.E2E_CHROMIUM_PATH ?? '/usr/bin/chromium',
    headless: true,
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
if (process.env.OUTPUT_CAPTURE_TOKEN) {
    await page.context().addCookies([
        {
            name: 'broadcast-planner_output_token',
            value: process.env.OUTPUT_CAPTURE_TOKEN,
            url: base,
            httpOnly: true,
        },
    ]);
}
const dates = new Set();
page.on('response', async (response) => {
    if (new URL(response.url()).pathname !== '/api/output/channel/state') return;
    const state = await response.json().catch(() => null);
    if (state?.airDate) dates.add(state.airDate);
});
let samples = 0,
    failures = 0,
    previousFrames = -1;
const started = Date.now();
try {
    await page.goto(new URL('/output/live', base).toString());
    await page.getByRole('button', { name: /Start Output/ }).click();
    await page.screenshot({ path: `${artifacts}/start.png` });
    do {
        await page.waitForTimeout(15000);
        const sample = await page.evaluate(() => {
            const root = document.querySelector('[data-testid="output-root"]');
            const video = document.querySelector('video');
            return {
                state: root?.getAttribute('data-output-state'),
                media: root?.getAttribute('data-media-state'),
                frames: video?.getVideoPlaybackQuality().totalVideoFrames ?? 0,
                src: video?.currentSrc ? true : false,
                emergency: Boolean(document.querySelector('[data-emergency-slate="true"]')),
            };
        });
        const failed =
            sample.emergency ||
            sample.media === 'errored' ||
            (sample.src && sample.media === 'playing' && sample.frames === previousFrames);
        if (failed) failures++;
        previousFrames = sample.frames;
        samples++;
        await appendFile(
            `${artifacts}/samples.jsonl`,
            JSON.stringify({ at: new Date().toISOString(), ...sample, failed }) + '\n',
        );
        if (samples % 4 === 0) console.log(`Soak: ${samples} samples, ${failures} failures`);
    } while (Date.now() - started < hours * 3600000);
    await page.screenshot({ path: `${artifacts}/end.png` });
} finally {
    await browser.close();
    const crossedMidnight = dates.size > 1;
    const passed = failures === 0 && samples > 0 && (hours < 24 || crossedMidnight);
    await writeFile(
        `${artifacts}/summary.json`,
        JSON.stringify(
            {
                hours,
                elapsedMs: Date.now() - started,
                samples,
                failures,
                dates: [...dates],
                crossedMidnight,
                passed,
                audioAcceptance:
                    'Requires receiver audio measurement; browser frame checks do not certify audio.',
            },
            null,
            2,
        ),
    );
    console.log(`Soak artifacts: ${artifacts}`);
    if (!passed) process.exitCode = 1;
}
