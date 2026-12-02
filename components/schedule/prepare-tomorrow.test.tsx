import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { PrepareTomorrow } from './prepare-tomorrow';
import { rehearsalRequestSchema, tomorrowRequestSchema } from '@/lib/schemas/operations';
import type { TomorrowPlan } from '@/lib/scheduling/tomorrow';
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
afterEach(() => {
    vi.unstubAllGlobals();
});
it('can recalculate and change the rehearsal clock with a pending proposal under strict API schemas', async () => {
    const plan: TomorrowPlan = {
        date: '2026-12-11',
        before: [],
        gaps: [{ start: 0, end: 300 }],
        conflicts: [],
        additions: [],
        pending: [],
    };
    const fetcher = vi.fn(async (url: string, options: RequestInit) => {
        const body = JSON.parse(String(options.body));
        const parsed = (
            url === '/api/rehearsal' ? rehearsalRequestSchema : tomorrowRequestSchema
        ).safeParse(body);

        return {
            ok: parsed.success,
            json: async () =>
                parsed.success
                    ? {
                          id: '10000000-0000-4000-8000-000000000001',
                          plan,
                          ranking: {
                              ids: [],
                              status: 'off',
                              explanation: 'Rules-only proposal. AI is disabled.',
                          },
                      }
                    : { error: 'Unexpected request fields' },
        };
    });
    vi.stubGlobal('fetch', fetcher);
    render(<PrepareTomorrow initial={plan} csrf="test-csrf" rehearsal />);
    fireEvent.click(screen.getByRole('button', { name: 'Detect gaps and propose' }));
    await screen.findByText('Rules-only proposal. AI is disabled.');
    fireEvent.click(screen.getByRole('button', { name: 'Detect gaps and propose' }));
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(2));
    await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Dec 10 · 23:55 LA' })).not.toBeDisabled(),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Dec 10 · 23:55 LA' }));
    await screen.findByText(/Rehearsal clock: 2026-12-11T07:55/);
    expect(screen.queryByText('Unexpected request fields')).not.toBeInTheDocument();
});
