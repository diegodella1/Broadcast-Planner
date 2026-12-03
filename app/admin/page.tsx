import { getTranslations as getUiTranslations } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import { BroadcastReadiness } from '@/components/admin/broadcast-readiness';
import { TomorrowPanel } from '@/components/admin/tomorrow-panel';
import { getGlobalFallbackCarousel, selectFallbackCarouselSlide } from '@/lib/fallback-carousel';
import { findPlayableFallback } from '@/lib/scheduling/fallback';
import {
    AlertTriangle,
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    MonitorPlay,
    Radio,
    Video,
} from 'lucide-react';
import Link from 'next/link';

import { AdminShell } from '@/components/admin/admin-shell';
import { OutputMonitorPanel } from '@/components/output/output-monitor-panel';
import { PlayoutTime } from '@/components/output/playout-time';
import { ButtonLink, EmptyState, MetricTile, Notice, PrimaryActionPanel } from '@/components/ui';
import { StatusPill } from '@/components/ui/localized-status-pill';
import { Timecode } from '@/components/ui/timecode';
import { getAssetSummaries, getDays, getScheduleForDate, getRunbookState } from '@/lib/data';
import { collectOperatorHealth } from '@/lib/health/health-checks';
import { analyzeSchedule } from '@/lib/scheduling/schedule-health';
import { findActiveSchedule } from '@/lib/scheduling/scheduler';
import {
    isoDateInTimezone,
    PLAYOUT_TIMEZONE,
    secondsSinceMidnightInTimezone,
} from '@/lib/helpers/time';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
    const uiText = await getUiTranslations('workspaceCopy');

    const tLinear = await getTranslations('linear');
    const tNav = await getTranslations('nav');
    const carousel = await getGlobalFallbackCarousel();
    const today = isoDateInTimezone(new Date(), PLAYOUT_TIMEZONE);
    const [days, schedule, assets] = await Promise.all([
        getDays(),
        getScheduleForDate(today),
        getAssetSummaries(),
    ]);
    const checks = schedule.day ? await getRunbookState(schedule.day.id) : [];
    const receiverVerified = checks.some(
        (check) =>
            check.section === 'preflight' && check.itemKey === 'audio-video-check' && check.checked,
    );
    const healthReport = await collectOperatorHealth();
    const blocks = [...schedule.blocks].sort((a, b) => a.startTimeSeconds - b.startTimeSeconds);
    const health = analyzeSchedule(schedule, blocks);
    const nowSeconds = secondsSinceMidnightInTimezone(new Date());
    const active = findActiveSchedule(schedule, nowSeconds);
    const upcomingBlocks = blocks.filter(
        (block) => block.startTimeSeconds + block.durationSeconds > nowSeconds,
    );
    const displayBlocks = upcomingBlocks.length ? upcomingBlocks.slice(0, 8) : blocks.slice(0, 8);
    const readyAssets = assets.filter((asset) => asset.status === 'ready').length;
    const reviewAssets = assets.filter(
        (asset) =>
            asset.status !== 'ready' || (asset.mediaKind === 'video' && !asset.durationSeconds),
    ).length;
    const scheduledHours = blocks.reduce((total, block) => total + block.durationSeconds, 0) / 3600;
    const initialMonitor = {
        generatedAt: new Date().toISOString(),
        timezone: schedule.day?.timezone ?? PLAYOUT_TIMEZONE,
        serverSeconds: nowSeconds,
        day: schedule.day ? { airDate: schedule.day.airDate, status: schedule.day.status } : null,
        block: active.block
            ? {
                  title: active.block.title,
                  status: active.block.status,
                  elapsedInBlock: active.elapsedInBlock,
                  durationSeconds: active.block.durationSeconds,
              }
            : null,
        asset: active.asset
            ? {
                  id: active.asset.id,
                  title: active.asset.title,
                  sourceType: active.asset.sourceType,
                  status: active.asset.status,
                  lifecycleState: active.asset.lifecycleState ?? 'reviewed',
                  playbackReadinessStatus: active.asset.playbackReadinessStatus ?? 'unchecked',
                  playbackError: active.asset.playbackError ?? null,
              }
            : null,
        fallback: active.fallbackAsset ? { title: active.fallbackAsset.title } : null,
        fallbackReason: active.reason ?? null,
        override: null,
        mediaError:
            active.asset?.playbackReadinessStatus === 'failed' ||
            active.asset?.playbackReadinessStatus === 'review'
                ? (active.asset.playbackError ?? 'Media playback needs review')
                : null,
    };

    const needsOnboarding = !assets.length || !blocks.length;

    return (
        <AdminShell
            title={tNav('cockpit')}
            description={tLinear('homeDescription')}
            actions={
                <>
                    <ButtonLink href={`/admin/schedule/${today}`}>
                        {uiText('today_s_rundown')}
                    </ButtonLink>
                    <ButtonLink href="/admin/output" variant="secondary">
                        {uiText('output_control')}
                    </ButtonLink>
                </>
            }
        >
            {healthReport.status !== 'ok' ? (
                <Notice
                    tone={healthReport.status === 'fail' ? 'danger' : 'warn'}
                    title={
                        healthReport.status === 'fail'
                            ? 'Production health failing'
                            : 'Health degraded'
                    }
                >
                    <Link href="/admin/health" className="font-semibold underline">
                        {uiText('open_system_health')}
                    </Link>{' '}
                    {uiText('before_handoff_or_unattended_operation')}
                </Notice>
            ) : null}

            <BroadcastReadiness
                receiverVerified={receiverVerified}
                date={today}
                contentReady={
                    readyAssets > 0 ||
                    schedule.slideAssets.some((slide) => slide.status === 'ready')
                }
                scheduleReady={blocks.length > 0 && health.criticalCount === 0}
                fallbackReady={Boolean(
                    findPlayableFallback(schedule.mediaAssets) ||
                    selectFallbackCarouselSlide(carousel, schedule, nowSeconds),
                )}
                active={schedule.day?.status === 'active'}
            />
            <TomorrowPanel />
            {needsOnboarding ? (
                <PrimaryActionPanel
                    eyebrow={uiText('quick_start')}
                    title={
                        !assets.length ? 'Add your first video or plate' : "Build today's rundown"
                    }
                    detail={
                        !assets.length
                            ? 'Upload media or configure live plates in Asset Library, then schedule them on today’s timeline.'
                            : `${readyAssets}/${assets.length} library items are ready. Place your first block on ${today} to start playout.`
                    }
                    action={
                        <ButtonLink
                            href={!assets.length ? '/admin/assets' : `/admin/schedule/${today}`}
                        >
                            {!assets.length ? 'Open Asset Library' : 'Open Today’s Rundown'}
                        </ButtonLink>
                    }
                />
            ) : null}

            <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_380px]">
                {/* Primary Control Column */}
                <div className="grid content-start gap-5">
                    <div className="surface-panel p-4">
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                                <h2 className="truncate font-display text-lg font-semibold text-ink">
                                    {schedule.day?.title ?? `Programming ${today}`}
                                </h2>
                                <p className="font-technical text-xs text-muted">
                                    {today} · {schedule.day?.timezone ?? PLAYOUT_TIMEZONE}
                                </p>
                            </div>
                            <StatusPill status={schedule.day?.status ?? 'missing'} />
                        </div>
                        <OutputMonitorPanel initial={initialMonitor} />
                    </div>

                    <div className="surface-panel overflow-hidden">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-panel-soft px-4 py-3">
                            <div>
                                <h2 className="font-display text-base font-semibold text-ink">
                                    {uiText('upcoming_today')}
                                </h2>
                                <p className="mt-0.5 text-xs text-muted">
                                    {uiText('next_scheduled_blocks_on')}
                                    {today}
                                    {uiText('click_any_block_to_inspect')}
                                </p>
                            </div>
                            <Link
                                href={`/admin/schedule/${today}`}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent-positive hover:underline"
                            >
                                {uiText('full_rundown')}
                                <ArrowRight size={13} aria-hidden="true" />
                            </Link>
                        </div>

                        {displayBlocks.length ? (
                            <div className="divide-y divide-line">
                                {displayBlocks.map((block) => {
                                    const isCurrent = active.block?.id === block.id;

                                    return (
                                        <Link
                                            key={block.id}
                                            href={`/admin/schedule/${today}/blocks/${block.id}`}
                                            className={[
                                                'grid gap-2 px-4 py-3 text-sm transition-colors md:grid-cols-[88px_minmax(0,1fr)_96px_100px] md:items-center',
                                                isCurrent
                                                    ? 'border-l-[3px] border-l-danger bg-danger-soft/50 hover:bg-danger-soft/75'
                                                    : 'hover:bg-surface-high',
                                            ].join(' ')}
                                        >
                                            <span className="font-technical text-xs font-semibold text-ink">
                                                <PlayoutTime
                                                    airDate={today}
                                                    seconds={block.startTimeSeconds}
                                                />
                                            </span>
                                            <span className="min-w-0">
                                                <span className="block truncate font-semibold text-ink">
                                                    {block.title}
                                                </span>
                                                <span className="font-technical text-[11px] uppercase text-muted">
                                                    {block.blockType}
                                                </span>
                                            </span>
                                            <span className="font-technical text-xs text-muted">
                                                <Timecode seconds={block.durationSeconds} />
                                            </span>
                                            <span className="md:flex md:justify-end">
                                                <StatusPill
                                                    status={isCurrent ? 'on_air' : block.status}
                                                />
                                            </span>
                                        </Link>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="p-4">
                                <EmptyState
                                    title={uiText('no_blocks_scheduled_today')}
                                    action={
                                        <ButtonLink href={`/admin/schedule/${today}`}>
                                            {uiText('open_timeline')}
                                        </ButtonLink>
                                    }
                                >
                                    {uiText(
                                        'add_blocks_to_today_s_rundown_or_generate_a_day_from_a_template',
                                    )}
                                </EmptyState>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Operational Rail */}
                <aside className="grid content-start gap-4">
                    <section className="grid grid-cols-2 gap-3">
                        <MetricTile
                            label={uiText('blocks_today')}
                            value={String(blocks.length)}
                            detail={`${scheduledHours.toFixed(1)}h loaded`}
                            tone={blocks.length ? 'info' : 'warn'}
                            href={`/admin/schedule/${today}`}
                        />
                        <MetricTile
                            label={uiText('ready_media')}
                            value={`${readyAssets}/${assets.length}`}
                            detail={reviewAssets ? `${reviewAssets} need review` : 'All verified'}
                            tone={reviewAssets ? 'warn' : 'ok'}
                            href="/admin/assets"
                        />
                        <MetricTile
                            label={uiText('schedule')}
                            value={
                                health.criticalCount
                                    ? `${health.criticalCount} crit`
                                    : health.warnCount
                                      ? `${health.warnCount} warn`
                                      : 'Clear'
                            }
                            detail={`${schedule.layers.length} overlays`}
                            tone={
                                health.criticalCount ? 'danger' : health.warnCount ? 'warn' : 'ok'
                            }
                            href={`/admin/schedule/${today}`}
                        />
                        <MetricTile
                            label={uiText('program_days')}
                            value={String(days.length)}
                            detail={uiText('in_calendar')}
                            href="/admin/calendar"
                        />
                    </section>

                    <section className="surface-panel p-4">
                        <div className="flex items-center justify-between gap-2">
                            <h2 className="font-display text-sm font-semibold text-ink">
                                {uiText('schedule_alerts')}
                            </h2>
                            <span className="font-technical text-[11px] text-muted">
                                {health.issues.length}
                            </span>
                        </div>
                        <div className="mt-3 grid gap-2">
                            {health.issues.slice(0, 6).map((issue) => (
                                <Link
                                    key={issue.id}
                                    href={
                                        issue.blockId
                                            ? `/admin/schedule/${today}/blocks/${issue.blockId}`
                                            : `/admin/schedule/${today}`
                                    }
                                    className={
                                        issue.severity === 'critical'
                                            ? 'rounded-md border border-danger-line bg-danger-soft px-3 py-2 text-xs text-danger-strong hover:bg-danger-soft/80'
                                            : 'rounded-md border border-warn-line bg-warn-soft px-3 py-2 text-xs text-warn-strong hover:bg-warn-soft/80'
                                    }
                                >
                                    <span className="flex items-center gap-1.5 font-semibold">
                                        <AlertTriangle size={12} aria-hidden="true" />
                                        {issue.title}
                                    </span>
                                    <span className="mt-0.5 block text-ink/80">{issue.detail}</span>
                                </Link>
                            ))}
                            {!health.issues.length ? (
                                <p className="flex items-center gap-2 rounded-md border border-success-line bg-success-soft px-3 py-2.5 text-xs font-semibold text-success-strong">
                                    <CheckCircle2 size={14} aria-hidden="true" />
                                    {uiText('no_schedule_issues_detected_today')}
                                </p>
                            ) : null}
                        </div>
                    </section>

                    <section className="surface-panel p-4">
                        <p className="technical-label text-[10px] text-muted">
                            {uiText('quick_operator_actions')}
                        </p>
                        <div className="mt-3 grid gap-1.5">
                            <QuickRow
                                href={`/admin/schedule/${today}#bulk-cards`}
                                icon={<Radio size={15} className="text-danger-strong" />}
                                title={tLinear('loopBuilder')}
                                detail={tLinear('loopDetail')}
                            />
                            <QuickRow
                                href="/admin/assets"
                                icon={<Video size={15} className="text-accent-positive" />}
                                title={uiText('ingest_media')}
                                detail={uiText('upload_files_or_public_urls')}
                            />
                            <QuickRow
                                href="/admin/calendar"
                                icon={<CalendarDays size={15} className="text-creative-strong" />}
                                title={uiText('calendar')}
                                detail={uiText('plan_upcoming_broadcast_days')}
                            />
                            <QuickRow
                                href="/admin/output"
                                icon={<MonitorPlay size={15} className="text-success-strong" />}
                                title={uiText('output_control')}
                                detail={uiText('obs_vmix_capture_url_overrides')}
                            />
                        </div>
                    </section>
                </aside>
            </section>
        </AdminShell>
    );
}

function QuickRow({
    href,
    icon,
    title,
    detail,
}: {
    href: string;
    icon: React.ReactNode;
    title: string;
    detail: string;
}) {
    return (
        <Link
            href={href}
            className="group flex items-center gap-3 rounded-md border border-line bg-panel-soft px-3 py-2.5 text-sm hover:border-line-strong hover:bg-surface-high"
        >
            <span className="shrink-0">{icon}</span>
            <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-ink">{title}</span>
                <span className="block truncate text-xs text-muted">{detail}</span>
            </span>
            <ArrowRight
                size={14}
                aria-hidden="true"
                className="shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
            />
        </Link>
    );
}
