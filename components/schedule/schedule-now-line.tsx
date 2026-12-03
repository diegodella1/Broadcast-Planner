'use client';

import { getScheduleLiveState } from '@/lib/scheduling/schedule-live-state';
import { formatPlayoutTimeLabel, formatTimecode } from '@/lib/helpers/time';

type LiveState = ReturnType<typeof getScheduleLiveState>;

type NowLineDockProps = {
    state: LiveState;
};

export function NowLineDock({ state }: NowLineDockProps) {
    if (!state.isToday || state.nowSeconds === null) {
        return null;
    }

    const isOnAir = Boolean(state.activeBlock);

    return (
        <div
            className={[
                'sticky top-[60px] z-20 border-b px-4 py-2 backdrop-blur',
                isOnAir
                    ? 'border-danger-line bg-panel/95 text-ink'
                    : 'border-warn-line bg-warn-soft/95 text-warn-strong',
            ].join(' ')}
            aria-live="polite"
        >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2.5">
                    <span
                        className={[
                            'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 font-technical text-[10px] font-bold uppercase tracking-wider',
                            isOnAir
                                ? 'bg-danger text-white shadow-tally-live'
                                : 'border border-warn-line bg-warn-soft text-warn-strong',
                        ].join(' ')}
                    >
                        <span
                            aria-hidden="true"
                            className={[
                                'h-1.5 w-1.5 rounded-full',
                                isOnAir ? 'animate-pulse bg-white' : 'bg-warn',
                            ].join(' ')}
                        />
                        {isOnAir ? 'ON AIR' : 'OPEN SLOT'}
                    </span>
                    <span className="shrink-0 font-technical font-semibold text-muted">
                        {formatPlayoutTimeLabel(state.nowSeconds, true)}
                    </span>
                    <span className="min-w-0 truncate font-semibold text-ink">
                        {state.activeBlock?.title ?? 'Nothing scheduled at this time'}
                    </span>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-3 font-technical text-xs">
                    {state.activeBlock ? (
                        <span className="rounded border border-line bg-surface px-2 py-0.5 text-info-strong">
                            {formatTimecode(state.elapsedSeconds)} /{' '}
                            {formatTimecode(state.activeBlock.durationSeconds)}
                        </span>
                    ) : null}
                    {state.nextBlock ? (
                        <span className="text-muted">
                            Next:{' '}
                            <strong className="font-sans text-ink">{state.nextBlock.title}</strong>
                        </span>
                    ) : null}
                </div>
            </div>
        </div>
    );
}

type LiveStatusBadgeProps = {
    state: LiveState;
};

export function LiveStatusBadge({ state }: LiveStatusBadgeProps) {
    if (!state.isToday || state.nowSeconds === null) {
        return (
            <span className="inline-flex min-h-8 items-center rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs font-medium text-muted">
                Planning view
            </span>
        );
    }

    const isOnAir = Boolean(state.activeBlock);

    return (
        <span
            className={[
                'inline-flex min-h-8 max-w-full items-center gap-2 rounded-md border px-2.5 py-1 text-xs font-semibold',
                isOnAir
                    ? 'border-danger-line bg-danger-soft text-danger-strong'
                    : 'border-warn-line bg-warn-soft text-warn-strong',
            ].join(' ')}
        >
            <span
                aria-hidden="true"
                className={[
                    'h-2 w-2 shrink-0 rounded-full',
                    isOnAir ? 'animate-pulse bg-danger' : 'bg-warn',
                ].join(' ')}
            />
            <span className="truncate font-technical text-[11px]">
                {formatPlayoutTimeLabel(state.nowSeconds, true)}
                {state.activeBlock ? ` · ${state.activeBlock.title}` : ' · Fallback'}
            </span>
        </span>
    );
}
