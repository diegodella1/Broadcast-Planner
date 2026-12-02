import { afterEach, expect, it, vi } from 'vitest';
import { GET, POST } from './route';
const mocks = vi.hoisted(() => ({ role: vi.fn(), csrf: vi.fn(), save: vi.fn(), list: vi.fn() }));
vi.mock('@/lib/auth/auth', () => ({ requireRole: mocks.role }));
vi.mock('@/lib/auth/csrf', () => ({ verifyCsrfToken: mocks.csrf }));
vi.mock('@/lib/assistant/operations/settings', () => ({
    allChannelSettings: mocks.list,
    saveChannelSettings: mocks.save,
}));
afterEach(() => vi.resetAllMocks());
it('denies operator access before reading or saving settings', async () => {
    mocks.role.mockRejectedValue(new Error('Forbidden'));
    expect((await GET()).status).toBe(403);
    expect((await POST(new Request('https://test.invalid', { method: 'POST' }))).ok).toBe(false);
    expect(mocks.role).toHaveBeenCalledWith(['admin']);
    expect(mocks.list).not.toHaveBeenCalled();
    expect(mocks.save).not.toHaveBeenCalled();
});
it('requires CSRF even for an admin', async () => {
    mocks.role.mockResolvedValue({ handle: 'admin', role: 'admin' });
    mocks.csrf.mockRejectedValue(new Error('Invalid CSRF'));
    expect((await POST(new Request('https://test.invalid', { method: 'POST' }))).ok).toBe(false);
    expect(mocks.save).not.toHaveBeenCalled();
});
