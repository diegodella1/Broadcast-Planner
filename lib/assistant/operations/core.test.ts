import { describe, it, expect } from 'vitest';
import { intentFor, tomorrowSummary, proposalNotice } from './core';
import type { ScheduleBundle } from '../../types';
describe('read-only operations assistant', () => {
    it('recognizes supported bilingual questions and refuses controls', () => {
        expect(intentFor('¿qué sale ahora?')).toBe('now');
        expect(intentFor('¿qué falta para mañana?')).toBe('tomorrow');
        expect(intentFor('¿a qué hora sale la tanda?')).toBe('ads');
        expect(intentFor('start output now')).toBe('unsupported');
        expect(intentFor('aprobar mañana')).toBe('unsupported');
    });
    it('does not invent unavailable data', () => {
        expect(tomorrowSummary({ day: null } as ScheduleBundle)).toContain('cannot verify');
    });
    it('notification includes pending gaps and unchanged ad commitment', () => {
        const text = proposalNotice(
            {
                date: '2026-12-11',
                before: [
                    {
                        blockType: 'ad',
                        title: 'Fixed ad',
                        status: 'ready',
                        startTimeSeconds: 28800,
                    },
                ],
                gaps: [{ start: 0, end: 300 }],
                additions: [],
                pending: [{ start: 0, end: 300, reason: 'none' }],
                conflicts: [],
            } as unknown as Parameters<typeof proposalNotice>[0],
            'https://example.test/admin/program',
        );
        expect(text).toContain('1 gaps still pending');
        expect(text).toContain('Fixed ad 08:00:00');
        expect(text).toContain('Operator review required');
    });
});
