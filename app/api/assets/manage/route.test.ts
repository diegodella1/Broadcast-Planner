import { afterEach, expect, it, vi } from 'vitest';
import { POST } from './route';
const mocks = vi.hoisted(() => ({ role: vi.fn(), csrf: vi.fn(), action: vi.fn() }));
vi.mock('@/lib/auth/auth', () => ({ requireRole: mocks.role }));
vi.mock('@/lib/auth/csrf', () => ({ verifyCsrfToken: mocks.csrf }));
vi.mock('@/lib/media/library-actions', () => ({ libraryAction: mocks.action }));
afterEach(() => vi.resetAllMocks());
const request = () =>
    new Request('https://test.invalid/api/assets/manage', {
        method: 'POST',
        body: JSON.stringify({ id: 'asset-1', action: 'delete' }),
    });
it('requires operator authentication before any mutation', async () => {
    mocks.role.mockRejectedValue(new Error('Unauthorized'));
    expect((await POST(request())).status).toBe(403);
    expect(mocks.action).not.toHaveBeenCalled();
});
it('requires CSRF even for an authenticated operator', async () => {
    mocks.csrf.mockRejectedValue(new Error('CSRF'));
    expect((await POST(request())).status).toBe(403);
    expect(mocks.action).not.toHaveBeenCalled();
});
it('passes validated actions and returns a conflict when an asset is in use', async () => {
    mocks.action.mockRejectedValue(new Error('Asset in use'));
    expect((await POST(request())).status).toBe(409);
    expect(mocks.role).toHaveBeenCalledWith(['admin', 'operator']);
    expect(mocks.action).toHaveBeenCalledWith({ id: 'asset-1', action: 'delete' });
});
