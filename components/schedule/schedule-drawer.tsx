'use client';
import { useTranslations as useUiTranslations } from 'next-intl';

import {
    Clapperboard,
    Clock,
    Film,
    Image as ImageIcon,
    Megaphone,
    Radio,
    ShieldCheck,
    Sparkles,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { SubmitButton } from '@/components/forms/submit-button';
import {
    findScheduleConflicts,
    scheduleConflictMessage,
} from '@/lib/scheduling/schedule-conflicts';
import { slidePreviewHref } from '@/lib/helpers/slide-preview';
import { formatPlayoutTimeLabel } from '@/lib/helpers/time';
import type { BlockType, ProgramBlock, ProgramStatus, ScheduleBundle } from '@/lib/types';

import { ScheduleImpactPreview } from './schedule-impact-preview';
import {
    type ContentOption,
    type DrawerMode,
    type InitialContentFilters,
    DAY_SECONDS,
    DEFAULT_MANUAL_DURATION,
    compactDurationLabel,
    contentKind,
    contentValueForBlock,
    formatDurationInput,
    metadataTextFromBlock,
    nextSuggestedStart,
    parseHumanDuration,
    parseTimeInput,
    recordedBugPosition,
    recordedBugPositionValue,
    safePreviewInsertShift,
    typeLabel,
    uniqueSorted,
} from './helpers';
import {
    BlockEditActions,
    ConflictResolutionPanel,
    ContentPicker,
    LiveObjectFields,
    PreviouslyRecordedFields,
    ReutersStreamFields,
} from './schedule-drawer-fields';

type BlockKind = BlockType | 'live';

const KIND_ITEMS: Array<{ id: BlockKind; icon: typeof Film }> = [
    { id: 'video', icon: Film },
    { id: 'live', icon: Radio },
    { id: 'slide', icon: Clapperboard },
    { id: 'image', icon: ImageIcon },
    { id: 'ad', icon: Megaphone },
    { id: 'promo', icon: Sparkles },
    { id: 'fallback', icon: ShieldCheck },
];

type BlockDrawerProps = {
    mode: DrawerMode;
    date: string;
    schedule: ScheduleBundle;
    blocks: ProgramBlock[];
    block: ProgramBlock | null;
    options: ContentOption[];
    createAction: (formData: FormData) => Promise<void>;
    updateAction: (formData: FormData) => Promise<void>;
    resizeAction: (input: { blockId: string; durationSeconds: number }) => Promise<void>;
    archiveAction: (input: { blockId: string }) => Promise<void>;
    initialContentValue?: string | undefined;
    initialFilters?: InitialContentFilters | undefined;
    initialStartTime?: string | null | undefined;
    initialDurationSeconds?: number | null | undefined;
    onClose: () => void;
};

export function BlockDrawer({
    mode,
    date,
    schedule,
    blocks,
    block,
    options,
    createAction,
    updateAction,
    resizeAction,
    archiveAction,
    initialContentValue,
    initialFilters,
    initialStartTime,
    initialDurationSeconds,
    onClose,
}: BlockDrawerProps) {
    const uiText = useUiTranslations('workspaceCopy');

    const selectedFromBlock = block ? contentValueForBlock(block) : '';
    const requestedContentValue = initialContentValue || selectedFromBlock;
    const initialOption =
        options.find((option) => option.value === requestedContentValue) ??
        (mode === 'add' ? (options[0] ?? null) : null);
    const blockIsLive = block?.metadata?.live_object === true;
    const [kind, setKind] = useState<BlockKind>(
        (initialFilters?.kind as BlockType | undefined) ??
            (blockIsLive ? 'live' : undefined) ??
            (contentKind(initialOption) as BlockType | undefined) ??
            block?.blockType ??
            'video',
    );
    const [query, setQuery] = useState(initialFilters?.query ?? '');
    const [showName, setShowName] = useState(
        initialFilters?.showName ?? initialOption?.showName ?? '',
    );
    const [contentValue, setContentValue] = useState(initialOption?.value ?? '');
    const [title, setTitle] = useState(block?.title ?? initialOption?.title ?? '');
    const [startTime, setStartTime] = useState(
        block?.startTime ?? initialStartTime ?? nextSuggestedStart(blocks),
    );
    const [duration, setDuration] = useState(
        formatDurationInput(
            block?.durationSeconds ??
                initialDurationSeconds ??
                initialOption?.durationSeconds ??
                DEFAULT_MANUAL_DURATION,
        ),
    );
    const [reutersStreamUrl, setReutersStreamUrl] = useState(
        metadataTextFromBlock(block, 'reuters_stream_url'),
    );
    const [reutersStreamLabel, setReutersStreamLabel] = useState(
        metadataTextFromBlock(block, 'reuters_stream_label') || 'Reuters live',
    );
    const [reutersStreamExpiresAt, setReutersStreamExpiresAt] = useState(
        metadataTextFromBlock(block, 'reuters_stream_expires_at'),
    );
    const [liveSourceType, setLiveSourceType] = useState(
        metadataTextFromBlock(block, 'live_source_type') || 'youtube',
    );
    const [liveUrl, setLiveUrl] = useState(metadataTextFromBlock(block, 'live_url'));
    const [previouslyRecordedEnabled, setPreviouslyRecordedEnabled] = useState(
        block?.metadata?.previously_recorded_enabled === true,
    );
    const [previouslyRecordedPosition, setPreviouslyRecordedPosition] = useState(
        recordedBugPosition(block?.metadata),
    );
    const [status, setStatus] = useState<ProgramStatus>(block?.status ?? 'ready');
    const [conflictResolution, setConflictResolution] = useState<
        'insert_shift' | 'archive_conflicts' | 'strict'
    >('insert_shift');

    const availableShows = useMemo(
        () => uniqueSorted(options.map((option) => option.showName)),
        [options],
    );
    const filteredOptions = useMemo(
        () =>
            options.filter((option) => {
                if (kind === 'live' || contentKind(option) !== kind) {
                    return false;
                }

                if (query && !option.searchText.includes(query.toLowerCase())) {
                    return false;
                }

                if (showName && option.showName !== showName) {
                    return false;
                }

                return true;
            }),
        [kind, options, query, showName],
    );

    const selected = options.find((option) => option.value === contentValue) ?? null;
    const isLiveKind = kind === 'live';
    const hiddenBlockType = isLiveKind
        ? 'video'
        : (selected?.blockType ?? block?.blockType ?? kind);
    const hiddenAssetId = isLiveKind
        ? ''
        : (selected?.assetId ?? (mode === 'edit' ? (block?.assetId ?? '') : ''));
    const hiddenSlideId = isLiveKind
        ? ''
        : (selected?.slideId ?? (mode === 'edit' ? (block?.slideId ?? '') : ''));
    const hasReutersStream = !isLiveKind && Boolean(reutersStreamUrl.trim());
    const canConfigureRecordedBug = hiddenBlockType === 'video' && !hasReutersStream && !isLiveKind;
    const durationSeconds = parseHumanDuration(duration);
    const startSeconds = parseTimeInput(startTime);
    const endSeconds = Math.min(DAY_SECONDS, startSeconds + durationSeconds);
    const exceedsDay = startSeconds + durationSeconds > DAY_SECONDS;
    const adTooLong = hiddenBlockType === 'ad' && durationSeconds > 300;
    const conflict =
        (selected || isLiveKind) && schedule.day && !exceedsDay
            ? findScheduleConflicts(blocks, {
                  id: block?.id ?? 'new',
                  programDayId: schedule.day.id,
                  startTimeSeconds: startSeconds,
                  durationSeconds,
              })
            : null;
    const conflictMessage = conflict ? scheduleConflictMessage(conflict) : '';
    const insertPreview =
        schedule.day && status !== 'archived' && !exceedsDay
            ? safePreviewInsertShift({
                  blocks,
                  candidate: {
                      id: block?.id ?? 'new',
                      programDayId: schedule.day.id,
                      startTimeSeconds: startSeconds,
                      durationSeconds,
                      status,
                  },
              })
            : null;
    const canSave =
        Boolean(
            selected || mode === 'edit' || hasReutersStream || (isLiveKind && liveUrl.trim()),
        ) &&
        !exceedsDay &&
        !adTooLong &&
        (!conflict?.hasConflict || conflictResolution !== 'strict');

    function chooseKind(value: BlockKind) {
        setKind(value);

        if (value !== 'video') {
            setShowName('');
        }

        if (value === 'live') {
            setContentValue('');
            setTitle((current) => current || 'Live');
            setDuration((current) =>
                current === formatDurationInput(DEFAULT_MANUAL_DURATION) ? '01:00:00' : current,
            );

            return;
        }
        const next = options.find((option) => contentKind(option) === value);

        if (next) {
            chooseContent(next.value);
        }
    }

    function chooseContent(value: string) {
        const next = options.find((option) => option.value === value) ?? null;
        setContentValue(value);

        if (next) {
            setTitle((current) => (mode === 'add' || !current ? next.title : current));
            setDuration(formatDurationInput(next.durationSeconds ?? DEFAULT_MANUAL_DURATION));
        }
    }

    return (
        <div className="flex h-full flex-col bg-surface">
            <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line bg-panel-soft px-5 py-4">
                <div className="min-w-0">
                    <p className="eyebrow text-accent-positive">
                        {mode === 'add' ? 'Add Block' : 'Edit Block'}
                    </p>
                    <h2 className="mt-1 truncate font-display text-lg font-semibold text-ink">
                        {mode === 'add' ? 'Add content to the day' : block?.title}
                    </h2>
                    <div className="mt-1.5 inline-flex items-center gap-1.5 rounded border border-line bg-surface px-2 py-0.5 font-technical text-xs text-info-strong">
                        <Clock size={12} aria-hidden="true" />
                        <span>
                            {formatPlayoutTimeLabel(startSeconds, true)} →{' '}
                            {formatPlayoutTimeLabel(endSeconds, true)}
                        </span>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onClose}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-line bg-surface text-muted hover:border-line-strong hover:bg-surface-high hover:text-ink"
                    aria-label={uiText('close_editor')}
                >
                    <X size={15} aria-hidden="true" />
                </button>
            </div>

            <form
                action={mode === 'add' ? createAction : updateAction}
                className="flex min-h-0 flex-1 flex-col"
            >
                <div className="grid min-h-0 flex-1 content-start gap-4 overflow-y-auto p-5">
                    {block ? <input type="hidden" name="block_id" value={block.id} /> : null}
                    <input type="hidden" name="pre_roll_seconds" value="0" />
                    <input type="hidden" name="post_roll_seconds" value="0" />
                    <input
                        type="hidden"
                        name="hide_overlays"
                        value={block?.hideOverlays ? 'on' : ''}
                    />
                    <input
                        type="hidden"
                        name="fallback_asset_id"
                        value={block?.fallbackAssetId ?? ''}
                    />
                    <input type="hidden" name="notes" value={block?.notes ?? ''} />
                    <input type="hidden" name="conflict_resolution" value={conflictResolution} />
                    <input type="hidden" name="duration_seconds" value={durationSeconds} />
                    <input
                        type="hidden"
                        name="previously_recorded_enabled"
                        value={canConfigureRecordedBug && previouslyRecordedEnabled ? 'on' : ''}
                    />
                    <input
                        type="hidden"
                        name="previously_recorded_position"
                        value={previouslyRecordedPosition}
                    />
                    <input type="hidden" name="block_type" value={hiddenBlockType} />
                    <input type="hidden" name="asset_id" value={hiddenAssetId} />
                    <input type="hidden" name="slide_id" value={hiddenSlideId} />
                    <input
                        type="hidden"
                        name="live_source_type"
                        value={isLiveKind ? liveSourceType : ''}
                    />
                    <input type="hidden" name="live_url" value={isLiveKind ? liveUrl : ''} />

                    <div>
                        <p className="technical-label text-[10px] text-muted">
                            {uiText('content_type')}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                            {KIND_ITEMS.map(({ id, icon: Icon }) => (
                                <button
                                    key={id}
                                    type="button"
                                    className={[
                                        kind === id ? 'chip-active' : 'chip',
                                        'min-h-8 px-2.5 text-xs',
                                    ].join(' ')}
                                    onClick={() => chooseKind(id)}
                                >
                                    <Icon size={13} aria-hidden="true" />
                                    {id === 'live' ? 'Live' : typeLabel(id)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {isLiveKind ? (
                        <LiveObjectFields
                            liveSourceType={liveSourceType}
                            liveUrl={liveUrl}
                            onSourceTypeChange={setLiveSourceType}
                            onUrlChange={setLiveUrl}
                        />
                    ) : (
                        <ContentPicker
                            kind={kind}
                            query={query}
                            showName={showName}
                            availableShows={availableShows}
                            filteredOptions={filteredOptions}
                            selectedValue={contentValue}
                            onQueryChange={setQuery}
                            onShowChange={setShowName}
                            onChooseContent={chooseContent}
                        />
                    )}

                    <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                        {uiText('block_name')}
                        <input
                            name="title"
                            required
                            value={title}
                            onChange={(event) => setTitle(event.target.value)}
                            className="px-3 py-2 text-sm font-normal"
                        />
                    </label>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="grid gap-1.5">
                            <label
                                className="text-xs font-semibold text-ink/85"
                                htmlFor="block-clock-start"
                            >
                                {uiText('clock_start_24_h')}
                            </label>
                            <input
                                id="block-clock-start"
                                name="start_time"
                                required
                                value={startTime}
                                onChange={(event) => setStartTime(event.target.value)}
                                placeholder="13:30:00"
                                aria-describedby="block-clock-start-help"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                            <p
                                id="block-clock-start-help"
                                className="text-[11px] font-normal text-muted"
                            >
                                {uiText('24_h_clock_09_00_9_am_13_00_1_pm')}
                            </p>
                        </div>
                        <div className="grid gap-1.5">
                            <label
                                className="text-xs font-semibold text-ink/85"
                                htmlFor="block-duration"
                            >
                                {uiText('block_duration')}
                            </label>
                            <input
                                id="block-duration"
                                required
                                value={duration}
                                onChange={(event) => setDuration(event.target.value)}
                                placeholder="30s, 1m, 15m, 2h"
                                aria-describedby="block-duration-help"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                            <p
                                id="block-duration-help"
                                className="text-[11px] font-normal text-muted"
                            >
                                {initialDurationSeconds
                                    ? `Selected range: ${formatDurationInput(initialDurationSeconds)}`
                                    : 'Accepts 30s, 5m, 1h or HH:MM:SS.'}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                        {[30, 60, 300, 900, 1800, 7200].map((seconds) => (
                            <button
                                key={seconds}
                                type="button"
                                className="btn-secondary min-h-8 px-2 font-technical text-xs"
                                onClick={() => setDuration(formatDurationInput(seconds))}
                            >
                                {compactDurationLabel(seconds)}
                            </button>
                        ))}
                    </div>

                    {exceedsDay ? (
                        <p className="rounded-md border border-danger-line bg-danger-soft px-3 py-2 text-xs font-semibold text-danger-strong">
                            {uiText(
                                'this_block_runs_past_the_24_hour_day_shorten_it_or_start_earlier',
                            )}
                        </p>
                    ) : null}

                    {selected?.durationSeconds ? (
                        <p className="rounded-md border border-success-line bg-success-soft px-3 py-2 text-xs font-medium text-success-strong">
                            {uiText('media_duration_detected')}
                            {formatDurationInput(selected.durationSeconds)}.
                        </p>
                    ) : null}

                    {adTooLong ? (
                        <p className="rounded-md border border-danger-line bg-danger-soft px-3 py-2 text-xs font-semibold text-danger-strong">
                            {uiText(
                                'ads_can_be_at_most_5_minutes_shorten_this_block_or_use_promo_video',
                            )}
                        </p>
                    ) : null}

                    <label className="grid gap-1.5 text-xs font-semibold text-ink/85">
                        {uiText('status')}
                        <select
                            name="status"
                            value={status}
                            onChange={(event) => setStatus(event.target.value as ProgramStatus)}
                            className="px-3 py-2 text-sm font-normal"
                        >
                            <option value="draft">{uiText('draft')}</option>
                            <option value="ready">{uiText('ready')}</option>
                            <option value="active">{uiText('active')}</option>
                            <option value="archived">{uiText('archived')}</option>
                        </select>
                    </label>

                    {kind === 'video' ? (
                        <details
                            className="rounded-lg border border-line bg-panel-soft p-3"
                            open={Boolean(reutersStreamUrl.trim())}
                        >
                            <summary className="cursor-pointer text-xs font-semibold text-ink">
                                {uiText('reuters_dynamic_stream_optional')}
                            </summary>
                            <div className="mt-3">
                                <ReutersStreamFields
                                    reutersStreamUrl={reutersStreamUrl}
                                    reutersStreamLabel={reutersStreamLabel}
                                    reutersStreamExpiresAt={reutersStreamExpiresAt}
                                    title={title}
                                    onUrlChange={setReutersStreamUrl}
                                    onLabelChange={setReutersStreamLabel}
                                    onExpiresAtChange={setReutersStreamExpiresAt}
                                    onTitleChange={setTitle}
                                />
                            </div>
                        </details>
                    ) : null}

                    {canConfigureRecordedBug ? (
                        <details
                            className="rounded-lg border border-line bg-panel-soft p-3"
                            open={previouslyRecordedEnabled}
                        >
                            <summary className="cursor-pointer text-xs font-semibold text-ink">
                                {uiText('previously_recorded_bug_overlay')}
                            </summary>
                            <div className="mt-3">
                                <PreviouslyRecordedFields
                                    enabled={previouslyRecordedEnabled}
                                    position={previouslyRecordedPosition}
                                    onEnabledChange={setPreviouslyRecordedEnabled}
                                    onPositionChange={(value) =>
                                        setPreviouslyRecordedPosition(
                                            recordedBugPositionValue(value),
                                        )
                                    }
                                />
                            </div>
                        </details>
                    ) : null}

                    {selected?.slideId ? (
                        <a
                            className="btn-secondary justify-center"
                            href={slidePreviewHref(selected.slideId)}
                            target="_blank"
                            rel="noreferrer"
                        >
                            {uiText('preview_slide')}
                        </a>
                    ) : null}

                    <ScheduleImpactPreview
                        conflict={conflict}
                        insertPreview={insertPreview}
                        exceedsDay={exceedsDay}
                    />

                    {conflict?.hasConflict ? (
                        <ConflictResolutionPanel
                            conflict={conflict}
                            conflictMessage={conflictMessage}
                            conflictResolution={conflictResolution}
                            onResolutionChange={setConflictResolution}
                            onStartAfterConflict={(seconds) =>
                                setStartTime(formatDurationInput(seconds))
                            }
                        />
                    ) : null}

                    {mode === 'edit' && block ? (
                        <BlockEditActions
                            date={date}
                            block={block}
                            resizeAction={resizeAction}
                            archiveAction={archiveAction}
                        />
                    ) : null}
                </div>

                <div className="shrink-0 border-t border-line bg-panel-soft px-5 py-3.5">
                    {!canSave ? (
                        <p className="mb-2.5 rounded-md border border-warn-line bg-warn-soft px-3 py-2 text-xs font-semibold text-warn-strong">
                            {uiText('select_ready_content_and_resolve_timing_issues_before_saving')}
                        </p>
                    ) : null}
                    <div className="flex items-center gap-2">
                        <button type="button" className="btn-secondary" onClick={onClose}>
                            {uiText('cancel')}
                        </button>
                        <SubmitButton
                            className="btn-primary flex-1 justify-center"
                            disabled={!canSave}
                            pendingLabel={mode === 'add' ? 'Adding block...' : 'Saving block...'}
                        >
                            {mode === 'add'
                                ? `Add clock ${formatPlayoutTimeLabel(startSeconds, true)}-${formatPlayoutTimeLabel(endSeconds, true)}`
                                : 'Save block'}
                        </SubmitButton>
                    </div>
                </div>
            </form>
        </div>
    );
}
