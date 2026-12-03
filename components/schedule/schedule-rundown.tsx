'use client';
import { useTranslations as useUiTranslations } from 'next-intl';

import { closestCenter, DndContext, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Archive, ArrowDown, ArrowUp, Copy, GripVertical, Pencil } from 'lucide-react';
import { useState } from 'react';

import { PlayoutTime } from '@/components/output/playout-time';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { StatusPill } from '@/components/ui/status-pill';
import { Timecode } from '@/components/ui/timecode';
import type { ProgramBlock, ScheduleBundle } from '@/lib/types';

import { blockAssetLabel } from './helpers';

type RundownControlsProps = {
    date: string;
    schedule: ScheduleBundle;
    blocks: ProgramBlock[];
    selectedBlockId: string;
    disabled: boolean;
    sensors: ReturnType<typeof useSensors>;
    displayOrderedIds: string[];
    onDragEnd: (event: DragEndEvent) => void;
    onSelect: (blockId: string) => void;
    onMoveByButton: (blockId: string, delta: number) => void;
    onDuplicate: (blockId: string) => void;
    onArchive: (blockId: string) => void;
};

export function RundownControls({
    date,
    schedule,
    blocks,
    selectedBlockId,
    disabled,
    sensors,
    displayOrderedIds,
    onDragEnd,
    onSelect,
    onMoveByButton,
    onDuplicate,
    onArchive,
}: RundownControlsProps) {
    const uiText = useUiTranslations('workspaceCopy');

    const [pendingArchive, setPendingArchive] = useState<ProgramBlock | null>(null);

    if (!blocks.length) {
        return null;
    }

    return (
        <>
            <section className="surface-panel overflow-hidden">
                <div className="flex items-center justify-between border-b border-line bg-panel-soft px-4 py-3">
                    <div>
                        <h3 className="font-display text-sm font-semibold text-ink">
                            {uiText('rundown_controls')}
                        </h3>
                        <p className="mt-0.5 text-[11px] text-muted">
                            {uiText('drag_handle_to_reorder_or_quick_edit_blocks')}
                        </p>
                    </div>
                    <span className="rounded border border-line bg-surface px-2 py-0.5 font-technical text-[11px] text-muted">
                        {blocks.length}
                    </span>
                </div>
                <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={onDragEnd}
                >
                    <SortableContext
                        items={displayOrderedIds}
                        strategy={verticalListSortingStrategy}
                    >
                        <div className="divide-y divide-line">
                            {blocks.map((block, index) => (
                                <CompactRundownRow
                                    key={block.id}
                                    block={block}
                                    date={date}
                                    schedule={schedule}
                                    selected={selectedBlockId === block.id}
                                    disabled={disabled}
                                    canMoveUp={index > 0}
                                    canMoveDown={index < blocks.length - 1}
                                    onSelect={() => onSelect(block.id)}
                                    onMoveUp={() => onMoveByButton(block.id, -1)}
                                    onMoveDown={() => onMoveByButton(block.id, 1)}
                                    onDuplicate={() => onDuplicate(block.id)}
                                    onRequestArchive={() => setPendingArchive(block)}
                                />
                            ))}
                        </div>
                    </SortableContext>
                </DndContext>
            </section>

            <ConfirmDialog
                open={Boolean(pendingArchive)}
                title={uiText('remove_block_from_rundown')}
                description={
                    pendingArchive ? (
                        <>
                            <strong>{pendingArchive.title}</strong>{' '}
                            {uiText('will_be_archived_and_removed_from_this_broadcast_day')}
                        </>
                    ) : null
                }
                confirmLabel="Remove block"
                tone="danger"
                pending={disabled}
                onCancel={() => setPendingArchive(null)}
                onConfirm={() => {
                    if (pendingArchive) {
                        onArchive(pendingArchive.id);
                    }
                    setPendingArchive(null);
                }}
            />
        </>
    );
}

type CompactRundownRowProps = {
    block: ProgramBlock;
    date: string;
    schedule: ScheduleBundle;
    selected: boolean;
    disabled: boolean;
    canMoveUp: boolean;
    canMoveDown: boolean;
    onSelect: () => void;
    onMoveUp: () => void;
    onMoveDown: () => void;
    onDuplicate: () => void;
    onRequestArchive: () => void;
};

function CompactRundownRow({
    block,
    date,
    schedule,
    selected,
    disabled,
    canMoveUp,
    canMoveDown,
    onSelect,
    onMoveUp,
    onMoveDown,
    onDuplicate,
    onRequestArchive,
}: CompactRundownRowProps) {
    const uiText = useUiTranslations('workspaceCopy');

    const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
        id: block.id,
        disabled,
    });

    return (
        <div
            ref={setNodeRef}
            style={{ transform: CSS.Transform.toString(transform), transition }}
            className={[
                'grid gap-2 p-3 text-sm transition-colors',
                selected
                    ? 'border-l-2 border-l-accent-positive bg-surface-selected-positive'
                    : 'bg-surface hover:bg-surface-high/60',
                isDragging
                    ? 'relative z-20 rounded-md shadow-elevated ring-1 ring-accent-positive'
                    : '',
            ].join(' ')}
        >
            <div className="flex min-w-0 items-start gap-2">
                <button
                    type="button"
                    className="grid h-8 w-8 shrink-0 cursor-grab place-items-center rounded-md border border-line bg-panel-soft text-muted hover:border-line-strong hover:text-ink active:cursor-grabbing"
                    disabled={disabled}
                    aria-label={`Drag ${block.title}`}
                    title={uiText('drag_to_reorder')}
                    {...attributes}
                    {...listeners}
                >
                    <GripVertical size={15} aria-hidden="true" />
                </button>
                <button
                    type="button"
                    onClick={onSelect}
                    className="min-w-0 flex-1 rounded text-left hover:text-info-strong"
                >
                    <span className="block truncate font-semibold text-ink">{block.title}</span>
                    <span className="mt-0.5 block truncate font-technical text-[11px] text-muted">
                        <PlayoutTime airDate={date} seconds={block.startTimeSeconds} /> ·{' '}
                        <Timecode seconds={block.durationSeconds} /> ·{' '}
                        {blockAssetLabel(schedule, block)}
                    </span>
                </button>
                <StatusPill status={block.status} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pl-10">
                <button
                    type="button"
                    className="inline-flex h-7 items-center gap-1 rounded border border-line bg-panel-soft px-2 text-xs font-medium text-muted hover:border-line-strong hover:bg-surface-high hover:text-ink disabled:opacity-35"
                    disabled={disabled || !canMoveUp}
                    onClick={onMoveUp}
                    title={uiText('move_earlier')}
                >
                    <ArrowUp size={12} aria-hidden="true" />
                    {uiText('up')}
                </button>
                <button
                    type="button"
                    className="inline-flex h-7 items-center gap-1 rounded border border-line bg-panel-soft px-2 text-xs font-medium text-muted hover:border-line-strong hover:bg-surface-high hover:text-ink disabled:opacity-35"
                    disabled={disabled || !canMoveDown}
                    onClick={onMoveDown}
                    title={uiText('move_later')}
                >
                    <ArrowDown size={12} aria-hidden="true" />
                    {uiText('down')}
                </button>
                <div className="ml-auto flex items-center gap-1">
                    <button
                        type="button"
                        className="grid h-7 w-7 place-items-center rounded border border-line bg-panel-soft text-muted hover:border-line-strong hover:bg-surface-high hover:text-ink"
                        disabled={disabled}
                        onClick={onDuplicate}
                        aria-label={`Duplicate ${block.title}`}
                        title={uiText('duplicate_block')}
                    >
                        <Copy size={13} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className="grid h-7 w-7 place-items-center rounded border border-line bg-panel-soft text-muted hover:border-line-strong hover:bg-surface-high hover:text-ink"
                        onClick={onSelect}
                        aria-label={`Edit ${block.title}`}
                        title={uiText('edit_block')}
                    >
                        <Pencil size={13} aria-hidden="true" />
                    </button>
                    <button
                        type="button"
                        className="grid h-7 w-7 place-items-center rounded border border-line bg-panel-soft text-muted hover:border-danger-line hover:bg-danger-soft hover:text-danger-strong"
                        disabled={disabled}
                        onClick={onRequestArchive}
                        aria-label={`Remove ${block.title}`}
                        title={uiText('remove_block')}
                    >
                        <Archive size={13} aria-hidden="true" />
                    </button>
                </div>
            </div>
        </div>
    );
}
