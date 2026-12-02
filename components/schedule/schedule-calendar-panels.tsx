'use client';

import { Plus } from 'lucide-react';
import { useState, type MouseEvent, type PointerEvent } from 'react';

import { StatusPill } from '@/components/ui/status-pill';
import { getScheduleLiveState } from '@/lib/scheduling/schedule-live-state';
import { formatPlayoutTimeLabel } from '@/lib/helpers/time';
import type { BlockType, ProgramBlock } from '@/lib/types';

import {
    buildRundownItems,
    CalendarSelection,
    DAY_SECONDS,
    DEFAULT_MANUAL_DURATION,
    formatBlockRange,
    formatCalendarRange,
    formatDurationLabel,
    snapCalendarSeconds,
    typeLabel,
} from './helpers';

// ─── RundownTable ────────────────────────────────────────────────────────────

export type RundownTableProps = {
    visibleItems: ReturnType<typeof buildRundownItems>;
    selectedBlockId: string;
    createdBlockId: string;
    hasReadyFallback: boolean;
    liveState: ReturnType<typeof getScheduleLiveState>;
    issueMap: Map<string | undefined, { severity: string }>;
    viewportStartSeconds: number;
    viewportDurationSeconds: number;
    onSelect: (blockId: string) => void;
    onAdd: (startSeconds?: number, durationSeconds?: number) => void;
};

export function RundownTable({
    visibleItems,
    selectedBlockId,
    createdBlockId,
    hasReadyFallback,
    liveState,
    issueMap,
    viewportStartSeconds,
    viewportDurationSeconds,
    onSelect,
    onAdd,
}: RundownTableProps) {
    return (
        <div className="min-w-0 overflow-hidden rounded-lg border border-line bg-surface">
            <div className="grid grid-cols-[92px_minmax(0,1fr)_88px_104px] border-b border-line bg-panel-soft px-3.5 py-2 technical-label text-[10px] text-muted">
                <span>Clock</span>
                <span>Rundown</span>
                <span>Duration</span>
                <span className="text-right">Status</span>
            </div>
            <div className="divide-y divide-line">
                {visibleItems.length ? (
                    visibleItems.map((item) => {
                        if (item.kind === 'gap') {
                            return (
                                <button
                                    key={`gap-${item.startSeconds}-${item.durationSeconds}`}
                                    type="button"
                                    data-calendar-gap
                                    onClick={() => onAdd(item.startSeconds, item.durationSeconds)}
                                    className="group grid w-full grid-cols-[92px_minmax(0,1fr)_88px_104px] items-center gap-3 border-l-[3px] border-l-warn/70 bg-panel-soft/45 px-3.5 py-3 text-left text-sm hover:bg-warn-soft/50"
                                >
                                    <span className="font-technical text-xs font-semibold text-warn-strong">
                                        {formatPlayoutTimeLabel(item.startSeconds)}
                                    </span>
                                    <span className="min-w-0">
                                        <span className="flex items-center gap-2">
                                            <span className="truncate font-semibold text-ink">
                                                {hasReadyFallback ? 'Fallback loop' : 'Open gap'}
                                            </span>
                                            <span className="hidden items-center gap-1 rounded border border-warn-line bg-surface px-1.5 py-0.5 text-[10px] font-semibold text-warn-strong group-hover:inline-flex">
                                                <Plus size={11} aria-hidden="true" />
                                                Fill slot
                                            </span>
                                        </span>
                                        <span className="mt-0.5 block truncate font-technical text-[11px] text-muted">
                                            {formatCalendarRange(
                                                item.startSeconds,
                                                item.durationSeconds,
                                            )}
                                        </span>
                                    </span>
                                    <span className="font-technical text-xs text-muted">
                                        {formatDurationLabel(item.durationSeconds)}
                                    </span>
                                    <span className="flex justify-end">
                                        <StatusPill
                                            status={hasReadyFallback ? 'ready' : 'warning'}
                                            label={hasReadyFallback ? 'Covered' : 'Open risk'}
                                        />
                                    </span>
                                </button>
                            );
                        }

                        const isOnAir = liveState.activeBlock?.id === item.block.id;
                        const isSelected = selectedBlockId === item.block.id;
                        const isCreated = createdBlockId === item.block.id;
                        const issueSeverity = issueMap.get(item.block.id)?.severity;
                        const isLiveObj = item.block.metadata?.live_object === true;

                        return (
                            <button
                                key={item.block.id}
                                id={`block-${item.block.id}`}
                                type="button"
                                data-calendar-block
                                onClick={() => onSelect(item.block.id)}
                                aria-label={`${isCreated ? 'New block: ' : 'Edit '}${item.block.title}, ${formatBlockRange(item.block)}`}
                                className={[
                                    'group grid w-full grid-cols-[92px_minmax(0,1fr)_88px_104px] items-center gap-3 border-l-[3px] px-3.5 py-3 text-left text-sm transition-colors',
                                    isOnAir
                                        ? 'border-l-danger bg-danger-soft/65 hover:bg-danger-soft/85'
                                        : isSelected || isCreated
                                          ? 'border-l-accent-positive bg-surface-selected-positive hover:bg-surface-selected-positive'
                                          : `${blockBorderAccent(item.block.blockType, isLiveObj)} bg-surface hover:bg-surface-high`,
                                    isCreated ? 'schedule-new-block' : '',
                                ].join(' ')}
                            >
                                <span
                                    className={[
                                        'font-technical text-xs font-semibold',
                                        isOnAir ? 'text-danger-strong' : 'text-ink',
                                    ].join(' ')}
                                >
                                    {formatPlayoutTimeLabel(item.block.startTimeSeconds)}
                                </span>
                                <span className="min-w-0">
                                    <span className="flex min-w-0 items-center gap-2">
                                        <span className="truncate font-semibold text-ink">
                                            {item.block.title}
                                        </span>
                                        <span
                                            className={[
                                                'shrink-0 rounded border px-1.5 py-0.5 font-technical text-[10px] font-semibold uppercase',
                                                blockTypeChip(item.block.blockType, isLiveObj),
                                            ].join(' ')}
                                        >
                                            {isLiveObj ? 'Live' : typeLabel(item.block.blockType)}
                                        </span>
                                        {isCreated ? (
                                            <span className="shrink-0 rounded border border-info-line bg-info-soft px-1.5 py-0.5 font-technical text-[10px] font-bold uppercase text-info-strong">
                                                New
                                            </span>
                                        ) : null}
                                    </span>
                                    <span className="mt-0.5 block truncate font-technical text-[11px] text-muted">
                                        {formatBlockRange(item.block)}
                                    </span>
                                </span>
                                <span className="font-technical text-xs text-muted">
                                    {formatDurationLabel(item.block.durationSeconds)}
                                </span>
                                <span className="flex justify-end">
                                    {isOnAir ? (
                                        <StatusPill status="on_air" label="On air" />
                                    ) : issueSeverity ? (
                                        <StatusPill status={issueSeverity} />
                                    ) : (
                                        <StatusPill status={item.block.status} />
                                    )}
                                </span>
                            </button>
                        );
                    })
                ) : (
                    <button
                        type="button"
                        onClick={() =>
                            onAdd(
                                viewportStartSeconds,
                                Math.min(DEFAULT_MANUAL_DURATION, viewportDurationSeconds),
                            )
                        }
                        className="flex w-full flex-col items-center justify-center gap-2 px-4 py-12 text-center text-sm text-muted hover:bg-surface-high hover:text-ink"
                    >
                        <span className="grid h-9 w-9 place-items-center rounded-full border border-dashed border-line-strong bg-panel-soft text-accent-positive">
                            <Plus size={16} aria-hidden="true" />
                        </span>
                        <span className="font-semibold text-ink">No blocks in this lens</span>
                        <span className="text-xs text-muted">
                            Click here to add content to this time window.
                        </span>
                    </button>
                )}
            </div>
        </div>
    );
}

function blockBorderAccent(blockType: BlockType, isLiveObj: boolean) {
    if (isLiveObj) {
        return 'border-l-danger';
    }

    switch (blockType) {
        case 'slide':
            return 'border-l-creative';
        case 'image':
            return 'border-l-creative/70';
        case 'ad':
            return 'border-l-warn';
        case 'promo':
            return 'border-l-info';
        case 'fallback':
            return 'border-l-success';
        default:
            return 'border-l-accent-positive/75';
    }
}

function blockTypeChip(blockType: BlockType, isLiveObj: boolean) {
    if (isLiveObj) {
        return 'border-danger-line bg-danger-soft text-danger-strong';
    }

    switch (blockType) {
        case 'slide':
        case 'image':
            return 'border-creative-line bg-creative-soft text-creative-strong';
        case 'ad':
            return 'border-warn-line bg-warn-soft text-warn-strong';
        case 'promo':
            return 'border-info-line bg-info-soft text-info-strong';
        case 'fallback':
            return 'border-success-line bg-success-soft text-success-strong';
        default:
            return 'border-line bg-panel-soft text-muted';
    }
}

// ─── CalendarMiniMap ─────────────────────────────────────────────────────────

type ScheduleGapEntry = {
    startTimeSeconds: number;
    durationSeconds: number;
};

export type CalendarMiniMapProps = {
    blocks: ProgramBlock[];
    gaps: ScheduleGapEntry[];
    selection: CalendarSelection;
    selectedBlockId: string;
    createdBlockId: string;
    viewportStartSeconds: number;
    viewportDurationSeconds: number;
    liveState: ReturnType<typeof getScheduleLiveState>;
    onSelect: (blockId: string) => void;
    onAdd: (startSeconds?: number, durationSeconds?: number) => void;
    addAtPointer: (event: MouseEvent<HTMLDivElement>) => void;
    startSelection: (event: PointerEvent<HTMLDivElement>) => void;
    updateSelection: (event: PointerEvent<HTMLDivElement>) => void;
    finishSelection: (event: PointerEvent<HTMLDivElement>) => void;
    startMouseSelection: (event: MouseEvent<HTMLDivElement>) => void;
    updateMouseSelection: (event: MouseEvent<HTMLDivElement>) => void;
    finishMouseSelection: () => void;
    onPointerCancel: () => void;
};

export function CalendarMiniMap({
    blocks,
    gaps,
    selection,
    selectedBlockId,
    createdBlockId,
    viewportStartSeconds,
    viewportDurationSeconds,
    liveState,
    onSelect,
    onAdd,
    addAtPointer,
    startSelection,
    updateSelection,
    finishSelection,
    startMouseSelection,
    updateMouseSelection,
    finishMouseSelection,
    onPointerCancel,
}: CalendarMiniMapProps) {
    const [hoverSeconds, setHoverSeconds] = useState<number | null>(null);

    function handleMouseMove(event: MouseEvent<HTMLDivElement>) {
        updateMouseSelection(event);
        const rect = event.currentTarget.getBoundingClientRect();

        if (rect.height > 0 && Number.isFinite(event.clientY)) {
            const y = Math.min(Math.max(event.clientY - rect.top, 0), rect.height);
            setHoverSeconds(snapCalendarSeconds((y / rect.height) * DAY_SECONDS));
        }
    }

    return (
        <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between px-0.5">
                <span className="technical-label text-[10px] text-muted">24h Map</span>
                <span className="font-technical text-[10px] text-subtle">Click / drag</span>
            </div>
            <div
                className="relative h-[540px] cursor-crosshair select-none overflow-hidden rounded-lg border border-line bg-panel-soft"
                aria-label="Calendar schedule"
                data-testid="calendar-schedule-canvas"
                role="button"
                tabIndex={0}
                onClick={addAtPointer}
                onPointerDown={startSelection}
                onPointerMove={updateSelection}
                onPointerUp={finishSelection}
                onPointerCancel={onPointerCancel}
                onMouseDown={startMouseSelection}
                onMouseMove={handleMouseMove}
                onMouseUp={finishMouseSelection}
                onMouseLeave={() => setHoverSeconds(null)}
                onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onAdd();
                    }
                }}
            >
                {Array.from({ length: 24 }, (_, hour) => (
                    <div
                        key={hour}
                        className="pointer-events-none absolute left-0 right-0 border-t border-line/60"
                        style={{ top: `${(hour / 24) * 100}%` }}
                    >
                        <span className="absolute left-1.5 top-0 font-technical text-[9px] font-semibold text-subtle">
                            {String(hour).padStart(2, '0')}
                        </span>
                    </div>
                ))}

                {/* Active viewport lens indicator */}
                <div
                    className="pointer-events-none absolute left-7 right-1.5 rounded border border-accent-positive/80 bg-surface-selected-positive/45"
                    style={{
                        top: `${(viewportStartSeconds / DAY_SECONDS) * 100}%`,
                        height: `${Math.max((viewportDurationSeconds / DAY_SECONDS) * 100, 2)}%`,
                    }}
                />

                {/* Live clock hairline on minimap */}
                {liveState.isToday && liveState.nowSeconds !== null ? (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-0 right-0 z-30 border-t-2 border-danger"
                        style={{ top: `${(liveState.nowSeconds / DAY_SECONDS) * 100}%` }}
                    >
                        <span className="absolute -top-2 right-1 rounded bg-danger px-1 text-[8px] font-bold text-white">
                            NOW
                        </span>
                    </div>
                ) : null}

                {/* Hover hairline + time readout */}
                {hoverSeconds !== null && !selection ? (
                    <div
                        aria-hidden="true"
                        className="pointer-events-none absolute left-7 right-1 z-20 border-t border-dashed border-accent-positive/70"
                        style={{ top: `${(hoverSeconds / DAY_SECONDS) * 100}%` }}
                    >
                        <span className="absolute -top-2.5 right-0 rounded border border-info-line bg-panel px-1 py-0.5 font-technical text-[9px] font-semibold text-info-strong shadow">
                            {formatPlayoutTimeLabel(hoverSeconds)}
                        </span>
                    </div>
                ) : null}

                {selection ? <CalendarSelectionOverlay selection={selection} /> : null}

                {gaps.map((gap) => (
                    <button
                        key={`map-gap-${gap.startTimeSeconds}-${gap.durationSeconds}`}
                        type="button"
                        data-calendar-gap
                        onClick={() => onAdd(gap.startTimeSeconds, gap.durationSeconds)}
                        className="absolute left-7 right-1.5 rounded-sm border border-dashed border-warn-line bg-warn-soft/80 hover:bg-warn/30"
                        style={{
                            top: `${(gap.startTimeSeconds / DAY_SECONDS) * 100}%`,
                            height: `${Math.max((gap.durationSeconds / DAY_SECONDS) * 100, 1.3)}%`,
                        }}
                        aria-label={`Fallback gap ${formatCalendarRange(gap.startTimeSeconds, gap.durationSeconds)}`}
                    />
                ))}

                {blocks.map((block) => (
                    <button
                        key={`map-${block.id}`}
                        type="button"
                        data-calendar-block
                        onClick={() => onSelect(block.id)}
                        className={[
                            'absolute left-7 right-1.5 rounded-sm border transition-opacity hover:opacity-100',
                            liveState.activeBlock?.id === block.id
                                ? 'border-danger bg-danger'
                                : selectedBlockId === block.id || createdBlockId === block.id
                                  ? 'border-accent-positive bg-accent-positive'
                                  : 'border-line-strong bg-ink/70 opacity-85',
                        ].join(' ')}
                        style={{
                            top: `${(block.startTimeSeconds / DAY_SECONDS) * 100}%`,
                            height: `${Math.max((block.durationSeconds / DAY_SECONDS) * 100, 1.3)}%`,
                        }}
                        aria-label={`${createdBlockId === block.id ? 'New block: ' : 'Edit '}${block.title}, ${formatBlockRange(block)}`}
                    />
                ))}
            </div>
        </div>
    );
}

// ─── CalendarSelectionOverlay ─────────────────────────────────────────────────

type CalendarSelectionOverlayProps = {
    selection: NonNullable<CalendarSelection>;
};

function CalendarSelectionOverlay({ selection }: CalendarSelectionOverlayProps) {
    return (
        <div
            className="pointer-events-none absolute left-7 right-1.5 z-40 rounded-sm border border-accent-positive bg-info-soft/95 px-1.5 py-1 font-technical text-[9px] font-semibold text-info-strong shadow-elevated"
            style={{
                top: `${(selection.startSeconds / DAY_SECONDS) * 100}%`,
                height: `${Math.max((selection.durationSeconds / DAY_SECONDS) * 100, 2.2)}%`,
            }}
        >
            <span className="block truncate tabular-nums">
                {formatCalendarRange(selection.startSeconds, selection.durationSeconds)} ·{' '}
                {formatDurationLabel(selection.durationSeconds)}
            </span>
        </div>
    );
}
