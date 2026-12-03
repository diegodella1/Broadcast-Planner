import { getTranslations as getUiTranslations } from 'next-intl/server';
import { ChevronDown, ChevronLeft, ChevronRight, Wrench } from 'lucide-react';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import { AdminShell } from '@/components/admin/admin-shell';
import { SubmitButton } from '@/components/forms/submit-button';
import { ScheduleHealthPoller } from '@/components/schedule/schedule-health-poller';
import { ScheduleWorkspace } from '@/components/schedule-workspace';
import { StatusPill } from '@/components/ui/localized-status-pill';
import { Timecode } from '@/components/ui/timecode';
import { ButtonLink, Field, FormHeader, Notice } from '@/components/ui';
import { getScheduleForDate } from '@/lib/data';
import { DAY_TEMPLATES } from '@/lib/scheduling/day-templates';
import {
    archiveProgramBlock,
    createBulkCardLoop,
    createLongTestSchedule,
    createProgramDayFromTemplate,
    createProgramBlock,
    duplicateProgramBlock,
    ensureProgramDay,
    reorderProgramBlocks,
    resizeProgramBlock,
    updateProgramBlock,
    updateProgramDayStatus,
    saveGlobalFallbackCarouselFromSlides,
} from '@/lib/mutations';
import { liveOutputHref } from '@/lib/auth/output-auth';
import { analyzeSchedule, withScheduleIssueLinks } from '@/lib/scheduling/schedule-health';
import {
    formatPlayoutTimeLabel,
    formatTimecode,
    isoDateInTimezone,
    PLAYOUT_TIMEZONE,
} from '@/lib/helpers/time';

export default async function ScheduleDatePage({
    params,
    searchParams,
}: {
    params: Promise<{ date: string }>;
    searchParams: Promise<{
        uploaded?: string;
        asset?: string;
        slide?: string;
        q?: string;
        kind?: string;
        source?: string;
        show_name?: string;
        error?: string;
        month?: string;
        year?: string;
        created?: string;
        fallback_carousel?: string;
    }>;
}) {
    const uiText = await getUiTranslations('workspaceCopy');

    const { date } = await params;
    const query = await searchParams;
    const schedule = await getScheduleForDate(date);
    const blocks = schedule.blocks.sort((a, b) => a.startTimeSeconds - b.startTimeSeconds);

    async function addBlock(formData: FormData) {
        'use server';
        const result = await createProgramBlock({
            date,
            title: String(formData.get('title')),
            blockType: String(formData.get('block_type')),
            assetId: String(formData.get('asset_id') || ''),
            slideId: String(formData.get('slide_id') || ''),
            startTime: String(formData.get('start_time')),
            durationSeconds: Number(formData.get('duration_seconds')),
            preRollSeconds: Number(formData.get('pre_roll_seconds') || 0),
            postRollSeconds: Number(formData.get('post_roll_seconds') || 0),
            hideOverlays: formData.get('hide_overlays') === 'on',
            conflictResolution: formConflictResolution(formData),
            reutersStreamUrl: String(formData.get('reuters_stream_url') || ''),
            reutersStreamLabel: String(formData.get('reuters_stream_label') || ''),
            reutersStreamExpiresAt: String(formData.get('reuters_stream_expires_at') || ''),
            liveSourceType: String(formData.get('live_source_type') || ''),
            liveUrl: String(formData.get('live_url') || ''),
            previouslyRecordedEnabled: formData.get('previously_recorded_enabled') === 'on',
            previouslyRecordedPosition: String(formData.get('previously_recorded_position') || ''),
        });

        if (!result.success) {
            redirect(scheduleErrorHref(date, new Error(result.error), 'add-block'));
        }
        redirect(
            `/admin/schedule/${date}?created=${encodeURIComponent(result.data.id)}#block-${result.data.id}`,
        );
    }

    async function updateBlockInline(formData: FormData) {
        'use server';
        const blockId = String(formData.get('block_id'));
        const result = await updateProgramBlock({
            date,
            blockId,
            title: String(formData.get('title')),
            blockType: String(formData.get('block_type')),
            assetId: String(formData.get('asset_id') || ''),
            slideId: String(formData.get('slide_id') || ''),
            startTime: String(formData.get('start_time')),
            durationSeconds: Number(formData.get('duration_seconds')),
            status: String(formData.get('status')),
            hideOverlays: formData.get('hide_overlays') === 'on',
            fallbackAssetId: String(formData.get('fallback_asset_id') || ''),
            notes: String(formData.get('notes') || ''),
            conflictResolution: formConflictResolution(formData),
            reutersStreamUrl: String(formData.get('reuters_stream_url') || ''),
            reutersStreamLabel: String(formData.get('reuters_stream_label') || ''),
            reutersStreamExpiresAt: String(formData.get('reuters_stream_expires_at') || ''),
            liveSourceType: String(formData.get('live_source_type') || ''),
            liveUrl: String(formData.get('live_url') || ''),
            previouslyRecordedEnabled: formData.get('previously_recorded_enabled') === 'on',
            previouslyRecordedPosition: String(formData.get('previously_recorded_position') || ''),
        });

        if (!result.success) {
            redirect(
                scheduleErrorHref(
                    date,
                    new Error(result.error),
                    blockId ? `block-${blockId}` : 'add-block',
                ),
            );
        }
    }

    async function generateLongSchedule(formData: FormData) {
        'use server';
        const result = await createLongTestSchedule({
            date,
            startTime: String(formData.get('start_time') || '00:00:00'),
            totalHours: Number(formData.get('total_hours') || 12),
            programMinutes: Number(formData.get('program_minutes') || 48),
            adBreakMinutes: Number(formData.get('ad_break_minutes') || 4),
            imageBumperSeconds: Number(formData.get('image_bumper_seconds') || 30),
            replaceWindow: formData.get('replace_window') === 'on',
        });

        if (!result.success) {
            redirect(scheduleErrorHref(date, new Error(result.error)));
        }
    }

    async function bulkCreateCardLoop(formData: FormData) {
        'use server';
        const slideIds = formData.getAll('slide_ids').map(String);
        const durations = formData.getAll('durations').map(Number);
        const loopMode = String(formData.get('loop_mode') || 'scheduled');
        const cards = slideIds.map((slideId, index) => ({
            slideId,
            durationSeconds: durations[index] || 30,
        }));

        if (loopMode === 'fallback' || loopMode === 'both') {
            const fallbackResult = await saveGlobalFallbackCarouselFromSlides({ cards });

            if (!fallbackResult.success) {
                redirect(scheduleErrorHref(date, new Error(fallbackResult.error)));
            }
        }

        if (loopMode === 'scheduled' || loopMode === 'both') {
            const result = await createBulkCardLoop({
                date,
                startTime: String(formData.get('start_time') || '00:00:00'),
                endTime: String(formData.get('end_time') || '00:00:00'),
                cards,
                replaceWindow: formData.get('replace_window') === 'on',
            });

            if (!result.success) {
                redirect(scheduleErrorHref(date, new Error(result.error)));
            }
        }

        if (loopMode === 'fallback') {
            redirect(`/admin/schedule/${date}?fallback_carousel=1#bulk-cards`);
        }
    }

    async function setDayStatus(formData: FormData) {
        'use server';
        const result = await updateProgramDayStatus({
            date,
            status: String(formData.get('status')),
            allowWarnings: formData.get('allow_warnings') === 'on',
        });

        if (!result.success) {
            redirect(scheduleErrorHref(date, new Error(result.error)));
        }
    }

    async function reorderRundown(input: { orderedBlockIds: string[] }) {
        'use server';
        const result = await reorderProgramBlocks({ date, orderedBlockIds: input.orderedBlockIds });

        if (!result.success) {
            redirect(scheduleErrorHref(date, new Error(result.error)));
        }
    }

    async function resizeRundownBlock(input: { blockId: string; durationSeconds: number }) {
        'use server';
        const result = await resizeProgramBlock({
            date,
            blockId: input.blockId,
            durationSeconds: input.durationSeconds,
        });

        if (!result.success) {
            redirect(scheduleErrorHref(date, new Error(result.error), `block-${input.blockId}`));
        }
    }

    async function duplicateRundownBlock(input: { blockId: string }) {
        'use server';
        const result = await duplicateProgramBlock({ date, blockId: input.blockId });

        if (!result.success) {
            redirect(scheduleErrorHref(date, new Error(result.error), `block-${input.blockId}`));
        }
    }

    async function archiveRundownBlock(input: { blockId: string }) {
        'use server';
        const result = await archiveProgramBlock({ date, blockId: input.blockId });

        if (!result.success) {
            redirect(scheduleErrorHref(date, new Error(result.error), `block-${input.blockId}`));
        }
    }

    async function createEmptyDay() {
        'use server';
        const result = await ensureProgramDay(date);

        if (!result.success) {
            redirect(scheduleErrorHref(date, new Error(result.error)));
        }
        redirect(`/admin/schedule/${date}`);
    }

    async function setupDayFromTemplate(formData: FormData) {
        'use server';
        const result = await createProgramDayFromTemplate({
            date,
            templateId: String(formData.get('template_id')),
            startTime: String(formData.get('start_time') || '00:00:00'),
        });

        if (!result.success) {
            redirect(scheduleErrorHref(date, new Error(result.error)));
        }
        redirect(`/admin/schedule/${date}`);
    }

    const totalScheduledSeconds = blocks.reduce((total, block) => total + block.durationSeconds, 0);
    const timezone = schedule.day?.timezone ?? PLAYOUT_TIMEZONE;
    const todayIso = isoDateInTimezone(new Date(), timezone);
    const isToday = date === todayIso;
    const health = analyzeSchedule(schedule, blocks);
    const readyBlocks = blocks.filter(
        (block) => block.status === 'ready' || block.status === 'active',
    ).length;
    const firstBlock = blocks[0] ?? null;
    const lastBlock = blocks[blocks.length - 1] ?? null;
    const lastEnd = lastBlock ? lastBlock.startTimeSeconds + lastBlock.durationSeconds : 0;

    if (!schedule.day) {
        return (
            <AdminShell
                title={`Set up ${date}`}
                description={uiText('create_this_broadcast_day_before_adding_blocks')}
                actions={
                    <ButtonLink href="/admin/calendar" variant="secondary">
                        {uiText('calendar')}
                    </ButtonLink>
                }
            >
                <section className="surface-panel max-w-3xl p-5">
                    <FormHeader
                        title={uiText('create_schedule_day')}
                        detail={uiText(
                            'start_with_a_built_in_clock_template_for_draft_slots_or_create_an_empty_day',
                        )}
                    />
                    <form
                        action={setupDayFromTemplate}
                        className="mt-4 grid gap-3 lg:grid-cols-[160px_minmax(0,1fr)_auto]"
                    >
                        <Field label={uiText('clock_start_24_h')}>
                            <input
                                name="start_time"
                                defaultValue="00:00:00"
                                required
                                placeholder="13:30:00"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('template')}>
                            <select
                                name="template_id"
                                defaultValue={DAY_TEMPLATES[0]?.id}
                                className="px-3 py-2 text-sm font-normal"
                            >
                                {DAY_TEMPLATES.map((template) => (
                                    <option key={template.id} value={template.id}>
                                        {template.name} — {template.description}
                                    </option>
                                ))}
                            </select>
                        </Field>
                        <SubmitButton
                            className="btn-primary self-end"
                            pendingLabel={uiText('creating')}
                        >
                            {uiText('create_from_template')}
                        </SubmitButton>
                    </form>
                    <form action={createEmptyDay} className="mt-3 border-t border-line pt-3">
                        <SubmitButton className="btn-secondary" pendingLabel={uiText('creating')}>
                            {uiText('create_empty_day')}
                        </SubmitButton>
                    </form>
                </section>
            </AdminShell>
        );
    }

    const prevDate = shiftIsoDate(date, -1);
    const nextDate = shiftIsoDate(date, 1);

    return (
        <AdminShell
            title={`Schedule ${date}`}
            description={uiText(
                'place_ready_library_content_on_the_day_browser_output_follows_the_active_schedule',
            )}
            actions={
                <a
                    className="btn-secondary"
                    href={liveOutputHref(true)}
                    target="_blank"
                    rel="noreferrer"
                >
                    {uiText('debug_output')}
                </a>
            }
        >
            {query.uploaded ? (
                <Notice tone="ok">{uiText('media_uploaded_and_scheduled')}</Notice>
            ) : null}
            {query.fallback_carousel ? (
                <Notice tone="ok">
                    {uiText(
                        'fallback_carousel_updated_from_loop_builder_this_did_not_create_scheduled_blocks',
                    )}
                </Notice>
            ) : null}

            {/* Unified Day Control Bar — replaces stacked headers & hidden Day status menu */}
            <section className="surface-panel mb-4 px-4 py-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <div className="inline-flex items-center rounded-md border border-line bg-panel-soft p-0.5">
                            <Link
                                href={`/admin/schedule/${prevDate}`}
                                className="grid h-8 w-8 place-items-center rounded text-muted hover:bg-surface-high hover:text-ink"
                                aria-label={`Previous day ${prevDate}`}
                                title={prevDate}
                            >
                                <ChevronLeft size={15} aria-hidden="true" />
                            </Link>
                            <span className="px-2.5 font-technical text-xs font-semibold text-ink">
                                {date}
                                {isToday ? (
                                    <span className="ml-1.5 rounded bg-info-soft px-1.5 py-0.5 text-[10px] text-info-strong">
                                        {uiText('today')}
                                    </span>
                                ) : null}
                            </span>
                            <Link
                                href={`/admin/schedule/${nextDate}`}
                                className="grid h-8 w-8 place-items-center rounded text-muted hover:bg-surface-high hover:text-ink"
                                aria-label={`Next day ${nextDate}`}
                                title={nextDate}
                            >
                                <ChevronRight size={15} aria-hidden="true" />
                            </Link>
                        </div>

                        <StatusPill status={schedule.day.status} />

                        <span className="hidden font-technical text-xs text-muted md:inline">
                            {readyBlocks}/{blocks.length} {uiText('ready_sb22a12fd85')}{' '}
                            {formatTimecode(totalScheduledSeconds)} {uiText('loaded_s2cab953f2b')}
                            {firstBlock && lastBlock
                                ? ` · ${formatPlayoutTimeLabel(firstBlock.startTimeSeconds)}–${formatPlayoutTimeLabel(lastEnd)}`
                                : ''}
                        </span>
                    </div>

                    <form
                        action={setDayStatus}
                        className="flex flex-wrap items-center gap-2"
                        aria-label={uiText('broadcast_day_publish_status')}
                    >
                        <label className="inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-md border border-line bg-panel-soft px-2.5 text-xs font-medium text-muted hover:text-ink">
                            <input name="allow_warnings" type="checkbox" />
                            <span>{uiText('allow_warnings')}</span>
                        </label>
                        <div className="inline-flex items-center rounded-md border border-line bg-panel-soft p-0.5">
                            <DayStatusButton
                                value="draft"
                                label={uiText('draft')}
                                current={schedule.day.status}
                            />
                            <DayStatusButton
                                value="ready"
                                label={uiText('ready')}
                                current={schedule.day.status}
                            />
                            <DayStatusButton
                                value="active"
                                label={uiText('active')}
                                current={schedule.day.status}
                                liveTone
                            />
                        </div>
                    </form>
                </div>
            </section>

            <ScheduleHealthPoller
                date={date}
                initial={{
                    generatedAt: new Date().toISOString(),
                    criticalCount: health.criticalCount,
                    warnCount: health.warnCount,
                    issues: health.issues.map((issue) => withScheduleIssueLinks(date, issue)),
                }}
            />

            <ScheduleWorkspace
                date={date}
                schedule={schedule}
                blocks={blocks}
                createAction={addBlock}
                updateAction={updateBlockInline}
                reorderAction={reorderRundown}
                resizeAction={resizeRundownBlock}
                duplicateAction={duplicateRundownBlock}
                archiveAction={archiveRundownBlock}
                bulkCreateAction={bulkCreateCardLoop}
                initialContentValue={initialContentValue(query)}
                initialFilters={initialContentFilters(query)}
                createdBlockId={query.created}
                initialMessage={query.error}
            />

            <details className="surface-panel group mb-5 overflow-hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-surface px-4 py-3 text-sm font-semibold text-ink hover:bg-surface-high marker:hidden">
                    <span className="flex items-center gap-2.5">
                        <Wrench size={15} className="text-muted" aria-hidden="true" />
                        <span>{uiText('more_tools_long_grid_generator')}</span>
                    </span>
                    <span className="flex items-center gap-3">
                        <span className="rounded border border-line bg-panel-soft px-2 py-0.5 font-technical text-[11px] text-muted">
                            {uiText('loaded_s0b363138bb')}
                            <Timecode seconds={totalScheduledSeconds} />
                        </span>
                        <ChevronDown
                            size={15}
                            aria-hidden="true"
                            className="text-muted transition-transform group-open:rotate-180"
                        />
                    </span>
                </summary>
                <div className="border-t border-line bg-panel-soft p-4">
                    <FormHeader
                        title={uiText('long_grid_generator')}
                        detail={uiText(
                            'create_consecutive_blocks_for_long_duration_continuity_tests_with_programs_ad_breaks_',
                        )}
                    />
                    <form
                        action={generateLongSchedule}
                        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6"
                    >
                        <Field label={uiText('start_24_h')}>
                            <input
                                name="start_time"
                                required
                                defaultValue="00:00:00"
                                placeholder="00:00:00"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('total_hours')}>
                            <input
                                name="total_hours"
                                required
                                type="number"
                                min="1"
                                max="24"
                                step="0.5"
                                defaultValue="12"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('program_min')}>
                            <input
                                name="program_minutes"
                                required
                                type="number"
                                min="1"
                                defaultValue="48"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('ad_break_min')}>
                            <input
                                name="ad_break_minutes"
                                required
                                type="number"
                                min="0"
                                max="5"
                                defaultValue="4"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <Field label={uiText('bumper_sec')}>
                            <input
                                name="image_bumper_seconds"
                                required
                                type="number"
                                min="0"
                                defaultValue="30"
                                className="px-3 py-2 font-technical text-sm font-normal"
                            />
                        </Field>
                        <div className="flex flex-col justify-end gap-2">
                            <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-xs font-medium text-ink">
                                <input name="replace_window" type="checkbox" defaultChecked />
                                {uiText('replace_window')}
                            </label>
                        </div>
                        <div className="sm:col-span-2 lg:col-span-6">
                            <SubmitButton
                                className="btn-primary"
                                pendingLabel={uiText('generating_grid')}
                            >
                                {uiText('generate_grid')}
                            </SubmitButton>
                        </div>
                    </form>
                </div>
            </details>
        </AdminShell>
    );
}

function DayStatusButton({
    value,
    label,
    current,
    liveTone = false,
}: {
    value: string;
    label: string;
    current: string;
    liveTone?: boolean;
}) {
    const active = current === value;

    return (
        <button
            type="submit"
            name="status"
            value={value}
            aria-pressed={active}
            className={[
                'min-h-7 rounded px-2.5 text-xs font-semibold transition-colors',
                active
                    ? liveTone
                        ? 'bg-danger text-white shadow-tally-live'
                        : 'bg-surface-selected-positive text-info-strong'
                    : 'text-muted hover:bg-surface-high hover:text-ink',
            ].join(' ')}
        >
            {label}
        </button>
    );
}

function shiftIsoDate(isoDate: string, deltaDays: number) {
    const date = new Date(`${isoDate}T12:00:00Z`);

    if (Number.isNaN(date.getTime())) {
        return isoDate;
    }
    date.setUTCDate(date.getUTCDate() + deltaDays);

    return date.toISOString().slice(0, 10);
}

function scheduleErrorHref(date: string, error: unknown, anchor = 'add-block') {
    const message = error instanceof Error ? error.message : String(error);

    return `/admin/schedule/${date}?error=${encodeURIComponent(message)}#${anchor}`;
}

function formConflictResolution(formData: FormData) {
    const value = String(formData.get('conflict_resolution') || 'insert_shift');

    if (value === 'archive_conflicts' || value === 'strict') {
        return value;
    }

    return 'insert_shift';
}

function initialContentValue(query: { asset?: string; slide?: string }) {
    if (query.asset) {
        return `asset:${query.asset}`;
    }

    if (query.slide) {
        return `slide:${query.slide}`;
    }

    return undefined;
}

function initialContentFilters(query: {
    q?: string;
    kind?: string;
    source?: string;
    show_name?: string;
    month?: string;
    year?: string;
}) {
    return {
        query: query.q,
        kind: normalizeScheduleKind(query.kind),
        source: query.source,
        showName: query.show_name,
        month: query.month,
        year: query.year,
    };
}

function normalizeScheduleKind(kind?: string) {
    if (kind === 'videos') {
        return 'video';
    }

    if (kind === 'graphics' || kind === 'images') {
        return 'image';
    }

    if (kind === 'slides') {
        return 'slide';
    }

    if (kind === 'all') {
        return undefined;
    }

    return kind;
}
