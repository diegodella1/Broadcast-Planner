import { afterEach, describe, expect, it, vi } from 'vitest';
import { assistantAuthorized, requireChannel, claimDelivery, recordDelivery } from './service';
const { first, bind, prepare } = vi.hoisted(() => {
    const first = vi.fn();
    const run = vi.fn();
    const bind = vi.fn(() => ({ first, run }));
    const prepare = vi.fn(() => ({ bind }));

    return { first, run, bind, prepare };
});
vi.mock('../../db/client', () => ({ getAtomicDb: async () => ({ prepare }) }));
afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
});
describe('assistant capability boundary', () => {
    it('requires a separate long control token and rejects malformed token bytes', () => {
        vi.stubEnv('ASSISTANT_CONTROL_TOKEN', 'a'.repeat(32));
        expect(assistantAuthorized(new Request('https://test.invalid'))).toBe(false);
        expect(
            assistantAuthorized(
                new Request('https://test.invalid', {
                    headers: { authorization: `Bearer ${'é'.repeat(32)}` },
                }),
            ),
        ).toBe(false);
        expect(
            assistantAuthorized(
                new Request('https://test.invalid', {
                    headers: { authorization: `Bearer ${'a'.repeat(32)}` },
                }),
            ),
        ).toBe(true);
    });
    it('fails closed unless saved channel, chat, user and revision are authorized', async () => {
        first.mockResolvedValueOnce(null);
        await expect(requireChannel('telegram', '1', '2')).rejects.toThrow();
        first.mockResolvedValue({
            public_config: JSON.stringify({ revision: 'rev1', chat: '1', users: ['2'] }),
            status: 'enabled',
            encrypted_secret: 'encrypted',
        });
        await expect(requireChannel('telegram', '1', '2', 'rev1')).resolves.toBeUndefined();
        await expect(requireChannel('telegram', '1', '3', 'rev1')).rejects.toThrow();
        await expect(requireChannel('telegram', '9', '2', 'rev1')).rejects.toThrow();
        await expect(requireChannel('telegram', '1', '2', 'rev0')).rejects.toThrow();
    });
    it('duplicate claims do not authorize a second send and receipts contain no secrets', async () => {
        first.mockResolvedValueOnce({ id: 'event' }).mockResolvedValueOnce(null);
        expect(await claimDelivery('event', 'telegram')).toBe(true);
        expect(await claimDelivery('event', 'telegram')).toBe(false);
        await recordDelivery('event', 'telegram', false);
        expect(bind).toHaveBeenLastCalledWith('failed', expect.any(String), 'event', 'telegram');
        expect(prepare).toHaveBeenLastCalledWith(expect.stringContaining("status='claimed'"));
    });
});
