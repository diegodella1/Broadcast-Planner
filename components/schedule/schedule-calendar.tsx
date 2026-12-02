'use client';

import { Crosshair, Maximize2, Minus, Plus, SkipForward } from 'lucide-react';
import type { MouseEvent, PointerEvent } from 'react';
import { useEffect, useRef, useState } from 'react';

import { isFallbackCandidate } from '@/lib/scheduling/fallback';
import { findSameDayGaps } from '@/lib/scheduling/schedule-conflicts';
import type { ProgramBlock, ScheduleBundle } from '@/lib/types';
import type { ScheduleIssue } from '@/lib/scheduling/schedule-health';

import {
    CALENDAR_SNAP_SECONDS,
    DAY_SECONDS,
    buildRundownItems,
    formatCalendarRange,
    normalizeCalendarSelection,
    snapCalendarSeconds,
    type TimelineZoom,
} from './helpers';
import { LiveStatusBadge, NowLineDock } from './schedule-now-line';
import { useScheduleLiveState } from './use-schedule-live-state';
import { CalendarMiniMap, RundownTable } from './schedule-calendar-panels';

type CalendarScheduleViewProps = {
    date: string;
    schedule: ScheduleBundle;
    blocks: ProgramBlock[];
    issues: ScheduleIssue[];
    selectedBlockId: string;
    createdBlockId: string;
    onSelect: (blockId: string) => void;
    onAdd: (startSeconds?: number, durationSeconds?: number) => void;
};

export function CalendarScheduleView({
    date,
    schedule,
    blocks,
    issues,
    selectedBlockId,
    createdBlockId,
    onSelect,
    onAdd,
}: CalendarScheduleViewProps) {
    const [zoom, setZoom] = useState<TimelineZoom>('work');
    const [dragStartSeconds, setDragStartSeconds] = useState<number | null>(null);
    const [dragCurrentSeconds, setDragCurrentSeconds] = useState<number | null>(null);
    const [viewportStartSeconds, setViewportStartSeconds] = useState(0);
    const [viewportDurationSeconds, setViewportDurationSeconds] = useState(6 * 3600);
    const hasAutoScrolledRef = useRef(false);
    const suppressClickRef = useRef(false);
    const pointerSelectionRef = useRef(false);
    const timezone = schedule.day?.timezone ?? 'America/Los_Angeles';
    const liveState = useScheduleLiveState(date, timezone, blocks);
    const gaps = schedule.day ? findSameDayGaps(blocks, schedule.day.id) : [];
    const issueMap = new Map(
        issues.filter((issue) => issue.blockId).map((issue) => [issue.blockId, issue]),
    );
    const hasReadyFallback = schedule.mediaAssets.some(isFallbackCandidate);
    const selection =
        dragStartSeconds !== null && dragCurrentSeconds !== null
            ? normalizeCalendarSelection(dragStartSeconds, dragCurrentSeconds)
            : null;
    const viewportEndSeconds = Math.min(
        DAY_SECONDS,
        viewportStartSeconds + viewportDurationSeconds,
    );
    const timelineItems = buildRundownItems(blocks, gaps);
    const visibleItems = timelineItems.filter(
        (item) => item.endSeconds > viewportStartSeconds && item.startSeconds < viewportEndSeconds,
    );
    const nextGap = gaps.find(
        (gap) => gap.durationSeconds > 0 && gap.startTimeSeconds >= (liveState.nowSeconds ?? 0),
    );

    useEffect(() => {
        hasAutoScrolledRef.current = false;
    }, [date]);

    useEffect(() => {
        if (!liveState.isToday || liveState.nowSeconds === null || hasAutoScrolledRef.current) {
            return;
        }
        showNow();
        hasAutoScrolledRef.current = true;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [liveState.isToday, liveState.nowSeconds]);

    function setViewport(startSeconds: number, durationSeconds = viewportDurationSeconds) {
        const safeDuration = Math.max(15 * 60, Math.min(DAY_SECONDS, durationSeconds));
        setViewportDurationSeconds(safeDuration);
        setViewportStartSeconds(
            Math.max(0, Math.min(DAY_SECONDS - safeDuration, Math.floor(startSeconds))),
        );
    }

    function showNow() {
        const nowSeconds = liveState.nowSeconds ?? 0;
        setZoom('work');
        setViewport(Math.max(0, nowSeconds - 5 * 60), 30 * 60);
    }

    function showNextGap() {
        const gap = nextGap ?? gaps[0];

        if (!gap) {
            return;
        }
        setZoom('detail');
        setViewport(
            Math.max(0, gap.startTimeSeconds - 5 * 60),
            Math.max(15 * 60, gap.durationSeconds + 10 * 60),
        );
    }

    function showFullDay() {
        setZoom('overview');
        setViewport(0, DAY_SECONDS);
    }

    function zoomBy(direction: -1 | 1) {
        const durations = [15 * 60, 30 * 60, 60 * 60, 2 * 3600, 6 * 3600, 12 * 3600, DAY_SECONDS];
        const currentIndex = durations.reduce(
            (closest, duration, index) =>
                Math.abs(duration - viewportDurationSeconds) <
                Math.abs(durations[closest]! - viewportDurationSeconds)
                    ? index
                    : closest,
            0,
        );
        const nextDuration =
            durations[Math.max(0, Math.min(durations.length - 1, currentIndex + direction))]!;
        const center = viewportStartSeconds + viewportDurationSeconds / 2;
        setViewport(center - nextDuration / 2, nextDuration);
        setZoom(
            nextDuration === DAY_SECONDS ? 'overview' : nextDuration <= 3600 ? 'detail' : 'work',
        );
    }

    function addAtPointer(event: MouseEvent<HTMLDivElement>) {
        if (suppressClickRef.current) {
            suppressClickRef.current = false;

            return;
        }

        if ((event.target as HTMLElement).closest('[data-calendar-block]')) {
            return;
        }

        if ((event.target as HTMLElement).closest('[data-calendar-gap]')) {
            return;
        }
        const rect = event.currentTarget.getBoundingClientRect();
        const y = Math.min(Math.max(event.clientY - rect.top, 0), rect.height);
        onAdd(snapCalendarSeconds((y / rect.height) * DAY_SECONDS));
    }

    function secondsFromClientY(element: HTMLDivElement, clientY: number) {
        if (!Number.isFinite(clientY)) {
            return 0;
        }
        const rect = element.getBoundingClientRect();
        const y = Math.min(Math.max(clientY - rect.top, 0), rect.height);

        return snapCalendarSeconds((y / rect.height) * DAY_SECONDS);
    }

    function secondsFromPointer(event: PointerEvent<HTMLDivElement>) {
        return secondsFromClientY(event.currentTarget, event.clientY);
    }

    function secondsFromMouse(event: MouseEvent<HTMLDivElement>) {
        return secondsFromClientY(event.currentTarget, event.clientY);
    }

    function startMouseSelection(event: MouseEvent<HTMLDivElement>) {
        if (pointerSelectionRef.current) {
            return;
        }

        if ((event.target as HTMLElement).closest('[data-calendar-block]')) {
            return;
        }

        if ((event.target as HTMLElement).closest('[data-calendar-gap]')) {
            return;
        }
        const seconds = secondsFromMouse(event);
        setDragStartSeconds(seconds);
        setDragCurrentSeconds(Math.min(DAY_SECONDS, seconds + CALENDAR_SNAP_SECONDS));
    }

    function updateMouseSelection(event: MouseEvent<HTMLDivElement>) {
        if (pointerSelectionRef.current) {
            return;
        }

        if (dragStartSeconds === null) {
            return;
        }
        setDragCurrentSeconds(secondsFromMouse(event));
    }

    function finishMouseSelection() {
        if (pointerSelectionRef.current) {
            return;
        }

        if (dragStartSeconds === null || dragCurrentSeconds === null) {
            return;
        }
        const next = normalizeCalendarSelection(dragStartSeconds, dragCurrentSeconds);
        setDragStartSeconds(null);
        setDragCurrentSeconds(null);

        if (next.durationSeconds > CALENDAR_SNAP_SECONDS) {
            suppressClickRef.current = true;
            onAdd(next.startSeconds, next.durationSeconds);
        }
    }

    function startSelection(event: PointerEvent<HTMLDivElement>) {
        if ((event.target as HTMLElement).closest('[data-calendar-block]')) {
            return;
        }

        if ((event.target as HTMLElement).closest('[data-calendar-gap]')) {
            return;
        }
        pointerSelectionRef.current = true;
        const seconds = secondsFromPointer(event);
        setDragStartSeconds(seconds);
        setDragCurrentSeconds(Math.min(DAY_SECONDS, seconds + CALENDAR_SNAP_SECONDS));
        event.currentTarget.setPointerCapture(event.pointerId);
    }

    function updateSelection(event: PointerEvent<HTMLDivElement>) {
        if (dragStartSeconds === null) {
            return;
        }
        setDragCurrentSeconds(secondsFromPointer(event));
    }

    function finishSelection(event: PointerEvent<HTMLDivElement>) {
        if (dragStartSeconds === null || dragCurrentSeconds === null) {
            return;
        }
        const next = normalizeCalendarSelection(dragStartSeconds, dragCurrentSeconds);
        setDragStartSeconds(null);
        setDragCurrentSeconds(null);
        event.currentTarget.releasePointerCapture(event.pointerId);
        window.setTimeout(() => {
            pointerSelectionRef.current = false;
        }, 0);

        if (next.durationSeconds > CALENDAR_SNAP_SECONDS) {
            suppressClickRef.current = true;
            onAdd(next.startSeconds, next.durationSeconds);
        }
    }

    return (
        <div className="bg-panel">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-surface px-4 py-3">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="technical-label text-accent-positive">Broadcast rundown</p>
                        <span className="rounded border border-line bg-panel-soft px-2 py-0.5 font-technical text-[11px] text-muted">
                            {formatCalendarRange(viewportStartSeconds, viewportDurationSeconds)}
                        </span>
                    </div>
                    <p className="mt-1 text-xs text-muted">
                        Pick an open slot, then choose content. Short ads and promos stay readable
                        even when they only run for seconds.
                    </p>
                    {!blocks.length ? (
                        <p className="mt-1 text-xs font-semibold text-accent-positive">
                            Empty day. Click any time slot on the mini map to add a block.
                        </p>
                    ) : null}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <LiveStatusBadge state={liveState} />
                    <div className="inline-flex items-center rounded-md border border-line bg-panel-soft p-0.5">
                        <button
                            type="button"
                            className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-semibold text-muted hover:bg-surface-high hover:text-ink disabled:opacity-40"
                            onClick={showNow}
                            disabled={!liveState.isToday}
                        >
                            <Crosshair size={12} aria-hidden="true" />
                            Now
                        </button>
                        <button
                            type="button"
                            className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-semibold text-muted hover:bg-surface-high hover:text-ink disabled:opacity-40"
                            onClick={showNextGap}
                            disabled={!gaps.length}
                        >
                            <SkipForward size={12} aria-hidden="true" />
                            Next gap
                        </button>
                        <button
                            type="button"
                            className="inline-flex h-7 items-center gap-1 rounded px-2 text-xs font-semibold text-muted hover:bg-surface-high hover:text-ink"
                            onClick={showFullDay}
                        >
                            <Maximize2 size={12} aria-hidden="true" />
                            Full day
                        </button>
                    </div>

                    <div
                        className="inline-flex items-center rounded-md border border-line bg-panel-soft p-0.5"
                        aria-label="Zoom"
                    >
                        <button
                            type="button"
                            className="grid h-7 w-7 place-items-center rounded text-muted hover:bg-surface-high hover:text-ink"
                            onClick={() => zoomBy(-1)}
                            aria-label="Zoom in"
                        >
                            <Minus size={13} aria-hidden="true" />
                        </button>
                        <span className="grid h-7 min-w-16 place-items-center rounded bg-surface px-2 font-technical text-[11px] font-semibold capitalize text-ink">
                            {zoom}
                        </span>
                        <button
                            type="button"
                            className="grid h-7 w-7 place-items-center rounded text-muted hover:bg-surface-high hover:text-ink"
                            onClick={() => zoomBy(1)}
                            aria-label="Zoom out"
                        >
                            <Plus size={13} aria-hidden="true" />
                        </button>
                    </div>
                </div>
            </div>

            <NowLineDock state={liveState} />

            <div className="grid gap-4 p-4 xl:grid-cols-[minmax(0,1fr)_176px]">
                <RundownTable
                    visibleItems={visibleItems}
                    selectedBlockId={selectedBlockId}
                    createdBlockId={createdBlockId}
                    hasReadyFallback={hasReadyFallback}
                    liveState={liveState}
                    issueMap={issueMap}
                    viewportStartSeconds={viewportStartSeconds}
                    viewportDurationSeconds={viewportDurationSeconds}
                    onSelect={onSelect}
                    onAdd={onAdd}
                />
                <CalendarMiniMap
                    blocks={blocks}
                    gaps={gaps}
                    selection={selection}
                    selectedBlockId={selectedBlockId}
                    createdBlockId={createdBlockId}
                    viewportStartSeconds={viewportStartSeconds}
                    viewportDurationSeconds={viewportDurationSeconds}
                    liveState={liveState}
                    onSelect={onSelect}
                    onAdd={onAdd}
                    addAtPointer={addAtPointer}
                    startSelection={startSelection}
                    updateSelection={updateSelection}
                    finishSelection={finishSelection}
                    startMouseSelection={startMouseSelection}
                    updateMouseSelection={updateMouseSelection}
                    finishMouseSelection={finishMouseSelection}
                    onPointerCancel={() => {
                        setDragStartSeconds(null);
                        setDragCurrentSeconds(null);
                        pointerSelectionRef.current = false;
                    }}
                />
            </div>
        </div>
    );
}
