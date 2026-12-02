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
    it('fails closed unless channel, chat and user are independently authorized', () => {
        expect(() => requireChannel('telegram', '1', '2')).toThrow();
        vi.stubEnv('TELEGRAM_ENABLED', 'true');
        vi.stubEnv('TELEGRAM_ALLOWED_CHAT', '1');
        vi.stubEnv('TELEGRAM_ALLOWED_USERS', '2');
        expect(() => requireChannel('telegram', '1', '2')).not.toThrow();
        expect(() => requireChannel('telegram', '1', '3')).toThrow();
        expect(() => requireChannel('telegram', '9', '2')).toThrow();
        expect(() => requireChannel('slack', '1', '2')).toThrow();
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
