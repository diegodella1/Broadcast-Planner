import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { nextBroadcastDate, operationalNow, setRehearsalClock } from './clock';
const mocks = vi.hoisted(() => ({ first: vi.fn() }));
vi.mock('../db/client', () => ({
    getAtomicDb: async () => ({ prepare: () => ({ bind: () => ({ first: mocks.first }) }) }),
}));
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
});
describe('isolated rehearsal clock', () => {
    it('uses the real clock outside rehearsal and refuses a checkpoint', async () => {
        vi.stubEnv('REHEARSAL_MODE', 'false');
        vi.setSystemTime(new Date('2026-12-02T12:00:00Z'));
        expect((await operationalNow()).toISOString()).toBe('2026-12-02T12:00:00.000Z');
        await expect(setRehearsalClock('2026-12-11T08:05:00.000Z')).rejects.toThrow('disabled');
    });
    it('fails closed if the database marker is not the configured instance', async () => {
        vi.stubEnv('REHEARSAL_MODE', 'true');
        vi.stubEnv('REHEARSAL_INSTANCE_ID', 'test');
        mocks.first.mockResolvedValue(null);
        await expect(operationalNow()).rejects.toThrow('isolation marker');
    });
    it('advances independently across Los Angeles midnight without changing system time', async () => {
        vi.stubEnv('REHEARSAL_MODE', 'true');
        vi.stubEnv('REHEARSAL_INSTANCE_ID', 'test');
        mocks.first.mockResolvedValue({
            clock_iso: '2026-12-11T07:55:00.000Z',
            clock_real: '2026-12-02T12:00:00.000Z',
        });
        vi.setSystemTime(new Date('2026-12-02T12:00:00Z'));
        expect(nextBroadcastDate(await operationalNow(), 'America/Los_Angeles')).toBe('2026-12-11');
        vi.setSystemTime(new Date('2026-12-02T12:10:00Z'));
        expect((await operationalNow()).toISOString()).toBe('2026-12-11T08:05:00.000Z');
        expect(new Date().toISOString()).toBe('2026-12-02T12:10:00.000Z');
    });
});
