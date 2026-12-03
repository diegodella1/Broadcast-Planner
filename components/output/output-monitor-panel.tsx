'use client';

import { ChevronDown, Radio } from 'lucide-react';
import { useEffect, useState } from 'react';

import { formatTimecode } from '@/lib/helpers/time';

type MonitorPayload = {
    generatedAt: string;
    timezone: string;
    serverSeconds: number;
    day: { airDate: string; status: string } | null;
    block: {
        title: string;
        status: string;
        elapsedInBlock: number;
        durationSeconds: number;
    } | null;
    asset: {
        id?: string;
        title: string;
        sourceType: string;
        status: string;
        lifecycleState: string;
        playbackReadinessStatus: string;
        playbackError: string | null;
    } | null;
    fallback: { title: string } | null;
    fallbackReason: string | null;
    override: {
        id: string;
        sourceType: string;
        label: string | null;
        streamProtocol: string | null;
        expiresAt: string | null;
    } | null;
    mediaError: string | null;
};

export function OutputMonitorPanel({ initial }: { initial: MonitorPayload }) {
    const [payload, setPayload] = useState(initial);
    const [clientSeconds, setClientSeconds] = useState(initial.serverSeconds);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const timer = window.setInterval(() => {
            setClientSeconds((value) => (value + 1) % 86400);
        }, 1000);

        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout>;
        let controller: AbortController | null = null;
        const refresh = async () => {
            controller = new AbortController();
            const timeout = setTimeout(() => controller?.abort(), 10000);

            try {
                const response = await fetch('/api/output/monitor', {
                    cache: 'no-store',
                    signal: controller.signal,
                });

                if (!response.ok) {
                    throw new Error(`Monitor returned ${response.status}`);
                }
                const next = (await response.json()) as MonitorPayload;

                if (cancelled) {
                    return;
                }
                setPayload(next);
                setClientSeconds(next.serverSeconds);
                setError(null);
            } catch (refreshError) {
                if (!cancelled) {
                    setError(
                        refreshError instanceof Error
                            ? refreshError.message
                            : 'Monitor refresh failed',
                    );
                }
            } finally {
                clearTimeout(timeout);

                if (!cancelled) {
                    timer = setTimeout(refresh, 2000);
                }
            }
        };
        void refresh();

        return () => {
            cancelled = true;
            clearTimeout(timer);
            controller?.abort();
        };
    }, []);

    const clockSkew = Math.abs(clientSeconds - payload.serverSeconds);
    const elapsed = payload.block?.elapsedInBlock ?? 0;
    const duration = payload.block?.durationSeconds ?? 0;
    const remaining = duration > 0 ? Math.max(0, duration - elapsed) : 0;
    const progress = duration > 0 ? Math.min(100, Math.max(0, (elapsed / duration) * 100)) : 0;
    const isOnAir = Boolean(payload.block);

    return (
        <div className="grid gap-3">
            <section className="overflow-hidden rounded-lg border border-line-strong bg-panel shadow-panel">
                <div className="flex min-h-10 items-center justify-between gap-3 border-b border-line bg-panel-soft px-3.5">
                    <div className="flex items-center gap-2">
                        <span
                            className={[
                                'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 font-technical text-[10px] font-bold uppercase tracking-wider',
                                isOnAir
                                    ? 'bg-danger text-white shadow-tally-live'
                                    : 'border border-success-line bg-success-soft text-success-strong',
                            ].join(' ')}
                        >
                            <span
                                aria-hidden="true"
                                className={[
                                    'h-1.5 w-1.5 rounded-full',
                                    isOnAir ? 'animate-pulse bg-white' : 'bg-success',
                                ].join(' ')}
                            />
                            {isOnAir ? 'SCHEDULE ACTIVE' : 'SCHEDULE STANDBY'}
                        </span>
                        {error ? (
                            <span className="font-technical text-[10px] text-danger-strong">
                                Sync error
                            </span>
                        ) : (
                            <span className="hidden font-technical text-[10px] text-muted sm:inline">
                                2s sync · skew {clockSkew}s
                            </span>
                        )}
                    </div>
                    <span className="font-technical text-xs font-semibold text-info-strong">
                        {formatTimecode(clientSeconds)}
                    </span>
                </div>

                <div className="admin-grid relative grid min-h-52 place-items-center overflow-hidden bg-panel p-6 text-center">
                    <div className="relative max-w-xl">
                        <p className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/90 px-2.5 py-0.5 font-technical text-[10px] font-semibold uppercase tracking-wider text-muted">
                            <Radio size={11} className="text-accent-positive" aria-hidden="true" />
                            {payload.asset?.sourceType ?? payload.fallbackReason ?? 'No source'}
                        </p>
                        <h3 className="mt-3 font-display text-2xl font-semibold tracking-tight text-ink">
                            {payload.block?.title ?? payload.fallback?.title ?? 'No active block'}
                        </h3>
                        <div className="mt-3 flex flex-wrap items-center justify-center gap-3 font-technical text-sm">
                            {payload.block ? (
                                <>
                                    <span className="text-info-strong">
                                        {formatTimecode(elapsed)} / {formatTimecode(duration)}
                                    </span>
                                    <span className="rounded border border-line bg-surface px-2 py-0.5 text-xs text-muted">
                                        -{formatTimecode(remaining)} left
                                    </span>
                                </>
                            ) : (
                                <span className="text-success-strong">READY FOR PROGRAM</span>
                            )}
                        </div>
                    </div>
                </div>

                <div className="h-1.5 bg-panel-soft">
                    <div
                        className={
                            isOnAir
                                ? 'h-full bg-danger transition-all'
                                : 'h-full bg-accent-positive'
                        }
                        style={{ width: `${progress}%` }}
                    />
                </div>

                <div className="grid gap-3 border-t border-line bg-surface px-4 py-3 sm:grid-cols-3">
                    <MetricLine label="Source" value={payload.asset?.title ?? 'none'} />
                    <MetricLine label="Fallback" value={payload.fallback?.title ?? 'none'} />
                    <MetricLine
                        label="Signal"
                        value={payload.mediaError ? 'needs attention' : 'ready'}
                        tone={payload.mediaError ? 'danger' : 'ok'}
                    />
                </div>
            </section>

            {payload.day ? (
                <div className="rounded-lg border border-info-line bg-info-soft px-3.5 py-2.5">
                    <p className="technical-label text-[10px] text-info-strong">Browser output</p>
                    <p className="mt-0.5 text-xs leading-5 text-ink/85" aria-live="polite">
                        Open `/output/live`, click Start Output once, and capture the browser in
                        OBS/vMix.
                    </p>
                </div>
            ) : null}

            <details className="group rounded-lg border border-line bg-panel-soft">
                <summary className="flex cursor-pointer list-none items-center justify-between px-3.5 py-2.5 font-display text-xs font-semibold text-ink hover:bg-surface marker:hidden">
                    <span>Signal diagnostics</span>
                    <ChevronDown
                        size={14}
                        aria-hidden="true"
                        className="text-muted transition-transform group-open:rotate-180"
                    />
                </summary>
                <dl className="grid gap-2 border-t border-line px-3.5 py-3 text-xs sm:grid-cols-2">
                    <MetricLine label="Day" value={payload.day?.airDate ?? 'none'} />
                    <MetricLine label="Day status" value={payload.day?.status ?? 'none'} />
                    <MetricLine label="Block" value={payload.block?.title ?? 'none'} />
                    <MetricLine
                        label="Elapsed"
                        value={
                            payload.block
                                ? `${formatTimecode(payload.block.elapsedInBlock)} / ${formatTimecode(payload.block.durationSeconds)}`
                                : 'n/a'
                        }
                    />
                    <MetricLine label="Asset" value={payload.asset?.title ?? 'none'} />
                    <MetricLine label="Asset status" value={payload.asset?.status ?? 'n/a'} />
                    <MetricLine label="Lifecycle" value={payload.asset?.lifecycleState ?? 'n/a'} />
                    <MetricLine label="Fallback" value={payload.fallback?.title ?? 'none'} />
                    <MetricLine
                        label="Fallback reason"
                        value={payload.fallbackReason ?? 'normal'}
                    />
                    <MetricLine
                        label="Override"
                        value={
                            payload.override
                                ? `${payload.override.label ?? payload.override.sourceType} (${payload.override.streamProtocol ?? 'source'})`
                                : 'none'
                        }
                    />
                    <MetricLine
                        label="Verification"
                        value={payload.asset?.playbackReadinessStatus ?? 'n/a'}
                    />
                    <MetricLine
                        label="Media error"
                        value={payload.mediaError ?? payload.asset?.playbackError ?? 'none'}
                    />
                    <MetricLine label="Clock skew" value={`${clockSkew}s`} />
                    <MetricLine
                        label="Monitor"
                        value={error ?? `ok ${new Date(payload.generatedAt).toLocaleTimeString()}`}
                    />
                </dl>
            </details>
        </div>
    );
}

function MetricLine({
    label,
    value,
    tone = 'neutral',
}: {
    label: string;
    value: string;
    tone?: 'neutral' | 'ok' | 'danger';
}) {
    const valueClass =
        tone === 'ok'
            ? 'text-success-strong'
            : tone === 'danger'
              ? 'text-danger-strong'
              : 'text-ink';

    return (
        <div className="flex items-baseline justify-between gap-3">
            <dt className="shrink-0 text-xs text-muted">{label}</dt>
            <dd
                className={`min-w-0 truncate text-right font-technical text-xs font-medium ${valueClass}`}
            >
                {value}
            </dd>
        </div>
    );
}
