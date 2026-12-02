'use client';

import { Clock, ExternalLink, Search, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useState, useTransition } from 'react';

import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import type { ProgramBlock } from '@/lib/types';
import type { ScheduleConflictResult } from '@/lib/scheduling/schedule-conflicts';

import type { ContentOption } from './helpers';

// ─── LiveObjectFields ─────────────────────────────────────────────────────────

export type LiveObjectFieldsProps = {
    liveSourceType: string;
    liveUrl: string;
    onSourceTypeChange: (value: string) => void;
    onUrlChange: (value: string) => void;
};

export function LiveObjectFields({
    liveSourceType,
    liveUrl,
    onSourceTypeChange,
    onUrlChange,
}: LiveObjectFieldsProps) {
    return (
        <div className="grid gap-3 rounded-lg border border-danger-line bg-danger-soft/50 p-3.5">
            <p className="technical-label text-[10px] text-danger-strong">Live source</p>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                Source
                <select
                    value={liveSourceType}
                    onChange={(event) => onSourceTypeChange(event.target.value)}
                    className="px-3 py-2 text-sm font-normal"
                >
                    <option value="youtube">YouTube</option>
                    <option value="hls">HLS</option>
                </select>
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                Live URL
                <input
                    value={liveUrl}
                    onChange={(event) => onUrlChange(event.target.value)}
                    placeholder={
                        liveSourceType === 'hls'
                            ? 'https://example.com/live.m3u8'
                            : 'https://www.youtube.com/watch?v=...'
                    }
                    className="px-3 py-2 text-sm font-normal"
                />
            </label>
            <p className="text-xs leading-5 text-muted">
                Estimated duration is for planning only. Output stays on this live until auto-end or
                an operator ends it.
            </p>
        </div>
    );
}

// ─── ReutersStreamFields ──────────────────────────────────────────────────────

export type ReutersStreamFieldsProps = {
    reutersStreamUrl: string;
    reutersStreamLabel: string;
    reutersStreamExpiresAt: string;
    title: string;
    onUrlChange: (value: string) => void;
    onLabelChange: (value: string) => void;
    onExpiresAtChange: (value: string) => void;
    onTitleChange: (value: string) => void;
};

export function ReutersStreamFields({
    reutersStreamUrl,
    reutersStreamLabel,
    reutersStreamExpiresAt,
    title,
    onUrlChange,
    onLabelChange,
    onExpiresAtChange,
    onTitleChange,
}: ReutersStreamFieldsProps) {
    return (
        <div className="grid gap-3">
            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                HLS or RTMP URL
                <input
                    name="reuters_stream_url"
                    value={reutersStreamUrl}
                    onChange={(event) => {
                        onUrlChange(event.target.value);

                        if (event.target.value && !title) {
                            onTitleChange('Reuters live');
                        }
                    }}
                    placeholder="https://...m3u8 or rtmp://..."
                    className="px-3 py-2 text-sm font-normal"
                />
            </label>
            <div className="grid gap-3 md:grid-cols-2">
                <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                    Stream label
                    <input
                        name="reuters_stream_label"
                        value={reutersStreamLabel}
                        onChange={(event) => onLabelChange(event.target.value)}
                        className="px-3 py-2 text-sm font-normal"
                    />
                </label>
                <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                    Expires at
                    <input
                        name="reuters_stream_expires_at"
                        type="datetime-local"
                        value={reutersStreamExpiresAt}
                        onChange={(event) => onExpiresAtChange(event.target.value)}
                        className="px-3 py-2 text-sm font-normal"
                    />
                </label>
            </div>
        </div>
    );
}

// ─── PreviouslyRecordedFields ─────────────────────────────────────────────────

export type PreviouslyRecordedFieldsProps = {
    enabled: boolean;
    position: string;
    onEnabledChange: (value: boolean) => void;
    onPositionChange: (value: string) => void;
};

export function PreviouslyRecordedFields({
    enabled,
    position,
    onEnabledChange,
    onPositionChange,
}: PreviouslyRecordedFieldsProps) {
    return (
        <div className="grid gap-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-ink">
                <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(event) => onEnabledChange(event.target.checked)}
                />
                Show &ldquo;Previously Recorded&rdquo; bug on air
            </label>
            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                Screen position
                <select
                    value={position}
                    onChange={(event) => onPositionChange(event.target.value)}
                    className="px-3 py-2 text-sm font-normal"
                >
                    <option value="top_right">Top right</option>
                    <option value="top_left">Top left</option>
                    <option value="bottom_right">Bottom right</option>
                    <option value="bottom_left">Bottom left</option>
                </select>
            </label>
        </div>
    );
}

// ─── ConflictResolutionPanel ──────────────────────────────────────────────────

type ConflictResolution = 'insert_shift' | 'archive_conflicts' | 'strict';

export type ConflictResolutionPanelProps = {
    conflict: ScheduleConflictResult;
    conflictMessage: string;
    conflictResolution: ConflictResolution;
    onResolutionChange: (value: ConflictResolution) => void;
    onStartAfterConflict: (seconds: number) => void;
};

export function ConflictResolutionPanel({
    conflict,
    conflictMessage,
    conflictResolution,
    onResolutionChange,
    onStartAfterConflict,
}: ConflictResolutionPanelProps) {
    return (
        <div className="rounded-lg border border-warn-line bg-warn-soft px-3.5 py-3 text-sm text-warn-strong">
            <p className="font-semibold">{conflictMessage}</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
                <button
                    type="button"
                    className={
                        conflictResolution === 'insert_shift'
                            ? 'btn-primary min-h-8 px-2.5 text-xs'
                            : 'btn-secondary min-h-8 px-2.5 text-xs'
                    }
                    onClick={() => onResolutionChange('insert_shift')}
                >
                    Make room
                </button>
                {conflict.suggestedStartSeconds !== null ? (
                    <button
                        type="button"
                        className="btn-secondary min-h-8 px-2.5 text-xs"
                        onClick={() => onStartAfterConflict(conflict.suggestedStartSeconds!)}
                    >
                        Start after conflict
                    </button>
                ) : null}
                <button
                    type="button"
                    className={
                        conflictResolution === 'archive_conflicts'
                            ? 'btn-primary min-h-8 px-2.5 text-xs'
                            : 'btn-secondary min-h-8 px-2.5 text-xs'
                    }
                    onClick={() => onResolutionChange('archive_conflicts')}
                >
                    Replace overlap
                </button>
                <button
                    type="button"
                    className={
                        conflictResolution === 'strict'
                            ? 'btn-primary min-h-8 px-2.5 text-xs'
                            : 'btn-secondary min-h-8 px-2.5 text-xs'
                    }
                    onClick={() => onResolutionChange('strict')}
                >
                    Do not allow overlap
                </button>
            </div>
        </div>
    );
}

// ─── BlockEditActions ─────────────────────────────────────────────────────────

export type BlockEditActionsProps = {
    date: string;
    block: ProgramBlock;
    resizeAction: (input: { blockId: string; durationSeconds: number }) => Promise<void>;
    archiveAction: (input: { blockId: string }) => Promise<void>;
};

export function BlockEditActions({
    date,
    block,
    resizeAction,
    archiveAction,
}: BlockEditActionsProps) {
    const [isPending, startTransition] = useTransition();
    const [confirmOpen, setConfirmOpen] = useState(false);

    return (
        <>
            <div className="grid gap-2 border-t border-line pt-4">
                <p className="technical-label text-[10px] text-muted">Block actions</p>
                <div className="grid gap-2 sm:grid-cols-2">
                    <button
                        type="button"
                        className="btn-secondary justify-center"
                        disabled={isPending}
                        onClick={() =>
                            startTransition(async () => {
                                await resizeAction({
                                    blockId: block.id,
                                    durationSeconds: block.durationSeconds + 300,
                                });
                            })
                        }
                    >
                        <Clock size={14} aria-hidden="true" />
                        Add 5 minutes
                    </button>
                    <Link
                        className="btn-secondary justify-center"
                        href={`/admin/schedule/${date}/blocks/${block.id}`}
                    >
                        <ExternalLink size={14} aria-hidden="true" />
                        Advanced Settings
                    </Link>
                </div>
                <button
                    type="button"
                    className="btn-danger justify-center"
                    disabled={isPending}
                    onClick={() => setConfirmOpen(true)}
                >
                    <Trash2 size={14} aria-hidden="true" />
                    Remove from Rundown
                </button>
            </div>

            <ConfirmDialog
                open={confirmOpen}
                title="Remove from rundown?"
                description={
                    <>
                        Archive <strong>{block.title}</strong> and remove it from this day&apos;s
                        schedule?
                    </>
                }
                confirmLabel="Remove block"
                tone="danger"
                pending={isPending}
                onCancel={() => setConfirmOpen(false)}
                onConfirm={() => {
                    startTransition(async () => {
                        await archiveAction({ blockId: block.id });
                        setConfirmOpen(false);
                    });
                }}
            />
        </>
    );
}

// ─── ContentPicker ────────────────────────────────────────────────────────────

export type ContentPickerProps = {
    kind: string;
    query: string;
    showName: string;
    availableShows: string[];
    filteredOptions: ContentOption[];
    selectedValue: string;
    onQueryChange: (value: string) => void;
    onShowChange: (value: string) => void;
    onChooseContent: (value: string) => void;
};

export function ContentPicker({
    kind,
    query,
    showName,
    availableShows,
    filteredOptions,
    selectedValue,
    onQueryChange,
    onShowChange,
    onChooseContent,
}: ContentPickerProps) {
    return (
        <div className="grid gap-2.5">
            <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                Find ready content
                <span className="relative">
                    <Search
                        size={15}
                        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                        aria-hidden="true"
                    />
                    <input
                        value={query}
                        onChange={(event) => onQueryChange(event.target.value)}
                        placeholder="Title or show"
                        className="px-9 py-2 text-sm font-normal"
                    />
                </span>
            </label>

            {kind === 'video' && availableShows.length ? (
                <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                    Show
                    <select
                        value={showName}
                        onChange={(event) => onShowChange(event.target.value)}
                        className="px-3 py-2 text-sm font-normal"
                    >
                        <option value="">All shows</option>
                        {availableShows.map((show) => (
                            <option key={show} value={show}>
                                {show}
                            </option>
                        ))}
                    </select>
                </label>
            ) : null}

            <div className="grid max-h-56 gap-1.5 overflow-y-auto rounded-lg border border-line bg-panel-soft p-2">
                {filteredOptions.map((option) => {
                    const active = selectedValue === option.value;

                    return (
                        <button
                            key={option.value}
                            type="button"
                            className={[
                                'rounded-md border px-3 py-2 text-left text-sm transition-colors',
                                active
                                    ? 'border-accent-positive bg-surface-selected-positive text-info-strong'
                                    : 'border-line bg-surface text-ink hover:border-line-strong hover:bg-surface-high',
                            ].join(' ')}
                            onClick={() => onChooseContent(option.value)}
                        >
                            <span className="block truncate font-semibold">{option.title}</span>
                            <span className="mt-0.5 block truncate font-technical text-[11px] text-muted">
                                {option.meta}
                            </span>
                        </button>
                    );
                })}
                {!filteredOptions.length ? (
                    <p className="rounded-md border border-warn-line bg-warn-soft px-3 py-2 text-xs font-medium text-warn-strong">
                        No ready content for this type. Add it in Asset Library first, then return
                        here.
                    </p>
                ) : null}
            </div>
        </div>
    );
}
