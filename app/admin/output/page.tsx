import { ExternalLink, Radio, ShieldAlert } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { AdminShell } from '@/components/admin/admin-shell';
import { SubmitButton } from '@/components/forms/submit-button';
import { CopyUrlButton } from '@/components/output/copy-url-button';
import { DirectOutputPanel } from '@/components/output/direct-output-panel';
import { OutputMonitorPanel } from '@/components/output/output-monitor-panel';
import { StopBroadcastButton } from '@/components/output/stop-broadcast-button';
import { ClearStateBadge, Field, StatusBanner } from '@/components/ui';
import { StatusPill } from '@/components/ui/status-pill';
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
import {
    secondsSinceMidnightInTimezone,
    isoDateInTimezone,
    PLAYOUT_TIMEZONE,
} from '@/lib/helpers/time';

export default async function AdminOutputPage() {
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
    const dayDate = liveBundle.day
        ? isoDateInTimezone(new Date(), liveBundle.day.timezone ?? PLAYOUT_TIMEZONE)
        : null;
    const monitorHref = liveOutputHref(true);

    const broadcastStatusLabel = isLive
        ? t('chrome.onAir')
        : dayStatus === 'active'
          ? 'Paused'
          : 'Idle';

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
        <AdminShell title={t('chrome.output')} description={t('schedule.broadcast')}>
            <DirectOutputPanel csrf={await getCsrfToken()} />
            {healthReport.status !== 'ok' ? (
                <StatusBanner
                    tone={healthReport.status === 'fail' ? 'danger' : 'warn'}
                    label="Broadcast health"
                    title={
                        healthReport.status === 'fail'
                            ? 'Production health failing'
                            : 'Output degraded'
                    }
                    detail="Open Admin Health before handoff or unattended operation."
                    action={
                        <a className="btn-secondary" href="/admin/health">
                            Admin Health
                        </a>
                    }
                />
            ) : null}

            <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                <div className="min-w-0 flex-1">
                    <div className="surface-panel p-5" id="browser-output">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2.5">
                                    <p className="eyebrow text-accent-positive">Capture URL</p>
                                    <StatusPill
                                        status={isLive ? 'on_air' : 'draft'}
                                        label={isLive ? t('chrome.onAir') : t('chrome.offAir')}
                                    />
                                </div>
                                <h2 className="mt-2 font-display text-2xl font-semibold text-ink">
                                    Browser output
                                </h2>
                                <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted">
                                    Open this page on the capture machine, click Start Output once,
                                    then capture the browser window in OBS/vMix.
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
                                    Open output page
                                </a>
                                <CopyUrlButton href={outputHref} />
                                <a
                                    className="btn-secondary"
                                    href={monitorHref}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Debug view
                                </a>
                            </div>
                        </div>

                        <div className="mt-5 grid gap-3 md:grid-cols-3">
                            <StatusTile label="State" value={broadcastStatusLabel} />
                            <StatusTile label="Source" value={activeSourceLabel} />
                            <StatusTile label="Block" value={activeBlockLabel} />
                        </div>

                        <div className="mt-5">
                            <OutputMonitorPanel initial={initialMonitor} />
                        </div>
                    </div>
                </div>

                <aside
                    className="surface-panel w-full shrink-0 overflow-hidden lg:w-[340px]"
                    aria-label="Operator controls"
                >
                    <ControlSection title="Broadcast status">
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

                    <ControlSection title="Active source">
                        <p className="font-technical text-xs font-semibold uppercase text-ink">
                            {activeSourceLabel}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-muted">
                            Change the active source from the scheduled block or trigger a live
                            override below.
                        </p>
                        {outputOverride ? (
                            <div className="mt-2.5 rounded-md border border-info-line bg-info-soft px-3 py-2 text-xs font-medium text-info-strong">
                                Override active: {outputOverride.label ?? outputOverride.sourceType}
                            </div>
                        ) : null}
                    </ControlSection>

                    <ControlSection title="Reuters live override">
                        <form action={setReutersOverride} className="grid gap-3">
                            <Field label="Label">
                                <input
                                    name="label"
                                    placeholder="Reuters live"
                                    className="px-3 py-2 text-xs font-normal"
                                />
                            </Field>
                            <Field label="Stream URL">
                                <input
                                    name="stream_url"
                                    required
                                    placeholder="HLS .m3u8 or RTMP URL"
                                    className="px-3 py-2 text-xs font-normal"
                                />
                            </Field>
                            <Field label="Expires at (optional)">
                                <input
                                    name="expires_at"
                                    type="datetime-local"
                                    className="px-3 py-2 text-xs font-normal"
                                />
                            </Field>
                            <SubmitButton
                                className="btn-secondary w-full"
                                pendingLabel="Applying override..."
                            >
                                Set Reuters live
                            </SubmitButton>
                        </form>
                        {outputOverride ? (
                            <form action={clearOverride} className="mt-2.5">
                                <SubmitButton
                                    className="btn-primary w-full"
                                    pendingLabel="Restoring..."
                                >
                                    Return to schedule
                                </SubmitButton>
                            </form>
                        ) : null}
                    </ControlSection>

                    <ControlSection title="Emergency stop">
                        <StopBroadcastButton
                            action={stopBroadcast}
                            disabled={!isLive}
                            label={tOps('stopBroadcast')}
                            confirmMessage="Stop the broadcast? This will revert the day status to 'ready' and clear any active override."
                        />
                        {!isLive ? (
                            <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                                <ShieldAlert size={13} aria-hidden="true" />
                                Active only while a broadcast day is on air.
                            </p>
                        ) : null}
                    </ControlSection>
                </aside>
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
