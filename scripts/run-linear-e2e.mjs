// Creates a disposable app + D1/R2/KV store. Never loads deployment credentials.
import { cp, mkdtemp, symlink, writeFile, mkdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';

const source = resolve(import.meta.dirname, '..');
const root = await mkdtemp(join(tmpdir(), 'broadcast-linear-'));
const reservation = createServer();
await new Promise((resolve) => reservation.listen(0, '127.0.0.1', resolve));
const port = process.env.LINEAR_TEST_PORT ?? String(reservation.address().port);
await new Promise((resolve) => reservation.close(resolve));
const base = `http://127.0.0.1:${port}`;
const secret = () => randomBytes(32).toString('hex');
const operatorToken = secret();
const env = {
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    NODE_ENV: 'production',
    NODE_OPTIONS: '--max-old-space-size=1536',
    APP_BASE_URL: base,
    NEXT_PUBLIC_APP_BASE_URL: base,
    ADMIN_BOOTSTRAP_TOKEN: secret(),
    OUTPUT_CAPTURE_TOKEN: secret(),
    APP_ENCRYPTION_KEY: randomBytes(32).toString('base64'),
    DIRECT_OUTPUT_ENABLED: 'true',
    DIRECT_OUTPUT_ALLOWED_HOST: '127.0.0.1',
    ENCODER_CONTROL_TOKEN: secret(),
    LINEAR_ISOLATED_E2E: 'true',
    TELEGRAM_ENABLED: 'false',
    SLACK_ENABLED: 'false',
    NEXT_TELEMETRY_DISABLED: '1',
    CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV: 'false',
    E2E_OPERATOR_HANDLE: 'linear-test',
    E2E_OPERATOR_TOKEN: operatorToken,
    BROADCAST_PLANNER_BASE_URL: base,
};
await mkdir(join(root, 'scripts'), { recursive: true });
for (const entry of [
    'app',
    'components',
    'lib',
    'messages',
    'public',
    'drizzle',
    'e2e',
    'scripts/direct-output-worker.mjs',
    'scripts/encoder-policy.mjs',
    'scripts/check-private-encoder.mjs',
    'next.config.mjs',
    'i18n.ts',
    'middleware.ts',
    'tsconfig.json',
    'tailwind.config.ts',
    'postcss.config.mjs',
    'package.json',
    'playwright.config.ts',
]) {
    await cp(join(source, entry), join(root, entry), { recursive: true });
}
await symlink(join(source, 'node_modules'), join(root, 'node_modules'));
const nextConfig = await readFile(join(root, 'next.config.mjs'), 'utf8');
await writeFile(
    join(root, 'next.config.mjs'),
    nextConfig
        .replace("output: 'standalone',", 'output: undefined,')
        .replace('experimental: {', 'experimental: { cpus: 1,'),
);
await mkdir(join(root, '.open-next/assets'), { recursive: true });
await writeFile(
    join(root, 'wrangler.jsonc'),
    JSON.stringify({
        name: 'linear-e2e',
        main: '.open-next/worker.js',
        compatibility_date: '2026-04-15',
        compatibility_flags: ['nodejs_compat'],
        d1_databases: [
            {
                binding: 'DB',
                database_name: 'linear-e2e',
                database_id: randomUUID(),
                migrations_dir: './drizzle',
            },
        ],
        r2_buckets: [{ binding: 'MEDIA_BUCKET', bucket_name: 'linear-e2e-media' }],
        kv_namespaces: [{ binding: 'SLIDE_DATA_KV', id: randomBytes(16).toString('hex') }],
    }),
);
async function run(command, args, extraEnv = {}) {
    await new Promise((resolve, reject) => {
        const child = spawn(command, args, {
            cwd: root,
            env: { ...env, ...extraEnv },
            stdio: 'inherit',
        });
        child.on('error', reject);
        child.on('exit', (code) =>
            code === 0 ? resolve() : reject(new Error(`${command} exited ${code}`)),
        );
    });
}
const wrangler = join(source, 'node_modules/.bin/wrangler');
await run(wrangler, ['d1', 'migrations', 'apply', 'linear-e2e', '--local']);
const tokenHash = createHash('sha256').update(operatorToken).digest('hex');
await writeFile(
    join(root, 'seed.sql'),
    `INSERT INTO admin_operators(id,handle,display_name,role,token_hash,status,created_at,updated_at) VALUES('${randomUUID()}','linear-test','Linear Test','operator','${tokenHash}','active',datetime('now'),datetime('now'));`,
    { mode: 0o600 },
);
await run(wrangler, ['d1', 'execute', 'linear-e2e', '--local', '--file', 'seed.sql']);
await run('ffmpeg', [
    '-hide_banner',
    '-loglevel',
    'error',
    '-f',
    'lavfi',
    '-i',
    'color=c=blue:s=320x180:r=10',
    '-f',
    'lavfi',
    '-i',
    'sine=frequency=440:sample_rate=48000',
    '-t',
    '12',
    '-c:v',
    'libx264',
    '-threads',
    '1',
    '-preset',
    'ultrafast',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    join(root, 'public/linear-fixture.mp4'),
]);
const today = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
}).format(new Date());
const dayId = randomUUID(),
    slideId = randomUUID(),
    musicId = randomUUID();
const fixtureSql = `
INSERT INTO slide_assets(id,title,slide_type,content,status,metadata,created_at,updated_at) VALUES('${slideId}','Private linear channel','html','Receiver picture and sound test','ready','{}',datetime('now'),datetime('now'));
INSERT INTO media_assets(id,title,source_type,media_kind,asset_type,url,duration_seconds,status,playback_kind,metadata_status,playback_readiness_status,lifecycle_state,metadata,created_at,updated_at) VALUES('${musicId}','Test tone','uploaded','audio','music','${base}/linear-fixture.mp4',12,'ready','audio','ready','ready','reviewed','{}',datetime('now'),datetime('now'));
INSERT INTO operator_preferences(operator_id,key,value,updated_at) SELECT id,'music','{"enabled":true,"volume":50,"fade":"none"}',datetime('now') FROM admin_operators WHERE handle='linear-test';
INSERT INTO program_days(id,air_date,timezone,status,title,created_at,updated_at) VALUES('${dayId}','${today}','America/Los_Angeles','active','Private linear test',datetime('now'),datetime('now'));
INSERT INTO program_blocks(id,program_day_id,title,block_type,category,slide_id,start_time,start_time_seconds,duration_seconds,status,metadata,created_at,updated_at) VALUES('${randomUUID()}','${dayId}','Private test plate','slide','markets','${slideId}','00:00:00',0,86400,'ready','{}',datetime('now'),datetime('now'));
`;
await writeFile(join(root, 'fixtures.sql'), fixtureSql);
await run(wrangler, ['d1', 'execute', 'linear-e2e', '--local', '--file', 'fixtures.sql']);
await run(join(source, 'node_modules/.bin/next'), ['build']);
const server = spawn(
    join(source, 'node_modules/.bin/next'),
    ['start', '-p', port, '-H', '127.0.0.1'],
    { cwd: root, env, stdio: 'inherit' },
);
try {
    let ready = false;
    for (let attempt = 0; attempt < 90; attempt++) {
        if (server.exitCode !== null) throw new Error('Test server exited');
        if (
            await fetch(`${base}/admin/login`)
                .then((r) => r.ok)
                .catch(() => false)
        ) {
            ready = true;
            break;
        }
        await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    if (!ready) throw new Error('Test server did not become ready');
    for (const path of [
        '/admin',
        '/admin/assets',
        '/admin/calendar',
        '/admin/settings',
        '/admin/slides',
        `/admin/schedule/${today}`,
        `/admin/runbook/${today}`,
        '/admin/health',
        '/admin/output',
        '/api/output/direct',
        '/output/live',
        '/api/output/channel/state',
    ]) {
        const response = await fetch(`${base}${path}`, {
            headers: {
                Cookie: `broadcast-planner_admin_token=${env.ADMIN_BOOTSTRAP_TOKEN}; broadcast-planner_output_token=${env.OUTPUT_CAPTURE_TOKEN}`,
            },
            signal: AbortSignal.timeout(180000),
        });
        if (!response.ok) throw new Error(`Warmup failed for ${path}: ${response.status}`);
    }
    await run(
        join(source, 'node_modules/.bin/playwright'),
        ['test', 'admin-flows.spec.ts', 'linear-playback.spec.ts', '--workers=1'],
        { E2E_CHROMIUM_PATH: '/usr/bin/chromium' },
    );
    await run(process.execPath, ['scripts/check-private-encoder.mjs'], { ENCODER_APP_URL: base });
} finally {
    server.kill('SIGTERM');
    console.log(`Isolated test artifacts: ${root}`);
}
