import { ReceiverCheck } from '@/components/output/receiver-check';
import { getTranslations as getUiTranslations } from 'next-intl/server';
import Link from 'next/link';
import { ExternalLink, Radio, ShieldAlert } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { AdminShell } from '@/components/admin/admin-shell';
import { SubmitButton } from '@/components/forms/submit-button';
import { CopyUrlButton } from '@/components/output/copy-url-button';
import { DirectOutputPanel } from '@/components/output/direct-output-panel';
import { OutputMonitorPanel } from '@/components/output/output-monitor-panel';
import { StopBroadcastButton } from '@/components/output/stop-broadcast-button';
import { ClearStateBadge, Field, StatusBanner } from '@/components/ui';
import { StatusPill } from '@/components/ui/localized-status-pill';
import { recordAuditEvent } from '@/lib/audit/audit';
import { getCsrfToken } from '@/lib/auth/csrf';
import { getLiveSchedule } from '@/lib/data';
import { collectOperatorHealth } from '@/lib/health/health-checks';
import { updateProgramDayStatus } from '@/lib/mutations';
import {
    clearOutputOverride,
    getActiveOutputOverride,
    setReutersOutputOverride,
} from '@/lib/output-overrides';
import { liveOutputHref } from '@/lib/auth/output-auth';
import { findActiveSchedule } from '@/lib/scheduling/scheduler';
import { createDaySchema } from '@/lib/schemas';
import { secondsSinceMidnightInTimezone, PLAYOUT_TIMEZONE } from '@/lib/helpers/time';

export default async function AdminOutputPage({
    searchParams,
}: {
    searchParams: Promise<{ tab?: string }>;
}) {
    const uiText = await getUiTranslations('workspaceCopy');

    const direct = (await searchParams).tab === 'direct';
    const tLinear = await getTranslations('linear');
    const [t, tOps, liveBundle] = await Promise.all([
        getTranslations(),
        getTranslations('ops'),
        getLiveSchedule(),
    ]);
    const [healthReport, outputOverride] = await Promise.all([
        collectOperatorHealth({ preloadedLiveSchedule: liveBundle }),
        getActiveOutputOverride(liveBundle.day?.id),
    ]);

    const nowSeconds = secondsSinceMidnightInTimezone(new Date());
    const active = findActiveSchedule(liveBundle, nowSeconds);
    const dayStatus = liveBundle.day?.status ?? 'draft';
    const isLive = dayStatus === 'active' && active.block !== null;
    const dayId = liveBundle.day?.id ?? null;
    const dayDate = liveBundle.day?.airDate ?? null;
    const monitorHref = liveOutputHref(true);

    const broadcastStatusLabel = isLive
        ? tLinear('programActive')
        : dayStatus === 'active'
          ? tLinear('programActive')
          : tLinear('programIdle');

    const activeSourceLabel = active.block
        ? (active.asset?.sourceType ?? active.slide?.slideType ?? '—')
        : '—';
    const activeBlockLabel = active.block?.title ?? t('output.fallback.noActiveBlock');
    const outputHref = liveOutputHref(false);
    const initialMonitor = {
        generatedAt: new Date().toISOString(),
        timezone: liveBundle.day?.timezone ?? PLAYOUT_TIMEZONE,
        serverSeconds: secondsSinceMidnightInTimezone(
            new Date(),
            liveBundle.day?.timezone ?? PLAYOUT_TIMEZONE,
        ),
        day: liveBundle.day
            ? {
                  airDate: liveBundle.day.airDate,
                  status: liveBundle.day.status,
              }
            : null,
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
        override: outputOverride
            ? {
                  id: outputOverride.id,
                  sourceType: outputOverride.sourceType,
                  label: outputOverride.label ?? null,
                  streamProtocol: outputOverride.streamProtocol ?? null,
                  expiresAt: outputOverride.expiresAt ?? null,
              }
            : null,
        mediaError:
            active.asset?.playbackReadinessStatus === 'failed' ||
            active.asset?.playbackReadinessStatus === 'review'
                ? (active.asset.playbackError ?? 'Media playback needs review')
                : null,
    };

    async function stopBroadcast() {
        'use server';

        if (!dayDate) {
            return;
        }
        const parsed = createDaySchema.safeParse({ date: dayDate });

        if (!parsed.success) {
            return;
        }

        if (dayId) {
            const clearResult = await clearOutputOverride(dayId);

            if (!clearResult.success) {
                throw new Error(clearResult.error);
            }
        }
        const updateResult = await updateProgramDayStatus({
            date: parsed.data.date,
            status: 'ready',
            allowWarnings: true,
        });

        if (!updateResult.success) {
            throw new Error(updateResult.error);
        }
        await recordAuditEvent({
            action: 'broadcast.stopped',
            entityType: 'program_days',
            entityId: dayId,
            metadata: { date: parsed.data.date },
        });
    }

    async function setReutersOverride(formData: FormData) {
        'use server';

        if (!dayId) {
            return;
        }
        const result = await setReutersOutputOverride({
            programDayId: dayId,
            streamUrl: String(formData.get('stream_url') || ''),
            label: String(formData.get('label') || 'Reuters live'),
            expiresAt: String(formData.get('expires_at') || ''),
        });

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    async function clearOverride() {
        'use server';

        if (!dayId) {
            return;
        }
        const result = await clearOutputOverride(dayId);

        if (!result.success) {
            throw new Error(result.error);
        }
    }

    return (
        <AdminShell title={t('nav.output')} description={tLinear('outputDescription')}>
            <nav aria-label={t('nav.output')} className="mb-4 flex gap-2">
                <Link
                    href="/admin/output?tab=browser"
                    aria-current={!direct ? 'page' : undefined}
                    className={!direct ? 'btn-primary' : 'btn-secondary'}
                >
                    {tLinear('browser')}
                </Link>
                <Link
                    href="/admin/output?tab=direct"
                    aria-current={direct ? 'page' : undefined}
                    className={direct ? 'btn-primary' : 'btn-secondary'}
                >
                    {tLinear('direct')}
                </Link>
            </nav>
            {direct && <DirectOutputPanel csrf={await getCsrfToken()} />}
            <p className="mb-4 text-sm text-muted">{tLinear('checkReceiver')}</p>
            {dayDate && <ReceiverCheck date={dayDate} />}
            <details className="surface-panel mb-4 p-4">
                <summary className="cursor-pointer font-semibold">{tLinear('preview')}</summary>
                <iframe
                    loading="lazy"
                    title={tLinear('preview')}
                    src={outputHref}
                    allow="autoplay; fullscreen"
                    className="mt-4 aspect-video w-full border-0"
                />
            </details>
            {healthReport.status !== 'ok' ? (
                <StatusBanner
                    tone={healthReport.status === 'fail' ? 'danger' : 'warn'}
                    label={uiText('broadcast_health')}
                    title={
                        healthReport.status === 'fail'
                            ? 'Production health failing'
                            : 'Output degraded'
                    }
                    detail={uiText('open_admin_health_before_handoff_or_unattended_operation')}
                    action={
                        <a className="btn-secondary" href="/admin/health">
                            {uiText('admin_health')}
                        </a>
                    }
                />
            ) : null}

            <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                    <div className="surface-panel p-5" id="browser-output">
                        {!direct && (
                            <>
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2.5">
                                            <p className="eyebrow text-accent-positive">
                                                {uiText('capture_url')}
                                            </p>
                                            <StatusPill
                                                status={isLive ? 'on_air' : 'draft'}
                                                label={
                                                    isLive
                                                        ? tLinear('programActive')
                                                        : tLinear('programIdle')
                                                }
                                            />
                                        </div>
                                        <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
                                            {uiText('browser_output')}
                                        </h2>
                                        <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
                                            {uiText(
                                                'open_this_page_on_the_capture_machine_click_start_output_once_then_capture_the_browse',
                                            )}
                                        </p>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <a
                                            className="btn-primary"
                                            href={outputHref}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            <ExternalLink size={14} aria-hidden="true" />
                                            {uiText('open_output_page')}
                                        </a>
                                        <CopyUrlButton href={outputHref} />
                                        <a
                                            className="btn-secondary"
                                            href={monitorHref}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            {uiText('debug_view')}
                                        </a>
                                    </div>
                                </div>
                            </>
                        )}
                        <div className="mt-5 grid gap-3 md:grid-cols-3">
                            <StatusTile label={uiText('state')} value={broadcastStatusLabel} />
                            <StatusTile label={uiText('source')} value={activeSourceLabel} />
                            <StatusTile label={uiText('block')} value={activeBlockLabel} />
                        </div>

                        <div className="mt-5">
                            <OutputMonitorPanel initial={initialMonitor} />
                        </div>
                    </div>
                </div>

                <details
                    className="surface-panel w-full shrink-0 overflow-hidden lg:w-[340px]"
                    aria-label={uiText('operator_controls')}
                >
                    <summary className="cursor-pointer p-4 font-semibold">
                        {tLinear('advanced')}
                    </summary>
                    <Link href="/live" className="btn-secondary m-4">
                        {tLinear('liveTools')}
                    </Link>
                    <ControlSection title={uiText('broadcast_status')}>
                        <div className="flex items-center justify-between gap-2">
                            <ClearStateBadge
                                tone={isLive ? 'danger' : dayStatus === 'active' ? 'warn' : 'info'}
                            >
                                <Radio size={11} aria-hidden="true" />
                                {broadcastStatusLabel}
                            </ClearStateBadge>
                            <span className="font-technical text-[11px] text-muted">
                                {dayDate ?? 'No active day'}
                            </span>
                        </div>
                        {active.block ? (
                            <p className="mt-2 truncate text-xs font-medium text-ink">
                                {active.block.title}
                            </p>
                        ) : null}
                    </ControlSection>

                    <ControlSection title={uiText('active_source')}>
                        <p className="font-technical text-xs font-semibold uppercase text-ink">
                            {activeSourceLabel}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-muted">
                            {uiText(
                                'change_the_active_source_from_the_scheduled_block_or_trigger_a_live_override_below',
                            )}
                        </p>
                        {outputOverride ? (
                            <div className="mt-2.5 rounded-md border border-info-line bg-info-soft px-3 py-2 text-xs font-medium text-info-strong">
                                {uiText('override_active')}
                                {outputOverride.label ?? outputOverride.sourceType}
                            </div>
                        ) : null}
                    </ControlSection>

                    <ControlSection title={uiText('reuters_live_override')}>
                        <form action={setReutersOverride} className="grid gap-3">
                            <Field label={uiText('label')}>
                                <input
                                    name="label"
                                    placeholder={uiText('reuters_live')}
                                    className="px-3 py-2 text-xs font-normal"
                                />
                            </Field>
                            <Field label={uiText('stream_url')}>
                                <input
                                    name="stream_url"
                                    required
                                    placeholder={uiText('hls_m3u8_or_rtmp_url')}
                                    className="px-3 py-2 text-xs font-normal"
                                />
                            </Field>
                            <Field label={uiText('expires_at_optional')}>
                                <input
                                    name="expires_at"
                                    type="datetime-local"
                                    className="px-3 py-2 text-xs font-normal"
                                />
                            </Field>
                            <SubmitButton
                                className="btn-secondary w-full"
                                pendingLabel={uiText('applying_override')}
                            >
                                {uiText('set_reuters_live')}
                            </SubmitButton>
                        </form>
                        {outputOverride ? (
                            <form action={clearOverride} className="mt-2.5">
                                <SubmitButton
                                    className="btn-primary w-full"
                                    pendingLabel={uiText('restoring')}
                                >
                                    {uiText('return_to_schedule')}
                                </SubmitButton>
                            </form>
                        ) : null}
                    </ControlSection>

                    <ControlSection title={uiText('emergency_stop')}>
                        <StopBroadcastButton
                            action={stopBroadcast}
                            disabled={dayStatus !== 'active' && !outputOverride}
                            label={tOps('stopBroadcast')}
                            confirmMessage="Stop the broadcast? This will revert the day status to 'ready' and clear any active override."
                        />
                        {!isLive ? (
                            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                                <ShieldAlert size={13} aria-hidden="true" />
                                {uiText('active_only_while_a_broadcast_day_is_on_air')}
                            </p>
                        ) : null}
                    </ControlSection>
                </details>
            </div>
        </AdminShell>
    );
}

function ControlSection({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="border-b border-line px-4 py-4 last:border-b-0">
            <h2 className="technical-label mb-3 text-[10px] text-muted">{title}</h2>
            {children}
        </section>
    );
}

function StatusTile({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg border border-line bg-panel-soft p-3">
            <p className="technical-label text-[10px] text-muted">{label}</p>
            <p className="mt-1 truncate font-display text-sm font-semibold text-ink">{value}</p>
        </div>
    );
}
