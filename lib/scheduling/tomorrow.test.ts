import { describe, expect, it } from 'vitest';
import { buildTomorrowPlan, candidateReason, scheduleWindows } from './tomorrow';
import type { MediaAsset, ProgramBlock, ScheduleBundle } from '../types';

const asset = (id = 'recorded', durationSeconds = 300): MediaAsset => ({
    id,
    title: id,
    sourceType: 'uploaded',
    mediaKind: 'video',
    assetType: 'video',
    url: `/api/media/assets/${id}`,
    storagePath: `${id}.mp4`,
    durationSeconds,
    status: 'ready',
    lifecycleState: 'reviewed',
    playbackKind: 'video_file',
    metadataStatus: 'ready',
    playbackReadinessStatus: 'ready',
    createdAt: '',
    updatedAt: '',
});
const block = (id: string, startTimeSeconds: number, durationSeconds: number): ProgramBlock => ({
    id,
    programDayId: 'day',
    title: id,
    blockType: 'video',
    category: 'broadcast',
    startTime: '',
    startTimeSeconds,
    durationSeconds,
    status: 'ready',
    hideOverlays: false,
    createdAt: '',
    updatedAt: '',
});
const bundle = (blocks: ProgramBlock[], mediaAssets = [asset()]): ScheduleBundle => ({
    day: {
        id: 'day',
        airDate: '2026-12-11',
        timezone: 'America/Los_Angeles',
        status: 'ready',
        createdAt: '',
        updatedAt: '',
    },
    blocks,
    mediaAssets,
    slideAssets: [],
    layers: [],
});

describe('tomorrow rules', () => {
    it('fills two gaps without shifting a fixed ad or existing blocks', () => {
        const ad = { ...block('fixed-ad', 300, 60), blockType: 'ad' as const };
        const source = bundle([ad, block('rest', 660, 85740)]);
        const before = JSON.stringify(source);
        const plan = buildTomorrowPlan(source);
        expect(plan.additions.map((x) => [x.startTimeSeconds, x.durationSeconds])).toEqual([
            [0, 300],
            [360, 300],
        ]);
        expect(JSON.stringify(source)).toBe(before);
        expect(plan.pending).toEqual([]);
    });
    it('leaves gaps pending if no approved available content fits', () => {
        const plan = buildTomorrowPlan(bundle([block('rest', 10, 86390)]));
        expect(plan.additions).toEqual([]);
        expect(plan.pending[0]!.reason).toContain('fits');
        expect(candidateReason({ ...asset(), lifecycleState: 'expired' })).not.toBeNull();
        expect(
            candidateReason({ ...asset(), playbackReadinessStatus: 'unchecked' }),
        ).not.toBeNull();
        expect(candidateReason({ ...asset(), assetType: 'ad' })).not.toBeNull();
    });
    it('finds nested overlaps and reserves draft commitments', () => {
        const windows = scheduleWindows([
            block('long', 0, 1000),
            block('short', 100, 100),
            { ...block('draft', 300, 100), status: 'draft' },
        ]);
        expect(windows.conflicts).toHaveLength(2);
        expect(windows.gaps[0]!.start).toBe(1000);
    });
    it('never schedules beyond midnight or inserts across an existing block', () => {
        const plan = buildTomorrowPlan(bundle([block('rest', 0, 86100)]));
        expect(plan.additions[0]!.startTimeSeconds).toBe(86100);
        expect(plan.additions[0]!.durationSeconds).toBe(300);
    });
});
