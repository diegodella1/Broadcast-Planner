'use client';

import { RadioTower, Search } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';

import { openCommandPalette } from '@/components/ui/command-palette';
import { formatPlayoutTimeLabel, formatTimecode } from '@/lib/helpers/time';

export type InitialTallyState = {
    ok: boolean;
    activeTitle: string | null;
    nextTitle: string | null;
    nextSeconds: number | null;
    fallbackTitle: string | null;
    health: 'ok' | 'degraded' | 'fail';
    dayStatus: string;
    serverSeconds: number;
    timezone: string;
    elapsedInBlock: number | null;
    durationSeconds: number | null;
};

export type TallyLabels = {
    onAir: string;
    standby: string;
    now: string;
    next: string;
    fallback: string;
    health: string;
    day: string;
    nothingScheduled: string;
    statusUnavailable: string;
    noNextBlock: string;
    missing: string;
};

type MonitorResponse = {
    serverSeconds?: number;
    timezone?: string;
    day?: { airDate: string; status: string } | null;
    block?: {
        title: string;
        status: string;
        elapsedInBlock: number;
        durationSeconds: number;
    } | null;
    fallback?: { title: string } | null;
};

export function CommandPaletteTrigger({ label }: { label: string }) {
    return (
        <button
            type="button"
            onClick={openCommandPalette}
            className="hidden h-8 items-center gap-2 rounded-md border border-line bg-surface px-2.5 text-xs font-medium text-muted hover:border-line-strong hover:bg-surface-high hover:text-ink md:inline-flex"
            aria-label={`${label} (Cmd+K)`}
        >
            <Search size={13} aria-hidden="true" />
            <span>{label}</span>
            <kbd className="rounded border border-line bg-panel-soft px-1.5 py-0.5 font-technical text-[10px] text-muted">
                ⌘K
            </kbd>
        </button>
    );
}

export function LiveTallyBar({
    initial,
    labels,
}: {
    initial: InitialTallyState;
    labels: TallyLabels;
}) {
    const [activeTitle, setActiveTitle] = useState<string | null>(initial.activeTitle);
    const [fallbackTitle, setFallbackTitle] = useState<string | null>(initial.fallbackTitle);
    const [dayStatus, setDayStatus] = useState<string>(initial.dayStatus);
    const [clockSeconds, setClockSeconds] = useState<number>(initial.serverSeconds);
    const [remainingSeconds, setRemainingSeconds] = useState<number | null>(
        initial.elapsedInBlock !== null && initial.durationSeconds !== null
            ? Math.max(0, initial.durationSeconds - initial.elapsedInBlock)
            : null,
    );

    useEffect(() => {
        const tick = window.setInterval(() => {
            setClockSeconds((current) => (current + 1) % 86400);
            setRemainingSeconds((current) => (current !== null ? Math.max(0, current - 1) : null));
        }, 1000);

        return () => window.clearInterval(tick);
    }, []);

    useEffect(() => {
        let cancelled = false;
        let controller: AbortController | null = null;

        async function poll() {
            if (controller) {
                return;
            }
            controller = new AbortController();
            const timeout = setTimeout(() => controller?.abort(), 10000);

            try {
                const response = await fetch('/api/output/monitor', {
                    cache: 'no-store',
                    signal: controller.signal,
                });

                if (!response.ok || cancelled) {
                    return;
                }
                const payload = (await response.json()) as MonitorResponse;

                if (cancelled) {
                    return;
                }

                if (typeof payload.serverSeconds === 'number') {
                    setClockSeconds(payload.serverSeconds);
                }

                if (payload.block) {
                    setActiveTitle(payload.block.title);
                    setRemainingSeconds(
                        Math.max(0, payload.block.durationSeconds - payload.block.elapsedInBlock),
                    );
                } else {
                    setActiveTitle(null);
                    setRemainingSeconds(null);
                }

                if (payload.fallback !== undefined) {
                    setFallbackTitle(payload.fallback?.title ?? initial.fallbackTitle);
                }

                if (payload.day?.status) {
                    setDayStatus(payload.day.status);
                }
            } catch {
                // Keep last known good state on transient poll error.
            } finally {
                clearTimeout(timeout);
                controller = null;
            }
        }

        const interval = window.setInterval(() => void poll(), 5000);

        return () => {
            cancelled = true;
            window.clearInterval(interval);
            controller?.abort();
        };
    }, [initial.fallbackTitle]);

    const isOnAir = Boolean(activeTitle);
    const healthTone =
        initial.health === 'ok'
            ? 'text-success-strong'
            : initial.health === 'fail'
              ? 'text-danger-strong'
              : 'text-warn-strong';

    return (
        <section
            aria-label="Live broadcast status"
            className="border-b border-line bg-panel-soft px-4 py-1.5 lg:px-5"
        >
            <div className="flex min-h-8 flex-nowrap items-center gap-x-4 overflow-x-auto text-xs">
                <Link
                    href="/admin/output"
                    className={[
                        'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-technical text-[10px] font-bold uppercase tracking-wider',
                        isOnAir
                            ? 'border-danger bg-danger text-white shadow-tally-live'
                            : 'border-success-line bg-success-soft text-success-strong',
                    ].join(' ')}
                >
                    <span
                        aria-hidden="true"
                        className={[
                            'h-1.5 w-1.5 rounded-full',
                            isOnAir ? 'animate-pulse bg-white' : 'bg-success',
                        ].join(' ')}
                    />
                    {isOnAir ? labels.onAir : labels.standby}
                </Link>

                <span
                    className="inline-flex shrink-0 items-center gap-1.5 rounded border border-line bg-panel px-2 py-0.5 font-technical text-[11px] font-semibold text-info-strong"
                    title={initial.timezone}
                >
                    <RadioTower size={12} className="text-accent-positive" aria-hidden="true" />
                    {formatTimecode(clockSeconds)}
                </span>

                <TallyField
                    label={labels.now}
                    value={
                        initial.ok
                            ? (activeTitle ?? labels.nothingScheduled)
                            : labels.statusUnavailable
                    }
                    extra={
                        remainingSeconds !== null ? `-${formatTimecode(remainingSeconds)}` : null
                    }
                    tone={activeTitle ? 'ok' : 'warn'}
                />

                <TallyField
                    label={labels.next}
                    value={
                        initial.nextTitle && initial.nextSeconds !== null
                            ? `${formatPlayoutTimeLabel(initial.nextSeconds)} · ${initial.nextTitle}`
                            : labels.noNextBlock
                    }
                    tone={initial.nextTitle ? 'neutral' : 'warn'}
                />

                <TallyField
                    label={labels.fallback}
                    value={fallbackTitle ?? labels.missing}
                    tone={fallbackTitle ? 'neutral' : 'warn'}
                />

                <div className="ml-auto flex shrink-0 items-center gap-3 font-technical text-[11px] uppercase">
                    <Link
                        href="/admin/health"
                        className={`font-semibold hover:underline ${healthTone}`}
                    >
                        {labels.health}: {initial.health}
                    </Link>
                    <span className="text-muted">
                        {labels.day}: <strong className="text-ink">{dayStatus}</strong>
                    </span>
                </div>
            </div>
        </section>
    );
}

function TallyField({
    label,
    value,
    extra,
    tone,
}: {
    label: string;
    value: string;
    extra?: string | null;
    tone: 'neutral' | 'ok' | 'warn';
}) {
    const toneClass =
        tone === 'ok' ? 'text-ink' : tone === 'warn' ? 'text-warn-strong' : 'text-ink/85';

    return (
        <div className="flex min-w-0 shrink-0 items-center gap-1.5">
            <span className="technical-label text-[10px] text-muted">{label}</span>
            <span className={`max-w-[16rem] truncate font-medium ${toneClass}`}>{value}</span>
            {extra ? (
                <span className="rounded bg-surface px-1.5 py-0.5 font-technical text-[10px] text-accent-positive">
                    {extra}
                </span>
            ) : null}
        </div>
    );
}
