import { afterEach, describe, expect, it, vi } from 'vitest';
import { rankCandidates } from './provider';
afterEach(() => vi.unstubAllGlobals());
describe('read-only AI ranking', () => {
    it('does not contact a provider when disabled or cloud is unauthorized', async () => {
        const fetcher = vi.fn();
        vi.stubGlobal('fetch', fetcher);
        expect((await rankCandidates([], {})).status).toBe('off');
        expect((await rankCandidates([], { PLANNER_AI_MODE: 'cloud' })).status).toBe('unavailable');
        expect(fetcher).not.toHaveBeenCalled();
    });
    it('falls back on timeout without switching providers', async () => {
        const fetcher = vi.fn(() => new Promise(() => {}));
        vi.stubGlobal('fetch', fetcher);
        expect(
            (
                await rankCandidates([], {
                    PLANNER_AI_MODE: 'local',
                    PLANNER_AI_MODEL: 'test',
                    PLANNER_AI_TIMEOUT_MS: '50',
                })
            ).status,
        ).toBe('unavailable');
        expect(fetcher).toHaveBeenCalledTimes(1);
    });
    it('rejects invented asset IDs', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response(
                        JSON.stringify({
                            choices: [{ message: { content: '{"ids":["invented"]}' } }],
                        }),
                    ),
            ),
        );
        expect(
            (
                await rankCandidates([{ id: 'real', title: 'Real' }], {
                    PLANNER_AI_MODE: 'local',
                    PLANNER_AI_MODEL: 'test',
                })
            ).status,
        ).toBe('unavailable');
    });
});
