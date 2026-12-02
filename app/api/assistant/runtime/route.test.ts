import { afterEach, expect, it, vi } from 'vitest';
import { GET } from './route';
const mocks = vi.hoisted(() => ({ authorized: vi.fn(), runtime: vi.fn() }));
vi.mock('@/lib/assistant/operations/service', () => ({ assistantAuthorized: mocks.authorized }));
vi.mock('@/lib/assistant/operations/settings', () => ({ runtimeSettings: mocks.runtime }));
afterEach(() => vi.resetAllMocks());
it('never exposes runtime credentials through a public host, even with control authentication', async () => {
    mocks.authorized.mockReturnValue(true);
    expect(
        (await GET(new Request('https://public.invalid', { headers: { host: 'public.invalid' } })))
            .status,
    ).toBe(401);
    expect(mocks.runtime).not.toHaveBeenCalled();
});
it('requires the separate control token locally and disables caching', async () => {
    const request = new Request('http://127.0.0.1:3496', { headers: { host: '127.0.0.1:3496' } });
    mocks.authorized.mockReturnValue(false);
    expect((await GET(request)).status).toBe(401);
    mocks.authorized.mockReturnValue(true);
    mocks.runtime.mockResolvedValue([{ channel: 'telegram', enabled: false }]);
    const response = await GET(request);
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
});
