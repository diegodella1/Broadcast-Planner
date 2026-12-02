import { formatTimecode } from '../helpers/time';
import { isLiveObjectBlock, isLiveObjectEnded } from '../live-object';
import type { MediaAsset, ProgramBlock, ScheduleBundle } from '../types';

export type Gap = { start: number; end: number };
export type Addition = {
    assetId: string;
    previewUrl: string;
    title: string;
    startTimeSeconds: number;
    durationSeconds: number;
};
export type TomorrowPlan = {
    date: string;
    before: ProgramBlock[];
    gaps: Gap[];
    conflicts: string[];
    additions: Addition[];
    pending: (Gap & { reason: string })[];
};

export function candidateReason(asset: MediaAsset): string | null {
    if (
        asset.status !== 'ready' ||
        !['reviewed', 'scheduled_in_use'].includes(asset.lifecycleState ?? '')
    ) {
        return 'Not approved';
    }

    if (asset.mediaKind !== 'video' || asset.playbackKind !== 'video_file') {
        return 'Only finite recorded video is eligible';
    }

    if (
        asset.assetType !== 'video' &&
        !(asset.assetType === 'fallback' && asset.metadata?.fallback_loop === true)
    ) {
        return 'Not a recording, rerun or approved loop';
    }

    if (asset.metadataStatus !== 'ready' || asset.playbackReadinessStatus !== 'ready') {
        return 'Availability or metadata is not verified';
    }

    if (
        !asset.url ||
        !Number.isInteger(asset.durationSeconds) ||
        (asset.durationSeconds ?? 0) <= 0
    ) {
        return 'Missing playback URL or exact duration';
    }

    return null;
}

export function scheduleWindows(input: ProgramBlock[]) {
    const blocks = input
        .filter((b) => b.status !== 'archived')
        .sort((a, b) => a.startTimeSeconds - b.startTimeSeconds);
    const gaps: Gap[] = [];
    const conflicts: string[] = [];
    let end = 0;

    for (const block of blocks) {
        const start = block.startTimeSeconds;

        if (start < end) {
            conflicts.push(`Overlapping commitment: ${block.title}`);
        }

        if (start > end) {
            gaps.push({ start: end, end: Math.min(start, 86400) });
        }

        if (start < 0 || block.durationSeconds <= 0 || start + block.durationSeconds > 86400) {
            conflicts.push(`Invalid timing: ${block.title}`);
        }
        // An open live has no reliable end: never propose filling over it.
        const blockEnd =
            isLiveObjectBlock(block) && !isLiveObjectEnded(block)
                ? 86400
                : start + block.durationSeconds;
        end = Math.max(end, blockEnd);
    }

    if (end < 86400) {
        gaps.push({ start: end, end: 86400 });
    }

    return { gaps, conflicts };
}

export function buildTomorrowPlan(bundle: ScheduleBundle, rankedIds: string[] = []): TomorrowPlan {
    const { gaps, conflicts } = scheduleWindows(bundle.blocks);
    const candidates = bundle.mediaAssets
        .filter((a) => !candidateReason(a))
        .sort((a, b) => {
            const rank = (id: string) =>
                rankedIds.includes(id) ? rankedIds.indexOf(id) : rankedIds.length;

            return (
                rank(a.id) - rank(b.id) ||
                (b.durationSeconds ?? 0) - (a.durationSeconds ?? 0) ||
                a.id.localeCompare(b.id)
            );
        });
    const additions: Addition[] = [];
    const pending: TomorrowPlan['pending'] = [];

    for (const gap of gaps) {
        let cursor = gap.start;

        while (cursor < gap.end && additions.length < 96 && !conflicts.length) {
            const candidate = candidates.find((a) => a.durationSeconds! <= gap.end - cursor);

            if (!candidate) {
                break;
            }
            additions.push({
                assetId: candidate.id,
                previewUrl: candidate.url!,
                title: candidate.title,
                startTimeSeconds: cursor,
                durationSeconds: candidate.durationSeconds!,
            });
            cursor += candidate.durationSeconds!;
        }

        if (cursor < gap.end) {
            pending.push({
                start: cursor,
                end: gap.end,
                reason: conflicts.length
                    ? 'Resolve existing conflicts first; commitments are unchanged.'
                    : `No verified candidate fits the remaining ${formatTimecode(gap.end - cursor)}, or the 96-block proposal limit was reached.`,
            });
        }
    }

    return {
        date: bundle.day?.airDate ?? '',
        before: bundle.blocks,
        gaps,
        conflicts,
        additions,
        pending,
    };
}
