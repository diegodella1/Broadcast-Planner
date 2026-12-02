'use client';

import { isFallbackCandidate } from '@/lib/scheduling/fallback';
import { findSameDayGaps } from '@/lib/scheduling/schedule-conflicts';
import { analyzeSchedule } from '@/lib/scheduling/schedule-health';
import { formatPlayoutTimeLabel, formatTimecode } from '@/lib/helpers/time';
import type { ProgramBlock, ScheduleBundle } from '@/lib/types';

import { CALENDAR_SNAP_SECONDS } from './helpers';

type PlannerStatProps = {
    label: string;
    value: string;
    tone?: 'neutral' | 'ok' | 'warn' | 'danger';
};

function PlannerStat({ label, value, tone = 'neutral' }: PlannerStatProps) {
    const toneClass =
        tone === 'ok'
            ? 'text-success-strong'
            : tone === 'warn'
              ? 'text-warn-strong'
              : tone === 'danger'
                ? 'text-danger-strong'
                : 'text-ink';

    return (
        <div className="flex items-baseline justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2">
            <span className="technical-label text-[10px] text-muted">{label}</span>
            <span className={`truncate font-technical text-xs font-semibold ${toneClass}`}>
                {value}
            </span>
        </div>
    );
}

type TimelineSummaryProps = {
    schedule: ScheduleBundle;
    blocks: ProgramBlock[];
    health: ReturnType<typeof analyzeSchedule>;
};

export function TimelineSummary({ schedule, blocks, health }: TimelineSummaryProps) {
    const programmedSeconds = blocks.reduce((total, block) => total + block.durationSeconds, 0);
    const readyBlocks = blocks.filter(
        (block) => block.status === 'ready' || block.status === 'active',
    );
    const gaps = schedule.day ? findSameDayGaps(blocks, schedule.day.id) : [];
    const nextGap = gaps.find((gap) => gap.durationSeconds >= CALENDAR_SNAP_SECONDS);
    const hasReadyFallback = schedule.mediaAssets.some(isFallbackCandidate);

    return (
        <div className="grid gap-2 border-b border-line bg-panel-soft px-4 py-2.5 sm:grid-cols-2 lg:grid-cols-5">
            <PlannerStat label="Programmed" value={formatTimecode(programmedSeconds)} />
            <PlannerStat
                label="Ready"
                value={`${readyBlocks.length}/${blocks.length}`}
                tone={blocks.length && readyBlocks.length === blocks.length ? 'ok' : 'neutral'}
            />
            <PlannerStat
                label="Next Gap"
                value={nextGap ? `${formatPlayoutTimeLabel(nextGap.startTimeSeconds)}` : 'None'}
                tone={nextGap ? 'warn' : 'ok'}
            />
            <PlannerStat
                label="Issues"
                value={`${health.criticalCount}C / ${health.warnCount}W`}
                tone={health.criticalCount ? 'danger' : health.warnCount ? 'warn' : 'ok'}
            />
            <PlannerStat
                label="Fallback"
                value={hasReadyFallback ? 'Ready' : 'Missing'}
                tone={hasReadyFallback ? 'ok' : 'warn'}
            />
        </div>
    );
}
