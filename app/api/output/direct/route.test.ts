import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

const mocks = vi.hoisted(() => ({
    role: 'admin',
    control: vi.fn(),
    csrf: vi.fn(),
}));
vi.mock('@/lib/auth/auth', () => ({
    requireRole: vi.fn(async () => ({ handle: 'test', role: mocks.role })),
}));
vi.mock('@/lib/auth/csrf', () => ({ verifyCsrfToken: mocks.csrf }));
vi.mock('@/lib/output/direct-output', () => ({
    directStatus: vi.fn(),
    controlDirect: mocks.control,
}));

describe('direct output destination permissions', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.role = 'admin';
        mocks.control.mockResolvedValue({ enabled: true, desired: 'stopped' });
    });
    const request = (body: object) =>
        new Request('http://localhost/api/output/direct', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        });
    const destination = {
        action: 'configure',
        endpoint: 'rtmps://receiver.test/live',
        key: 'private-key',
    };

    it('allows an admin to save without starting output', async () => {
        const response = await POST(request(destination));
        expect(response.status).toBe(200);
        expect(mocks.csrf).toHaveBeenCalled();
        expect(mocks.control).toHaveBeenCalledExactlyOnceWith(destination, 'test:admin');
        expect(await response.json()).toMatchObject({ desired: 'stopped', canConfigure: true });
    });
    it('rejects an operator changing the destination', async () => {
        mocks.role = 'operator';
        expect((await POST(request(destination))).status).toBe(403);
        expect(mocks.control).not.toHaveBeenCalled();
    });
    it('preserves operator stop control', async () => {
        mocks.role = 'operator';
        expect((await POST(request({ action: 'stop' }))).status).toBe(200);
        expect(mocks.control).toHaveBeenCalledWith({ action: 'stop' }, 'test:operator');
    });
    it('rejects mutations when CSRF verification fails', async () => {
        mocks.csrf.mockRejectedValueOnce(new Error('Invalid CSRF'));
        expect((await POST(request(destination))).status).toBe(409);
        expect(mocks.control).not.toHaveBeenCalled();
    });
});
