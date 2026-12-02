import { afterEach, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from '../../middleware';
afterEach(() => vi.unstubAllEnvs());
it('keeps unauthenticated admin redirects on the public origin behind a public reverse proxy', () => {
    vi.stubEnv('ADMIN_BOOTSTRAP_TOKEN', 'configured');
    vi.stubEnv('REHEARSAL_MODE', 'false');
    vi.stubEnv('APP_BASE_URL', 'https://rehearsal-broadcast-planner.diegodella.ar');
    const request = new NextRequest('https://localhost:3496/admin/program?date=2026-12-11', {
        headers: {
            host: 'rehearsal-broadcast-planner.diegodella.ar',
            'x-forwarded-proto': 'https',
        },
    });
    const response = middleware(request);
    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe(
        'https://rehearsal-broadcast-planner.diegodella.ar/admin/login?return_to=%2Fadmin%2Fprogram%3Fdate%3D2026-12-11',
    );
});
it('keeps legacy path redirects on the requested public origin', () => {
    vi.stubEnv('REHEARSAL_MODE', 'false');
    vi.stubEnv('APP_BASE_URL', 'https://rehearsal-broadcast-planner.diegodella.ar');
    const response = middleware(
        new NextRequest('https://localhost:3496/broadcast-planner/admin/program', {
            headers: { host: 'rehearsal-broadcast-planner.diegodella.ar' },
        }),
    );
    expect(response.headers.get('location')).toBe(
        'https://rehearsal-broadcast-planner.diegodella.ar/admin/program',
    );
});
